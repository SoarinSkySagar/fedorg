"""Pydantic-settings configuration for on-chain interaction."""

import functools
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    # Database
    database_url: str = Field(
        default="postgresql+asyncpg://postgres:postgres@localhost:5432/onchain_fl",
        description="Async SQLAlchemy connection URL",
    )

    # RPC
    rpc_url: str = Field(
        default="http://localhost:8545",
        description="Ethereum RPC URL",
    )

    # Aggregator wallet — never log this value
    aggregator_private_key: str = Field(
        default="",
        description="Hex-encoded private key for the aggregator wallet",
    )

    # Contract addresses file (JSON)
    contracts_file: Path = Field(
        default=Path("deployments/31337.json"),
        description="Path to the JSON file with deployed contract addresses",
    )

    # IPFS gateway for size lookups
    ipfs_gateway_url: str = Field(
        default="https://gateway.pinata.cloud/ipfs",
        description="Public IPFS gateway base URL",
    )

    # JWT signing secret for aggregator API endpoints
    aggregator_api_secret: str = Field(
        default="dev-secret-change-me",
        description="Secret used to sign JWT tokens for aggregator-only endpoints",
    )

    # Frontend origin for CORS
    frontend_url: str = Field(
        default="http://localhost:3000",
        description="Production frontend URL for CORS allowlist",
    )


@functools.lru_cache
def get_settings() -> Settings:
    """Return a cached Settings singleton (reload by clearing the cache)."""
    return Settings()
