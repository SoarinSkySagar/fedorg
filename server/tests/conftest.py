"""Shared pytest fixtures."""

import os

import pytest
from fastapi.testclient import TestClient

# Point at a test env file if it exists; otherwise use defaults
os.environ.setdefault(
    "DATABASE_URL", "postgresql+asyncpg://postgres:postgres@localhost:5432/test_onchain_fl"
)
os.environ.setdefault(
    "AGGREGATOR_PRIVATE_KEY", "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80"
)
os.environ.setdefault("AGGREGATOR_API_SECRET", "test-secret")
os.environ.setdefault("PINATA_API_KEY", "test-key")
os.environ.setdefault("PINATA_SECRET_KEY", "test-secret")


@pytest.fixture(scope="session")
def app():
    from onchain_fl_server.api.app import create_app

    # Clear settings cache so env vars above are picked up
    from onchain_fl_server.chain import config as cfg_module

    cfg_module.get_settings.cache_clear()
    return create_app()


@pytest.fixture(scope="session")
def client(app):
    with TestClient(app, raise_server_exceptions=False) as c:
        yield c
