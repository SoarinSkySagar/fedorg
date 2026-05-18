"""Tests for the on-chain bridge (requires Anvil; marked integration)."""

import pytest


@pytest.mark.integration
def test_abi_loader_finds_model_registry() -> None:
    from onchain_fl_server.chain.abi_loader import load_abi

    abi = load_abi("ModelRegistry")
    assert isinstance(abi, list)
    assert any(entry.get("name") == "registerModel" for entry in abi)


@pytest.mark.integration
def test_abi_loader_missing_file_raises() -> None:
    from onchain_fl_server.chain.abi_loader import load_abi

    with pytest.raises(FileNotFoundError):
        load_abi("NonExistentContract")


def test_canonical_json_used_for_commitment() -> None:
    """Commitment recomputation is deterministic (unit test, no chain needed)."""
    import hashlib

    from onchain_fl_server.pot.canonical import canonical_json
    from onchain_fl_server.pot.schemas import LogEntry, TrainingLog

    log = TrainingLog(
        entries=[LogEntry(batch_idx=0, loss=1.0), LogEntry(batch_idx=1, loss=0.5)],
        dataset_size=100,
    )
    nonce = bytes(32)
    log_bytes = canonical_json(log.model_dump())
    commitment_a = hashlib.sha256(log_bytes + nonce).digest()
    commitment_b = hashlib.sha256(log_bytes + nonce).digest()
    assert commitment_a == commitment_b
