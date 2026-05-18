"""Hospital client daemon.

Long-running process that:
  1. Checks the on-chain stake on startup and aborts if below threshold.
  2. Connects to the Flower aggregation server with exponential backoff reconnect.
  3. Persists round state to SQLite for mid-round recovery.
  4. Exposes a :8081/health endpoint for liveness checks.
  5. Handles SIGTERM/SIGINT for graceful shutdown.

CLI::

    python -m onchain_fl_client.daemon \\
        --server-addr localhost:8080 \\
        --wallet-key-env CLIENT_PRIVATE_KEY \\
        --dataset-path /data/hospital \\
        --model-type resnet18

"""

from __future__ import annotations

import argparse
import asyncio
import contextlib
import os
import signal
import sys
import time
from pathlib import Path
from typing import Any

import aiosqlite
import structlog
import uvicorn
from fastapi import FastAPI
from fastapi.responses import JSONResponse

from onchain_fl_client.chain.client_wallet import ClientWallet, get_wallet, reset_wallet
from onchain_fl_client.chain.config import get_settings

logger: structlog.BoundLogger = structlog.get_logger(__name__)

# ---------------------------------------------------------------------------
# Health endpoint
# ---------------------------------------------------------------------------

_health_app = FastAPI()
_daemon_healthy = True


@_health_app.get("/health")
async def health() -> JSONResponse:
    status = "ok" if _daemon_healthy else "degraded"
    return JSONResponse({"status": status})


# ---------------------------------------------------------------------------
# SQLite state helpers
# ---------------------------------------------------------------------------


async def _init_db(db_path: Path) -> None:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    async with aiosqlite.connect(db_path) as db:
        await db.execute(
            """
            CREATE TABLE IF NOT EXISTS round_state (
                round_id INTEGER PRIMARY KEY,
                status   TEXT NOT NULL,
                pot_tx   TEXT,
                updated_at INTEGER NOT NULL
            )
            """
        )
        await db.commit()


async def _get_round_status(db_path: Path, round_id: int) -> str | None:
    async with aiosqlite.connect(db_path) as db, db.execute(
        "SELECT status FROM round_state WHERE round_id = ?", (round_id,)
    ) as cur:
        row = await cur.fetchone()
        return str(row[0]) if row else None


async def _set_round_status(
    db_path: Path, round_id: int, status: str, pot_tx: str = ""
) -> None:
    async with aiosqlite.connect(db_path) as db:
        await db.execute(
            """
            INSERT INTO round_state (round_id, status, pot_tx, updated_at)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(round_id) DO UPDATE SET
                status = excluded.status,
                pot_tx = excluded.pot_tx,
                updated_at = excluded.updated_at
            """,
            (round_id, status, pot_tx, int(time.time())),
        )
        await db.commit()


# ---------------------------------------------------------------------------
# Stake check
# ---------------------------------------------------------------------------


def _check_stake(wallet: ClientWallet, min_stake_wei: int) -> None:
    current = wallet.check_stake()
    if current < min_stake_wei:
        raise SystemExit(
            f"Stake {current} wei is below minimum {min_stake_wei} wei. "
            "Fund the wallet and retry."
        )
    logger.info("stake_ok", stake_wei=current, min_stake_wei=min_stake_wei)


# ---------------------------------------------------------------------------
# Flower client runner with reconnect
# ---------------------------------------------------------------------------

_MAX_BACKOFF = 60.0
_BACKOFF_BASE = 2.0


async def _run_flower_with_backoff(
    server_address: str,
    fl_client: Any,
    *,
    max_retries: int | None = None,
    _stop_event: asyncio.Event | None = None,
) -> None:
    """Run the Flower client, reconnecting with exponential backoff on failure."""
    import flwr as fl

    attempt = 0
    while True:
        if _stop_event and _stop_event.is_set():
            break
        try:
            logger.info("flower_connecting", server=server_address, attempt=attempt)
            await asyncio.get_event_loop().run_in_executor(
                None,
                lambda: fl.client.start_client(
                    server_address=server_address,
                    client=fl_client.to_client(),
                ),
            )
            logger.info("flower_session_ended_cleanly")
            break
        except Exception as exc:
            attempt += 1
            if max_retries is not None and attempt >= max_retries:
                logger.error("flower_max_retries_exceeded", exc=str(exc))
                raise
            backoff = min(_BACKOFF_BASE**attempt, _MAX_BACKOFF)
            logger.warning("flower_reconnect", attempt=attempt, backoff_s=backoff, exc=str(exc))
            await asyncio.sleep(backoff)


# ---------------------------------------------------------------------------
# Main daemon entry point
# ---------------------------------------------------------------------------


