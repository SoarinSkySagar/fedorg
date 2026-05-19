"""Lazy-initialised typed contract wrappers using web3.py."""

import json
from typing import Any

import structlog
from web3 import Web3

from onchain_fl_server.chain.abi_loader import load_abi
from onchain_fl_server.chain.config import get_settings

logger: structlog.BoundLogger = structlog.get_logger(__name__)

_w3: Web3 | None = None
_addresses: dict[str, str] = {}
_contracts: dict[str, Any] = {}
CORE_CONTRACT_NAMES = frozenset(
    (
        "ModelRegistry",
        "StakingPool",
        "VerificationOracle",
        "RewardDistributor",
    )
)


def _get_web3() -> Web3:
    global _w3
    if _w3 is None:
        settings = get_settings()
        _w3 = Web3(Web3.HTTPProvider(settings.rpc_url))
    return _w3


def _get_addresses() -> dict[str, str]:
    global _addresses
    if not _addresses:
        settings = get_settings()
        contracts_file = settings.contracts_file
        if contracts_file.exists():
            with contracts_file.open() as fh:
                _addresses = json.load(fh)
        else:
            logger.warning("contracts_file_missing", path=str(contracts_file))
    return _addresses


def _get_contract(name: str) -> Any:
    if name not in CORE_CONTRACT_NAMES:
        raise RuntimeError(f"Unsupported core contract '{name}'")
    if name not in _contracts:
        w3 = _get_web3()
        addresses = _get_addresses()
        address = addresses.get(name, "")
        if not address:
            raise RuntimeError(f"Contract address for '{name}' not found in deployments file")
        abi = load_abi(name)
        _contracts[name] = w3.eth.contract(address=Web3.to_checksum_address(address), abi=abi)
    return _contracts[name]


def get_model_registry() -> Any:
    return _get_contract("ModelRegistry")


def get_staking_pool() -> Any:
    return _get_contract("StakingPool")


def get_verification_oracle() -> Any:
    return _get_contract("VerificationOracle")


def get_reward_distributor() -> Any:
    return _get_contract("RewardDistributor")


def reset_contracts() -> None:
    """Clear the contract cache (useful for tests)."""
    global _w3, _addresses, _contracts
    _w3 = None
    _addresses = {}
    _contracts = {}
