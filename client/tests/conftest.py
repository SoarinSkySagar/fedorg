"""Shared test fixtures for the hospital client."""

import pytest

# Provide a deterministic test private key (Anvil account #0)
_TEST_PRIVATE_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80"


@pytest.fixture(autouse=True)
def patch_settings(monkeypatch: pytest.MonkeyPatch) -> None:
    """Inject required env vars so ClientSettings never raises."""
    monkeypatch.setenv("CLIENT_PRIVATE_KEY", _TEST_PRIVATE_KEY)
    monkeypatch.setenv("RPC_URL", "http://localhost:8545")
    # Clear lru_cache so each test gets a fresh settings object
    from onchain_fl_client.chain.config import get_settings

    get_settings.cache_clear()


@pytest.fixture(autouse=True)
def reset_wallet_singleton() -> None:
    """Ensure wallet singleton is torn down between tests."""
    from onchain_fl_client.chain import client_wallet

    client_wallet._wallet = None
    yield
    client_wallet._wallet = None
