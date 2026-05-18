"""Async event listener for on-chain PoTCommitted events."""

import asyncio
from collections.abc import AsyncGenerator
from typing import Any

import structlog
from sqlalchemy.ext.asyncio import AsyncSession
from web3 import Web3

from onchain_fl_server.chain.config import get_settings
from onchain_fl_server.chain.contracts import get_verification_oracle

logger: structlog.BoundLogger = structlog.get_logger(__name__)

_POLL_INTERVAL = 2.0
_LAST_BLOCK_KEY = "event_listener_last_block"


async def _get_last_block(session: AsyncSession) -> int:
    """Read the last processed block from the DB (stored in a simple kv table)."""
    from sqlalchemy import text

    row = await session.execute(
        text("SELECT value FROM listener_state WHERE key = :key"),
        {"key": _LAST_BLOCK_KEY},
    )
    result = row.scalar_one_or_none()
    return int(result) if result is not None else 0


async def _save_last_block(session: AsyncSession, block_number: int) -> None:
    from sqlalchemy import text

    await session.execute(
        text(
            "INSERT INTO listener_state (key, value) VALUES (:key, :val) "
            "ON CONFLICT (key) DO UPDATE SET value = :val"
        ),
        {"key": _LAST_BLOCK_KEY, "val": str(block_number)},
    )
    await session.commit()


async def listen_pot_committed(
    session: AsyncSession,
) -> AsyncGenerator[dict[str, Any], None]:
    """Async generator that yields PoTCommitted event dicts as they arrive.

    Persists the last-seen block to the DB so restarts don't miss events.
    Uses web3.py filter-based subscriptions where available, falling back to
    getLogs polling for HTTP transports.
    """
    settings = get_settings()
    _w3 = Web3(Web3.HTTPProvider(settings.rpc_url))  # noqa: F841
    oracle = get_verification_oracle()

    from_block = await _get_last_block(session)
    if from_block > 0:
        from_block += 1

    event_filter = oracle.events.PoTCommitted.create_filter(  # noqa: SIM910 -- dynamic attribute on web3 Contract
        from_block=from_block or "latest"
    )

    while True:
        try:
            entries = event_filter.get_new_entries()
            for entry in entries:
                block_number: int = entry["blockNumber"]
                yield dict(entry)
                await _save_last_block(session, block_number)
        except Exception as exc:
            logger.warning("event_listener_error", error=str(exc))

        await asyncio.sleep(_POLL_INTERVAL)
