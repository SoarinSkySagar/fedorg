"""Client-side web3 wrapper for the four hospital on-chain operations.

All write operations are idempotent: each reads chain state first and
skips the transaction if the desired outcome is already achieved.
"""

import asyncio
import json
import time
from pathlib import Path
from typing import Any

import structlog
from eth_account import Account
from eth_account.signers.local import LocalAccount
from hexbytes import HexBytes
from web3 import Web3
from web3.types import TxParams, TxReceipt, Wei

from onchain_fl_client.chain.config import get_settings

logger: structlog.BoundLogger = structlog.get_logger(__name__)

_TX_TIMEOUT = 120
_POLL_INTERVAL = 2
# Monorepo root is 3 levels above this file
_ABI_DIR = Path(__file__).resolve().parents[4] / "shared" / "abis"


def _load_abi(name: str) -> list[dict[str, Any]]:
    path = _ABI_DIR / f"{name}.json"
    if not path.exists():
        raise FileNotFoundError(f"ABI not found: {path}")
    with path.open() as fh:
        data: list[dict[str, Any]] = json.load(fh)
    return data


def _load_addresses() -> dict[str, str]:
    settings = get_settings()
    if settings.contracts_file.exists():
        with settings.contracts_file.open() as fh:
            return json.load(fh)  # type: ignore[no-any-return]
    return {}


