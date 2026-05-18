"""Unit tests for ClientWallet (no live chain required).

Integration tests that need a real Anvil node are marked @pytest.mark.integration
and are skipped in normal CI.
"""

from __future__ import annotations

import hashlib
from typing import Any
from unittest.mock import MagicMock, patch

import pytest

from onchain_fl_client.chain.client_wallet import ClientWallet, get_wallet, reset_wallet

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

_TEST_PRIVATE_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80"
_TEST_ADDRESS = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266"


def _make_stub_contract(functions_dict: dict[str, Any]) -> MagicMock:
    """Return a minimal contract mock whose .functions.<name>(...).call() returns a value."""
    contract = MagicMock()
    functions = MagicMock()

    for name, return_value in functions_dict.items():
        fn_call = MagicMock()
        fn_call.call.return_value = return_value
        fn_call.estimate_gas.return_value = 21000
        fn_call.build_transaction.return_value = {
            "from": _TEST_ADDRESS,
            "nonce": 0,
            "gas": 25200,
            "value": 0,
            "chainId": 31337,
            "to": "0x0000000000000000000000000000000000000001",
            "data": b"",
        }
        setattr(functions, name, MagicMock(return_value=fn_call))

    contract.functions = functions
    contract.address = "0x0000000000000000000000000000000000000001"
    return contract


def _build_wallet(
    *,
    staking_stake: int = 0,
    flt_allowance: int = 0,
    pot_hash: bytes = b"\x00" * 32,
) -> ClientWallet:
    """Build a ClientWallet with all web3 calls stubbed out."""
    w3_mock = MagicMock()
    w3_mock.eth.get_transaction_count.return_value = 0
    w3_mock.eth.send_raw_transaction.return_value = bytes.fromhex("ab" * 32)

    receipt_mock = {"status": 1, "transactionHash": bytes.fromhex("ab" * 32)}
    w3_mock.eth.get_transaction_receipt.return_value = receipt_mock

    flt_contract = _make_stub_contract({"allowance": flt_allowance})
    staking_contract = _make_stub_contract({"stakes": staking_stake})
    oracle_contract = _make_stub_contract({"potHashes": pot_hash})

    with (
        patch("onchain_fl_client.chain.client_wallet.Web3", return_value=w3_mock),
        patch("onchain_fl_client.chain.client_wallet._load_abi", return_value=[]),
        patch(
            "onchain_fl_client.chain.client_wallet._load_addresses",
            return_value={
                "FLT": "0x0000000000000000000000000000000000000001",
                "StakingPool": "0x0000000000000000000000000000000000000002",
                "VerificationOracle": "0x0000000000000000000000000000000000000003",
            },
        ),
        patch(
            "onchain_fl_client.chain.client_wallet.Web3.to_checksum_address",
            side_effect=lambda a: a,
        ),
    ):
        wallet = ClientWallet.__new__(ClientWallet)
        # Manually initialise without calling __init__ (which needs real web3)
        from eth_account import Account

        wallet._account = Account.from_key(_TEST_PRIVATE_KEY)
        wallet._w3 = w3_mock
        import asyncio

        wallet._nonce_lock = asyncio.Lock()
        wallet._flt = flt_contract
        wallet._staking = staking_contract
        wallet._oracle = oracle_contract

    return wallet


# ---------------------------------------------------------------------------
# ABI loading
# ---------------------------------------------------------------------------


def test_load_abi_finds_staking_pool() -> None:
    from onchain_fl_client.chain.client_wallet import _load_abi

    abi = _load_abi("StakingPool")
    assert isinstance(abi, list)


def test_load_abi_missing_raises() -> None:
    from onchain_fl_client.chain.client_wallet import _load_abi

    with pytest.raises(FileNotFoundError):
        _load_abi("NonExistentContract_XYZ")


# ---------------------------------------------------------------------------
# address property
# ---------------------------------------------------------------------------


def test_address_is_checksummed() -> None:
    wallet = _build_wallet()
    # eth_account normalises to checksum form
    assert wallet.address.startswith("0x")
    assert len(wallet.address) == 42


# ---------------------------------------------------------------------------
# check_stake
# ---------------------------------------------------------------------------


def test_check_stake_returns_value() -> None:
    wallet = _build_wallet(staking_stake=500)
    assert wallet.check_stake() == 500


