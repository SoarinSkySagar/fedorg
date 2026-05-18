"""Integration tests for the client daemon (P4.6).

These tests exercise the daemon's standalone components (SQLite state,
stake check, health endpoint, backoff logic) without requiring a live
Flower server or Anvil node.
"""

from __future__ import annotations

import asyncio
import tempfile
from pathlib import Path
from unittest.mock import AsyncMock, MagicMock, patch

import pytest

from onchain_fl_client.daemon import (
    _check_stake,
    _get_round_status,
    _init_db,
    _parse_args,
    _run_flower_with_backoff,
    _set_round_status,
)

# ---------------------------------------------------------------------------
# SQLite state helpers
# ---------------------------------------------------------------------------


@pytest.mark.asyncio
async def test_init_db_creates_table() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        db_path = Path(tmp) / "state.db"
        await _init_db(db_path)
        assert db_path.exists()


@pytest.mark.asyncio
async def test_set_and_get_round_status() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        db_path = Path(tmp) / "state.db"
        await _init_db(db_path)
        await _set_round_status(db_path, round_id=7, status="committed", pot_tx="0xabc")
        status = await _get_round_status(db_path, round_id=7)
        assert status == "committed"


@pytest.mark.asyncio
async def test_get_round_status_returns_none_for_unknown_round() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        db_path = Path(tmp) / "state.db"
        await _init_db(db_path)
        status = await _get_round_status(db_path, round_id=99)
        assert status is None


@pytest.mark.asyncio
async def test_set_round_status_is_idempotent() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        db_path = Path(tmp) / "state.db"
        await _init_db(db_path)
        await _set_round_status(db_path, round_id=1, status="started")
        await _set_round_status(db_path, round_id=1, status="committed", pot_tx="0xdead")
        status = await _get_round_status(db_path, round_id=1)
        assert status == "committed"


@pytest.mark.asyncio
async def test_init_db_creates_parent_dirs() -> None:
    with tempfile.TemporaryDirectory() as tmp:
        db_path = Path(tmp) / "nested" / "dir" / "state.db"
        await _init_db(db_path)
        assert db_path.exists()


# ---------------------------------------------------------------------------
# Stake check
# ---------------------------------------------------------------------------


def test_check_stake_passes_when_sufficient() -> None:
    wallet = MagicMock()
    wallet.check_stake.return_value = 200 * 10**18
    _check_stake(wallet, min_stake_wei=100 * 10**18)  # should not raise


def test_check_stake_raises_system_exit_when_insufficient() -> None:
    wallet = MagicMock()
    wallet.check_stake.return_value = 50 * 10**18
    with pytest.raises(SystemExit, match="below minimum"):
        _check_stake(wallet, min_stake_wei=100 * 10**18)


def test_check_stake_passes_on_exact_threshold() -> None:
    wallet = MagicMock()
    wallet.check_stake.return_value = 100 * 10**18
    _check_stake(wallet, min_stake_wei=100 * 10**18)


# ---------------------------------------------------------------------------
# Flower backoff runner
# ---------------------------------------------------------------------------


@pytest.mark.asyncio
async def test_flower_backoff_succeeds_on_first_attempt() -> None:
    fl_client = MagicMock()
    fl_client.to_client.return_value = MagicMock()

    call_count = 0

    def fake_start(*args, **kwargs) -> None:  # noqa: ANN002, ANN003
        nonlocal call_count
        call_count += 1

    with patch("flwr.client.start_client", side_effect=fake_start):
        await _run_flower_with_backoff("localhost:8080", fl_client)

    assert call_count == 1


@pytest.mark.asyncio
async def test_flower_backoff_retries_on_failure() -> None:
    fl_client = MagicMock()
    fl_client.to_client.return_value = MagicMock()

    attempts = 0

    def fail_twice(*args, **kwargs) -> None:  # noqa: ANN002, ANN003
        nonlocal attempts
        attempts += 1
        if attempts < 3:
            raise ConnectionRefusedError("not available")

    with patch("flwr.client.start_client", side_effect=fail_twice):
        await _run_flower_with_backoff(
            "localhost:8080", fl_client, max_retries=5
        )

    assert attempts == 3


@pytest.mark.asyncio
async def test_flower_backoff_stops_on_max_retries() -> None:
    fl_client = MagicMock()
    fl_client.to_client.return_value = MagicMock()

    def always_fail(*args, **kwargs) -> None:  # noqa: ANN002, ANN003
        raise ConnectionRefusedError("always down")

    with (
        patch("flwr.client.start_client", side_effect=always_fail),
        patch("asyncio.sleep", new_callable=AsyncMock),
        pytest.raises(ConnectionRefusedError),
    ):
        await _run_flower_with_backoff(
            "localhost:8080", fl_client, max_retries=2
        )


@pytest.mark.asyncio
async def test_flower_backoff_stops_when_stop_event_set() -> None:
    fl_client = MagicMock()
    fl_client.to_client.return_value = MagicMock()
    stop_event = asyncio.Event()
    stop_event.set()

    call_count = 0

    def fake_start(*args, **kwargs) -> None:  # noqa: ANN002, ANN003
        nonlocal call_count
        call_count += 1

    with patch("flwr.client.start_client", side_effect=fake_start):
        await _run_flower_with_backoff(
            "localhost:8080", fl_client, _stop_event=stop_event
        )

    assert call_count == 0


# ---------------------------------------------------------------------------
# Health endpoint
# ---------------------------------------------------------------------------


@pytest.mark.asyncio
async def test_health_endpoint_returns_ok() -> None:
    from fastapi.testclient import TestClient

    import onchain_fl_client.daemon as daemon_module
    from onchain_fl_client.daemon import _health_app

    daemon_module._daemon_healthy = True
    client = TestClient(_health_app)
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


# ---------------------------------------------------------------------------
# CLI argument parsing
# ---------------------------------------------------------------------------


def test_parse_args_defaults() -> None:
    args = _parse_args(["--dataset-path", "/data"])
    assert args.server_addr == "localhost:8080"
    assert args.model_type == "resnet18"
    assert args.health_port == 8081
    assert args.dataset_path == "/data"


def test_parse_args_custom_values() -> None:
    args = _parse_args([
        "--server-addr", "remote:9090",
        "--dataset-path", "/fhir",
        "--model-type", "tabular_mlp",
        "--health-port", "9001",
    ])
    assert args.server_addr == "remote:9090"
    assert args.model_type == "tabular_mlp"
    assert args.health_port == 9001


# ---------------------------------------------------------------------------
# Kill-mid-round recovery (marks integration, skipped in CI)
# ---------------------------------------------------------------------------


@pytest.mark.integration
@pytest.mark.slow
def test_kill_mid_round_recovery() -> None:
    """Verify daemon resumes correctly after being killed mid-round.

    Requires a live Anvil + Flower aggregation server. Skipped in CI.
    """
    pytest.skip("Requires live services (Anvil + Flower server)")