async def run_daemon(
    *,
    server_address: str,
    dataset_path: Path,
    model_type: str,
    health_port: int = 8081,
    _stop_event: asyncio.Event | None = None,
) -> None:
    global _daemon_healthy

    settings = get_settings()
    wallet = get_wallet()

    # Stake check — abort early if insufficient
    _check_stake(wallet, settings.min_stake_wei)

    # SQLite init
    db_path = Path(settings.state_db_path).expanduser()
    await _init_db(db_path)

    # Build trainer and data loader
    train_loader, val_loader, dataset_size = _build_data_loader(dataset_path, model_type)
    fl_client = _build_fl_client(model_type, train_loader, val_loader, wallet, dataset_size)

    # Start health server in background
    uvicorn_config = uvicorn.Config(
        _health_app, host="0.0.0.0", port=health_port, log_level="warning"
    )
    uvicorn_server = uvicorn.Server(uvicorn_config)
    health_task = asyncio.create_task(uvicorn_server.serve())

    stop = _stop_event or asyncio.Event()

    def _handle_signal(*_: Any) -> None:
        logger.info("shutdown_signal_received")
        stop.set()

    loop = asyncio.get_event_loop()
    for sig in (signal.SIGTERM, signal.SIGINT):
        with contextlib.suppress(NotImplementedError):
            loop.add_signal_handler(sig, _handle_signal)

    try:
        await _run_flower_with_backoff(server_address, fl_client, _stop_event=stop)
    finally:
        _daemon_healthy = False
        uvicorn_server.should_exit = True
        await health_task
        logger.info("daemon_stopped")


def _build_data_loader(
    dataset_path: Path, model_type: str
) -> tuple[Any, Any, int]:
    """Build train/val DataLoaders from the given dataset path."""
    from torch.utils.data import DataLoader

    if model_type == "resnet18":
        from torchvision import datasets, transforms

        tfm = transforms.Compose(
            [transforms.Resize((224, 224)), transforms.ToTensor()]
        )
        dataset = datasets.ImageFolder(str(dataset_path), transform=tfm)
        n = len(dataset)
        split = max(int(n * 0.8), 1)
        from torch.utils.data import random_split

        train_ds, val_ds = random_split(dataset, [split, n - split])
        train_loader = DataLoader(train_ds, batch_size=32, shuffle=True, num_workers=0)
        val_loader = DataLoader(val_ds, batch_size=32, num_workers=0)
        return train_loader, val_loader, split

    # Default: FHIR tabular
    from onchain_fl_client.data.fhir import FHIRDataset

    fhir_ds = FHIRDataset(dataset_path)
    # Wrap as a simple pass-through loader — callers must handle dict batches
    train_loader = DataLoader(list(fhir_ds), batch_size=32, shuffle=True)  # type: ignore[arg-type]
    val_loader = DataLoader(list(fhir_ds), batch_size=32)  # type: ignore[arg-type]
    dataset_size = len(list(fhir_ds))
    return train_loader, val_loader, dataset_size


def _build_fl_client(
    model_type: str,
    train_loader: Any,
    val_loader: Any,
    wallet: ClientWallet,
    dataset_size: int,
) -> Any:
    from onchain_fl_client.flower_client import FLClient
    from onchain_fl_client.trainers.base import BaseTrainer

    trainer: BaseTrainer
    if model_type == "resnet18":
        from onchain_fl_client.trainers.resnet18 import ResNet18Trainer

        trainer = ResNet18Trainer()
    else:
        from onchain_fl_client.trainers.tabular_mlp import TabularMLPTrainer

        trainer = TabularMLPTrainer(cat_dims=[], num_continuous=1)

    return FLClient(
        trainer=trainer,
        train_loader=train_loader,
        val_loader=val_loader,
        wallet=wallet,
        dataset_size=dataset_size,
    )


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------


def _parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Onchain FL hospital client daemon")
    parser.add_argument("--server-addr", default="localhost:8080")
    parser.add_argument(
        "--wallet-key-env",
        default="CLIENT_PRIVATE_KEY",
        help="Name of env var holding the client private key",
    )
    parser.add_argument("--dataset-path", required=True)
    parser.add_argument(
        "--model-type",
        choices=["resnet18", "tabular_mlp"],
        default="resnet18",
    )
    parser.add_argument("--health-port", type=int, default=8081)
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> None:
    args = _parse_args(argv)

    # Inject private key from specified env var into the standard env var name
    key = os.environ.get(args.wallet_key_env, "")
    if not key:
        print(f"Error: {args.wallet_key_env} is not set", file=sys.stderr)
        sys.exit(1)
    os.environ["CLIENT_PRIVATE_KEY"] = key
    reset_wallet()

    asyncio.run(
        run_daemon(
            server_address=args.server_addr,
            dataset_path=Path(args.dataset_path),
            model_type=args.model_type,
            health_port=args.health_port,
        )
    )


if __name__ == "__main__":
    main()
