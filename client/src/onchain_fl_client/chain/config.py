"""Pydantic-settings configuration for the hospital client."""

import functools
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class ClientSettings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # Hospital wallet
    client_private_key: str = Field(
        default="",
        description="Hex-encoded private key for the hospital wallet",
    )

    # RPC
    rpc_url: str = Field(default="http://localhost:8545", description="Ethereum RPC URL")

    # Contract addresses (same JSON as server; path via env)
    contracts_file: Path = Field(
        default=Path("deployments/31337.json"),
        description="Path to deployed contract addresses JSON",
    )

    # IPFS gateway
    ipfs_gateway_url: str = Field(
        default="https://gateway.pinata.cloud/ipfs",
        description="Public IPFS gateway base URL",
    )

    # Ponder GraphQL endpoint for reward lookups
    ponder_graphql_url: str = Field(
        default="http://localhost:42069/graphql",
        description="Ponder GraphQL endpoint",
    )

    # Minimum stake threshold before daemon refuses to start
    min_stake_wei: int = Field(
        default=100 * 10**18,
        description="Minimum ETH stake in wei",
    )

    # SQLite persistence for daemon state
    state_db_path: Path = Field(
        default=Path("~/.local/share/onchain-fl-client/state.db"),
        description="Path to the client daemon SQLite state database",
    )

    # Flower server address
    server_address: str = Field(
        default="localhost:8080",
        description="Flower aggregation server gRPC address",
    )

    # FHIR data privacy settings
    institution_salt: str = Field(
        default="",
        description="Per-institution salt for patient ID pseudonymization",
    )
    date_offset_days: int = Field(
        default=0,
        description="Days to shift all dates for temporal de-correlation",
    )


@functools.lru_cache
def get_settings() -> ClientSettings:
    return ClientSettings()