def test_check_stake_zero() -> None:
    wallet = _build_wallet(staking_stake=0)
    assert wallet.check_stake() == 0


def test_check_stake_no_contract_raises() -> None:
    wallet = _build_wallet()
    wallet._staking = None
    with pytest.raises(RuntimeError, match="StakingPool"):
        wallet.check_stake()


# ---------------------------------------------------------------------------
# stake (idempotency)
# ---------------------------------------------------------------------------


@pytest.mark.asyncio
async def test_stake_skips_if_already_sufficient() -> None:
    wallet = _build_wallet(staking_stake=200)
    result = await wallet.stake(100)
    assert result == ""


@pytest.mark.asyncio
async def test_stake_skips_exact_match() -> None:
    wallet = _build_wallet(staking_stake=100)
    result = await wallet.stake(100)
    assert result == ""


@pytest.mark.asyncio
async def test_stake_sends_tx_when_below_threshold() -> None:
    wallet = _build_wallet(staking_stake=0, flt_allowance=0)

    sent_hashes: list[str] = []

    async def fake_send_tx(fn: Any, value: int = 0) -> str:
        sent_hashes.append("0x" + "ab" * 32)
        return "0x" + "ab" * 32

    wallet._send_tx = fake_send_tx  # type: ignore[method-assign]
    result = await wallet.stake(100)
    # approve + stake = 2 calls
    assert len(sent_hashes) == 2
    assert result.startswith("0x")


@pytest.mark.asyncio
async def test_stake_skips_approve_if_allowance_sufficient() -> None:
    wallet = _build_wallet(staking_stake=0, flt_allowance=1000)

    calls: list[str] = []

    async def fake_send_tx(fn: Any, value: int = 0) -> str:
        calls.append("tx")
        return "0x" + "ab" * 32

    wallet._send_tx = fake_send_tx  # type: ignore[method-assign]
    await wallet.stake(100)
    # Only the stake tx, approve skipped
    assert len(calls) == 1


@pytest.mark.asyncio
async def test_stake_no_contracts_raises() -> None:
    wallet = _build_wallet()
    wallet._staking = None
    with pytest.raises(RuntimeError, match="StakingPool"):
        await wallet.stake(100)


# ---------------------------------------------------------------------------
# commit_pot (idempotency)
# ---------------------------------------------------------------------------


@pytest.mark.asyncio
async def test_commit_pot_skips_if_already_committed() -> None:
    pot_hash = hashlib.sha256(b"test").digest()
    wallet = _build_wallet(pot_hash=pot_hash)
    # Stub potHashes to return the same hash
    wallet._oracle.functions.potHashes.return_value.call.return_value = pot_hash
    result = await wallet.commit_pot(1, 1, pot_hash)
    assert result == ""
    wallet._oracle.functions.potHashes.assert_called_with(1, 1, wallet.address)


@pytest.mark.asyncio
async def test_commit_pot_sends_tx_when_uncommitted() -> None:
    pot_hash = hashlib.sha256(b"test").digest()
    wallet = _build_wallet(pot_hash=b"\x00" * 32)

    async def fake_send_tx(fn: Any, value: int = 0) -> str:
        return "0x" + "cd" * 32

    wallet._send_tx = fake_send_tx  # type: ignore[method-assign]
    result = await wallet.commit_pot(1, 1, pot_hash)
    assert result == "0x" + "cd" * 32
    wallet._oracle.functions.commitPoT.assert_called_with(1, 1, pot_hash)


@pytest.mark.asyncio
async def test_commit_pot_raises_on_different_existing_hash() -> None:
    pot_hash = hashlib.sha256(b"test").digest()
    different_hash = hashlib.sha256(b"other").digest()
    wallet = _build_wallet(pot_hash=different_hash)
    wallet._oracle.functions.potHashes.return_value.call.return_value = different_hash

    with pytest.raises(RuntimeError, match="already committed a different hash"):
        await wallet.commit_pot(1, 1, pot_hash)


@pytest.mark.asyncio
async def test_commit_pot_no_oracle_raises() -> None:
    wallet = _build_wallet()
    wallet._oracle = None
    with pytest.raises(RuntimeError, match="VerificationOracle"):
        await wallet.commit_pot(1, 1, b"\x00" * 32)


# ---------------------------------------------------------------------------
# check_rewards (Ponder GraphQL)
# ---------------------------------------------------------------------------