class ClientWallet:
    """Web3 wrapper for the four operations a hospital client ever needs."""

    def __init__(self) -> None:
        settings = get_settings()
        if not settings.client_private_key:
            raise RuntimeError("CLIENT_PRIVATE_KEY is not configured")
        self._account: LocalAccount = Account.from_key(settings.client_private_key)
        self._w3 = Web3(Web3.HTTPProvider(settings.rpc_url))
        self._nonce_lock = asyncio.Lock()

        addresses = _load_addresses()

        # FLT token contract (for approve before stake)
        flt_addr = addresses.get("FLT", "")
        self._flt = (
            self._w3.eth.contract(address=Web3.to_checksum_address(flt_addr), abi=_load_abi("FLT"))
            if flt_addr
            else None
        )

        # StakingPool contract
        sp_addr = addresses.get("StakingPool", "")
        self._staking = (
            self._w3.eth.contract(
                address=Web3.to_checksum_address(sp_addr), abi=_load_abi("StakingPool")
            )
            if sp_addr
            else None
        )

        # VerificationOracle contract
        vo_addr = addresses.get("VerificationOracle", "")
        self._oracle = (
            self._w3.eth.contract(
                address=Web3.to_checksum_address(vo_addr), abi=_load_abi("VerificationOracle")
            )
            if vo_addr
            else None
        )

    @property
    def address(self) -> str:
        return str(self._account.address)

    # ------------------------------------------------------------------
    # Read operations
    # ------------------------------------------------------------------

    def check_stake(self) -> int:
        """Return the caller's current FLT stake in wei."""
        if self._staking is None:
            raise RuntimeError("StakingPool contract not configured")
        result: int = self._staking.functions.stakes(self._account.address).call()
        logger.info("check_stake", address=self.address, stake_wei=result)
        return result

    async def check_rewards(self) -> list[dict[str, Any]]:
        """Query per-round FLT rewards from the Ponder GraphQL endpoint.

        Returns a list of {roundId, amount, distributedAt} dicts.
        Uses Ponder rather than direct chain reads because the reward
        history spans many rounds and Ponder has it indexed.
        """
        import aiohttp

        settings = get_settings()
        query = """
        query($client: String!) {
          rewards(where: { client: $client }) {
            items {
              roundId
              amount
              distributedAt
              txHash
            }
          }
        }
        """
        async with (
            aiohttp.ClientSession() as session,
            session.post(
                settings.ponder_graphql_url,
                json={"query": query, "variables": {"client": self.address}},
            ) as resp,
        ):
            body = await resp.json()
            items: list[dict[str, Any]] = body.get("data", {}).get("rewards", {}).get("items", [])
            return items

    # ------------------------------------------------------------------
    # Write operations
    # ------------------------------------------------------------------

    async def stake(self, amount: int) -> str:
        """Approve and stake *amount* FLT wei.

        Idempotent: if current stake >= amount, skips the tx.
        Returns the stake tx hash (or "" if already staked).
        """
        current = self.check_stake()
        if current >= amount:
            logger.info("stake_skipped_already_sufficient", stake=current, wanted=amount)
            return ""

        if self._flt is None or self._staking is None:
            raise RuntimeError("FLT or StakingPool contract not configured")

        # Approve the staking pool to spend FLT
        sp_addr = self._staking.address
        allowance: int = self._flt.functions.allowance(self._account.address, sp_addr).call()
        if allowance < amount:
            approve_fn = self._flt.functions.approve(sp_addr, amount)
            await self._send_tx(approve_fn)

        stake_fn = self._staking.functions.stake(amount)
        tx_hash = await self._send_tx(stake_fn)
        logger.info("staked", amount=amount, tx=tx_hash)
        return tx_hash

    async def commit_pot(self, model_id: int, round_id: int, pot_hash: bytes) -> str:
        """Commit a PoT hash for *model_id* and *round_id* on-chain.

        Idempotent: if potHashes[model][round][self] is already set to this hash,
        skips the tx and returns "".  Waits for tx confirmation before
        returning so the caller can be certain the commitment is on-chain.
        """
        if self._oracle is None:
            raise RuntimeError("VerificationOracle contract not configured")

        # Check if already committed
        existing: bytes = self._oracle.functions.potHashes(model_id, round_id, self._account.address).call()
        if existing == pot_hash:
            logger.info("pot_already_committed", model_id=model_id, round_id=round_id)
            return ""
        if existing != b"\x00" * 32:
            raise RuntimeError(
                f"Model {model_id} round {round_id}: already committed a different hash {existing.hex()}"
            )

        fn = self._oracle.functions.commitPoT(model_id, round_id, pot_hash)
        tx_hash = await self._send_tx(fn)
        logger.info("pot_committed", model_id=model_id, round_id=round_id, hash=pot_hash.hex(), tx=tx_hash)
        return tx_hash

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------

    async def _send_tx(self, contract_function: Any, value: int = 0) -> str:
        """Build, sign, submit a transaction and wait for confirmation."""
        async with self._nonce_lock:
            nonce: int = self._w3.eth.get_transaction_count(self._account.address, "pending")
            tx_params: TxParams = {"from": self._account.address, "value": Wei(value)}
            gas: int = contract_function.estimate_gas(tx_params)
            tx = contract_function.build_transaction(
                {
                    "from": self._account.address,
                    "nonce": nonce,
                    "gas": int(gas * 1.2),
                    "value": value,
                }
            )
            signed = self._account.sign_transaction(tx)
            raw: bytes = signed.raw_transaction
            tx_bytes: HexBytes = self._w3.eth.send_raw_transaction(raw)
            tx_hash_hex = tx_bytes.hex()

        await self._wait_receipt(tx_hash_hex)
        return tx_hash_hex

    async def _wait_receipt(self, tx_hash: str) -> TxReceipt:
        deadline = time.monotonic() + _TX_TIMEOUT
        while time.monotonic() < deadline:
            try:
                receipt: TxReceipt = self._w3.eth.get_transaction_receipt(HexBytes(tx_hash))
                if receipt is not None:
                    if receipt.get("status") == 0:
                        raise RuntimeError(f"Transaction reverted: {tx_hash}")
                    return receipt
            except Exception as exc:
                if "not found" not in str(exc).lower():
                    raise
            await asyncio.sleep(_POLL_INTERVAL)
        raise TimeoutError(f"Tx {tx_hash} not confirmed in {_TX_TIMEOUT}s")


_wallet: ClientWallet | None = None


def get_wallet() -> ClientWallet:
    global _wallet
    if _wallet is None:
        _wallet = ClientWallet()
    return _wallet


def reset_wallet() -> None:
    global _wallet
    _wallet = None
