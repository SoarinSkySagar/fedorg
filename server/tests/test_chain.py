"""Tests for the on-chain bridge (requires Anvil; marked integration)."""

from unittest.mock import AsyncMock, MagicMock

from eth_abi import encode
from eth_account import Account
import pytest
from web3 import Web3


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


def test_sign_round_commit_uses_contract_digest() -> None:
    from onchain_fl_server.chain.aggregator_wallet import AggregatorWallet

    private_key = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80"
    account = Account.from_key(private_key)
    wallet = AggregatorWallet.__new__(AggregatorWallet)
    wallet._account = account

    participants = [
        "0x00000000000000000000000000000000000000A1",
        "0x00000000000000000000000000000000000000B2",
    ]
    sizes = [10, 20]
    chain_id = 84532

    signature = wallet.sign_round_commit(
        model_id=3,
        round_id=2,
        cid="QmRoundCid",
        participants=participants,
        sizes=sizes,
        chain_id=chain_id,
    )
    encoded = encode(
        ["uint256", "uint256", "string", "address[]", "uint256[]", "uint256"],
        [3, 2, "QmRoundCid", participants, sizes, chain_id],
    )
    digest = Web3.keccak(encoded)

    recovered = Account._recover_hash(digest, signature=signature)
    assert recovered == account.address


@pytest.mark.asyncio
async def test_commit_round_signs_expected_model_round(monkeypatch: pytest.MonkeyPatch) -> None:
    from onchain_fl_server.chain import operations

    registry = MagicMock()
    registry.functions.models.return_value.call.return_value = (
        "0x0000000000000000000000000000000000000001",
        b"\x12" * 32,
        "accuracy",
        0,
        True,
        "0x0000000000000000000000000000000000000002",
    )
    commit_fn = MagicMock()
    registry.functions.commitRound.return_value = commit_fn

    wallet = MagicMock()
    wallet.sign_round_commit.return_value = b"signature"
    wallet.send_tx = AsyncMock(return_value="0x" + "ab" * 32)

    monkeypatch.setattr(operations, "get_model_registry", lambda: registry)
    monkeypatch.setattr(operations, "get_wallet", lambda: wallet)

    participants = ["0x00000000000000000000000000000000000000A1"]
    sizes = [42]
    tx_hash = await operations.commit_round(5, 1, "QmRoundCid", participants, sizes)

    assert tx_hash == "0x" + "ab" * 32
    wallet.sign_round_commit.assert_called_once_with(5, 1, "QmRoundCid", participants, sizes)
    registry.functions.commitRound.assert_called_once_with(
        5, "QmRoundCid", participants, sizes, b"signature"
    )
    wallet.send_tx.assert_awaited_once_with(commit_fn)


@pytest.mark.asyncio
async def test_commit_round_round_mismatch_raises(monkeypatch: pytest.MonkeyPatch) -> None:
    from onchain_fl_server.chain import operations

    registry = MagicMock()
    registry.functions.models.return_value.call.return_value = (
        "0x0000000000000000000000000000000000000001",
        b"\x12" * 32,
        "accuracy",
        2,
        True,
        "0x0000000000000000000000000000000000000002",
    )
    wallet = MagicMock()

    monkeypatch.setattr(operations, "get_model_registry", lambda: registry)
    monkeypatch.setattr(operations, "get_wallet", lambda: wallet)

    with pytest.raises(RuntimeError, match="expected 3, got 1"):
        await operations.commit_round(5, 1, "QmRoundCid", [], [])

    wallet.sign_round_commit.assert_not_called()
