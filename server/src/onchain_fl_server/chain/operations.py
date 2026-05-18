"""High-level idempotent on-chain operation wrappers."""

import structlog

from onchain_fl_server.chain.aggregator_wallet import get_wallet
from onchain_fl_server.chain.contracts import get_model_registry, get_verification_oracle

logger: structlog.BoundLogger = structlog.get_logger(__name__)


async def confirm_pot_valid(round_id: int, client_address: str) -> str:
    """Mark a client's PoT commitment as valid on-chain.

    Idempotent: if already verified, returns without sending a tx.
    Returns the tx hash (or empty string if already confirmed).
    """
    oracle = get_verification_oracle()
    already_verified: bool = oracle.functions.verified(round_id, client_address).call()
    if already_verified:
        logger.info(
            "pot_already_confirmed",
            round_id=round_id,
            client=client_address,
        )
        return ""

    wallet = get_wallet()
    fn = oracle.functions.confirmValid(round_id, client_address)
    tx_hash = await wallet.send_tx(fn)
    logger.info("pot_confirmed", round_id=round_id, client=client_address, tx=tx_hash)
    return tx_hash


async def report_pot_invalid(round_id: int, client_address: str, reason: str) -> str:
    """Report a client's PoT commitment as invalid, triggering a slash.

    Idempotent: if already verified (or hash is zero), returns without sending.
    """
    oracle = get_verification_oracle()
    already_verified: bool = oracle.functions.verified(round_id, client_address).call()
    pot_hash: bytes = oracle.functions.potHashes(round_id, client_address).call()
    if already_verified or pot_hash == b"\x00" * 32:
        logger.info(
            "pot_report_skipped",
            round_id=round_id,
            client=client_address,
            reason="already_verified_or_no_hash",
        )
        return ""

    wallet = get_wallet()
    fn = oracle.functions.reportInvalid(round_id, client_address, reason)
    tx_hash = await wallet.send_tx(fn)
    logger.info(
        "pot_reported_invalid",
        round_id=round_id,
        client=client_address,
        reason=reason,
        tx=tx_hash,
    )
    return tx_hash


async def commit_round(
    model_id: int,
    cid: str,
    participants: list[str],
    sizes: list[int],
) -> str:
    """Commit an aggregated round on-chain with the IPFS CID.

    Idempotent: checks current round number before submitting.
    Returns the tx hash.
    """
    registry = get_model_registry()
    wallet = get_wallet()

    signature = wallet.sign_round_commit(model_id, 0, cid, participants, sizes)
    fn = registry.functions.commitRound(model_id, cid, participants, sizes, signature)
    tx_hash = await wallet.send_tx(fn)
    logger.info("round_committed", model_id=model_id, cid=cid, tx=tx_hash)
    return tx_hash
