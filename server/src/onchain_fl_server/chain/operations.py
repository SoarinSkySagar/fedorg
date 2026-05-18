"""High-level idempotent on-chain operation wrappers."""

import structlog

from onchain_fl_server.chain.aggregator_wallet import get_wallet
from onchain_fl_server.chain.contracts import get_model_registry, get_verification_oracle

logger: structlog.BoundLogger = structlog.get_logger(__name__)


async def confirm_pot_valid(model_id: int, round_id: int, client_address: str) -> str:
    """Mark a client's PoT commitment as valid on-chain.

    Idempotent: if already verified, returns without sending a tx.
    Returns the tx hash (or empty string if already confirmed).
    """
    oracle = get_verification_oracle()
    already_verified: bool = oracle.functions.verified(model_id, round_id, client_address).call()
    if already_verified:
        logger.info(
            "pot_already_confirmed",
            model_id=model_id,
            round_id=round_id,
            client=client_address,
        )
        return ""

    wallet = get_wallet()
    fn = oracle.functions.confirmValid(model_id, round_id, client_address)
    tx_hash = await wallet.send_tx(fn)
    logger.info("pot_confirmed", model_id=model_id, round_id=round_id, client=client_address, tx=tx_hash)
    return tx_hash


async def report_pot_invalid(model_id: int, round_id: int, client_address: str, reason: str) -> str:
    """Report a client's PoT commitment as invalid, triggering a slash.

    Idempotent: if already verified (or hash is zero), returns without sending.
    """
    oracle = get_verification_oracle()
    already_verified: bool = oracle.functions.verified(model_id, round_id, client_address).call()
    already_rejected: bool = oracle.functions.rejected(model_id, round_id, client_address).call()
    pot_hash: bytes = oracle.functions.potHashes(model_id, round_id, client_address).call()
    if already_verified or already_rejected or pot_hash == b"\x00" * 32:
        logger.info(
            "pot_report_skipped",
            model_id=model_id,
            round_id=round_id,
            client=client_address,
            reason="already_terminal_or_no_hash",
        )
        return ""

    wallet = get_wallet()
    fn = oracle.functions.reportInvalid(model_id, round_id, client_address, reason)
    tx_hash = await wallet.send_tx(fn)
    logger.info(
        "pot_reported_invalid",
        model_id=model_id,
        round_id=round_id,
        client=client_address,
        reason=reason,
        tx=tx_hash,
    )
    return tx_hash


async def commit_round(
    model_id: int,
    round_id: int,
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

    model = registry.functions.models(model_id).call()
    next_round = int(model[3]) + 1
    if next_round != round_id:
        raise RuntimeError(f"Round mismatch for model {model_id}: expected {next_round}, got {round_id}")

    signature = wallet.sign_round_commit(model_id, round_id, cid, participants, sizes)
    fn = registry.functions.commitRound(model_id, cid, participants, sizes, signature)
    tx_hash = await wallet.send_tx(fn)
    logger.info("round_committed", model_id=model_id, round_id=round_id, cid=cid, tx=tx_hash)
    return tx_hash