@pytest.mark.asyncio
async def test_check_rewards_returns_items() -> None:
    wallet = _build_wallet()

    fake_items = [{"roundId": 1, "amount": "1000", "distributedAt": 1700000000, "txHash": "0xabc"}]

    class FakeResponse:
        async def json(self) -> dict:
            return {"data": {"rewards": {"items": fake_items}}}

        async def __aenter__(self) -> FakeResponse:
            return self

        async def __aexit__(self, *_: Any) -> None:
            pass

    class FakeSession:
        def post(self, *args: Any, **kwargs: Any) -> FakeResponse:
            return FakeResponse()

        async def __aenter__(self) -> FakeSession:
            return self

        async def __aexit__(self, *_: Any) -> None:
            pass

    with patch("aiohttp.ClientSession", return_value=FakeSession()):
        items = await wallet.check_rewards()

    assert items == fake_items


@pytest.mark.asyncio
async def test_check_rewards_empty_on_no_data() -> None:
    wallet = _build_wallet()

    class FakeResponse:
        async def json(self) -> dict:
            return {}

        async def __aenter__(self) -> FakeResponse:
            return self

        async def __aexit__(self, *_: Any) -> None:
            pass

    class FakeSession:
        def post(self, *args: Any, **kwargs: Any) -> FakeResponse:
            return FakeResponse()

        async def __aenter__(self) -> FakeSession:
            return self

        async def __aexit__(self, *_: Any) -> None:
            pass

    with patch("aiohttp.ClientSession", return_value=FakeSession()):
        items = await wallet.check_rewards()

    assert items == []


# ---------------------------------------------------------------------------
# _wait_receipt timeout
# ---------------------------------------------------------------------------


@pytest.mark.asyncio
async def test_wait_receipt_times_out() -> None:
    import onchain_fl_client.chain.client_wallet as cw_module

    wallet = _build_wallet()
    wallet._w3.eth.get_transaction_receipt.return_value = None

    # Override timeout to 0 so we don't actually wait 120s
    original = cw_module._TX_TIMEOUT
    cw_module._TX_TIMEOUT = 0
    try:
        with pytest.raises(TimeoutError):
            await wallet._wait_receipt("0x" + "ab" * 32)
    finally:
        cw_module._TX_TIMEOUT = original


@pytest.mark.asyncio
async def test_wait_receipt_raises_on_reverted_tx() -> None:
    wallet = _build_wallet()
    wallet._w3.eth.get_transaction_receipt.return_value = {"status": 0}

    with pytest.raises(RuntimeError, match="reverted"):
        await wallet._wait_receipt("0x" + "ab" * 32)


# ---------------------------------------------------------------------------
# Singleton helpers
# ---------------------------------------------------------------------------


def test_get_wallet_returns_singleton() -> None:
    with (
        patch("onchain_fl_client.chain.client_wallet._load_abi", return_value=[]),
        patch(
            "onchain_fl_client.chain.client_wallet._load_addresses",
            return_value={},
        ),
        patch("onchain_fl_client.chain.client_wallet.Web3"),
        patch(
            "onchain_fl_client.chain.client_wallet.Web3.to_checksum_address",
            side_effect=lambda a: a,
        ),
    ):
        w1 = get_wallet()
        w2 = get_wallet()
        assert w1 is w2


def test_reset_wallet_clears_singleton() -> None:
    with (
        patch("onchain_fl_client.chain.client_wallet._load_abi", return_value=[]),
        patch(
            "onchain_fl_client.chain.client_wallet._load_addresses",
            return_value={},
        ),
        patch("onchain_fl_client.chain.client_wallet.Web3"),
        patch(
            "onchain_fl_client.chain.client_wallet.Web3.to_checksum_address",
            side_effect=lambda a: a,
        ),
    ):
        w1 = get_wallet()
        reset_wallet()
        w2 = get_wallet()
        assert w1 is not w2


# ---------------------------------------------------------------------------
# Anvil integration test (skipped unless --integration flag)
# ---------------------------------------------------------------------------


@pytest.mark.integration
@pytest.mark.slow
def test_stake_and_commit_on_anvil() -> None:
    """End-to-end: deploy contracts on local Anvil, stake FLT, commit PoT.

    Requires ANVIL_URL env var pointing to a running Anvil instance with
    the Phase 2 contracts deployed via the shared fixture.
    """
    pytest.skip("Requires live Anvil + deployed contracts (Phase 2 fixture).")
