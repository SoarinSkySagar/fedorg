"""Aggregator wallet: transaction signing and nonce management."""

import asyncio
import time
from typing import Any

import structlog
from eth_account import Account
from eth_account.signers.local import LocalAccount
from eth_abi import encode
from hexbytes import HexBytes
from web3 import Web3
from web3.types import TxParams, TxReceipt, Wei

from onchain_fl_server.chain.config import get_settings

logger: structlog.BoundLogger = structlog.get_logger(__name__)

_TX_TIMEOUT_SECONDS = 120
_POLL_INTERVAL_SECONDS = 2


class AggregatorWallet:
    """Signs and submits transactions on behalf of the aggregator."""

    def __init__(self) -> None:
        settings = get_settings()
        if not settings.aggregator_private_key:
            raise RuntimeError("AGGREGATOR_PRIVATE_KEY is not configured")
        self._account: LocalAccount = Account.from_key(settings.aggregator_private_key)
        self._w3 = Web3(Web3.HTTPProvider(settings.rpc_url))
        self._nonce_lock = asyncio.Lock()

    @property
    def address(self) -> str:
        return str(self._account.address)

    @property
    def chain_id(self) -> int:
        return int(self._w3.eth.chain_id)

    def sign_round_commit(
        self,
        model_id: int,
        round_id: int,
        cid: str,
        participants: list[str],
        sizes: list[int],
        chain_id: int | None = None,
    ) -> bytes:
        """Encode and sign a round-commit payload per the Solidity spec."""
        encoded = encode(
            ["uint256", "uint256", "string", "address[]", "uint256[]", "uint256"],
            [model_id, round_id, cid, participants, sizes, chain_id or self.chain_id],
        )
        digest = Web3.keccak(encoded)
        signed = self._account.unsafe_sign_hash(digest)
        return bytes(signed.signature)

    async def send_tx(
        self,
        contract_function: Any,
        value: int = 0,
    ) -> str:
        """Build, sign, and submit a transaction; return the tx hash."""
        async with self._nonce_lock:
            nonce: int = self._w3.eth.get_transaction_count(self._account.address, "pending")
            tx_params: TxParams = {
                "from": self._account.address,
                "value": Wei(value),
            }
            gas_estimate: int = contract_function.estimate_gas(tx_params)
            tx = contract_function.build_transaction(
                {
                    "from": self._account.address,
                    "nonce": nonce,
                    "gas": int(gas_estimate * 1.2),
                    "value": value,
                }
            )
            signed = self._account.sign_transaction(tx)
            raw_tx: bytes = signed.raw_transaction
            tx_hash_bytes: HexBytes = self._w3.eth.send_raw_transaction(raw_tx)
            tx_hash_hex = tx_hash_bytes.hex()

        logger.info("tx_submitted", tx_hash=tx_hash_hex)
        await self._wait_for_receipt(tx_hash_hex)
        return tx_hash_hex

    async def _wait_for_receipt(self, tx_hash: str) -> TxReceipt:
        deadline = time.monotonic() + _TX_TIMEOUT_SECONDS
        while time.monotonic() < deadline:
            try:
                receipt: TxReceipt = self._w3.eth.get_transaction_receipt(HexBytes(tx_hash))
                if receipt is not None:
                    if receipt.get("status") == 0:
                        raise RuntimeError(f"Transaction reverted: {tx_hash}")
                    logger.info(
                        "tx_confirmed",
                        tx_hash=tx_hash,
                        block=receipt.get("blockNumber"),
                    )
                    return receipt
            except Exception as exc:
                if "not found" not in str(exc).lower():
                    raise
            await asyncio.sleep(_POLL_INTERVAL_SECONDS)
        raise TimeoutError(f"Transaction {tx_hash} not confirmed within {_TX_TIMEOUT_SECONDS}s")


_wallet: AggregatorWallet | None = None


def get_wallet() -> AggregatorWallet:
    """Return the singleton AggregatorWallet (initialised on first call)."""
    global _wallet
    if _wallet is None:
        _wallet = AggregatorWallet()
    return _wallet
