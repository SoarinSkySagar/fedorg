"""Tests for FLClient (P4.5) — Flower NumPyClient with on-chain PoT commitment."""

from __future__ import annotations

import hashlib
import json
from unittest.mock import AsyncMock, MagicMock

import numpy as np
import torch
from torch.utils.data import DataLoader, TensorDataset

from onchain_fl_client.flower_client import FLClient
from onchain_fl_client.trainers.tabular_mlp import TabularMLPTrainer

_NUM_CLASSES = 2


def _make_tabular_loader(n: int = 8, batch_size: int = 4) -> DataLoader:
    x_cat = torch.randint(0, 3, (n, 1))
    x_cont = torch.randn(n, 4)
    y = torch.randint(0, _NUM_CLASSES, (n,))
    return DataLoader(TensorDataset(x_cat, x_cont, y), batch_size=batch_size)


def _make_wallet_mock(tx_hash: str = "0x" + "ab" * 32) -> MagicMock:
    wallet = MagicMock()
    wallet.address = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266"
    wallet.commit_pot = AsyncMock(return_value=tx_hash)
    return wallet


def _make_client(tx_hash: str = "0x" + "ab" * 32) -> FLClient:
    trainer = TabularMLPTrainer(
        cat_dims=[(5, 4)], num_continuous=4, num_classes=_NUM_CLASSES
    )
    loader = _make_tabular_loader()
    wallet = _make_wallet_mock(tx_hash)
    return FLClient(
        trainer=trainer,
        train_loader=loader,
        val_loader=loader,
        wallet=wallet,
        dataset_size=8,
    )


# ---------------------------------------------------------------------------
# get_parameters
# ---------------------------------------------------------------------------


def test_get_parameters_returns_list_of_ndarrays() -> None:
    client = _make_client()
    params = client.get_parameters(config={})
    assert all(isinstance(p, np.ndarray) for p in params)


# ---------------------------------------------------------------------------
# fit — structure of return values
# ---------------------------------------------------------------------------


def test_fit_returns_tuple_of_correct_types() -> None:
    client = _make_client()
    params = client.get_parameters(config={})
    result = client.fit(params, config={"model_id": 1, "round_id": 1, "epochs": 1})
    assert isinstance(result, tuple) and len(result) == 3
    returned_params, num_examples, metrics = result
    assert all(isinstance(p, np.ndarray) for p in returned_params)
    assert isinstance(num_examples, int) and num_examples > 0
    assert isinstance(metrics, dict)


def test_fit_metrics_contain_required_keys() -> None:
    client = _make_client()
    params = client.get_parameters(config={})
    _, _, metrics = client.fit(params, config={"model_id": 1, "round_id": 1})
    for key in (
        "loss",
        "accuracy",
        "log_json",
        "nonce",
        "pot_hash",
        "pot_tx",
        "client_address",
    ):
        assert key in metrics, f"Missing key: {key}"


def test_fit_pot_hash_is_valid_sha256_hex() -> None:
    client = _make_client()
    params = client.get_parameters(config={})
    _, _, metrics = client.fit(params, config={"model_id": 1, "round_id": 1})
    pot_hash_hex = metrics["pot_hash"]
    assert isinstance(pot_hash_hex, str) and len(pot_hash_hex) == 64
    # Should be valid hex
    bytes.fromhex(str(pot_hash_hex))


def test_fit_nonce_is_32_byte_hex() -> None:
    client = _make_client()
    params = client.get_parameters(config={})
    _, _, metrics = client.fit(params, config={"model_id": 1, "round_id": 1})
    nonce_hex = metrics["nonce"]
    assert isinstance(nonce_hex, str) and len(nonce_hex) == 64


def test_fit_log_json_is_valid_json_with_entries() -> None:
    client = _make_client()
    params = client.get_parameters(config={})
    _, _, metrics = client.fit(params, config={"model_id": 1, "round_id": 1})
    log_dict = json.loads(str(metrics["log_json"]))
    assert "entries" in log_dict
    assert len(log_dict["entries"]) > 0


def test_fit_pot_hash_matches_log_and_nonce() -> None:
    """Verify that SHA-256(canonical_json(log) || nonce) == pot_hash."""
    from onchain_fl_client.pot.canonical import canonical_json

    client = _make_client()
    params = client.get_parameters(config={})
    _, _, metrics = client.fit(params, config={"model_id": 1, "round_id": 1})

    log_dict = json.loads(str(metrics["log_json"]))
    nonce = bytes.fromhex(str(metrics["nonce"]))
    pot_hash = bytes.fromhex(str(metrics["pot_hash"]))

    expected = hashlib.sha256(canonical_json(log_dict) + nonce).digest()
    assert pot_hash == expected


def test_fit_pot_tx_equals_wallet_return_value() -> None:
    tx = "0x" + "cc" * 32
    client = _make_client(tx_hash=tx)
    params = client.get_parameters(config={})
    _, _, metrics = client.fit(params, config={"model_id": 1, "round_id": 1})
    assert metrics["pot_tx"] == tx


# ---------------------------------------------------------------------------
# Critical invariant: commit_pot is called and awaited before returning
# ---------------------------------------------------------------------------


def test_fit_calls_commit_pot_exactly_once() -> None:
    client = _make_client()
    params = client.get_parameters(config={})
    client.fit(params, config={"model_id": 1, "round_id": 5})
    client._wallet.commit_pot.assert_awaited_once()


def test_fit_passes_correct_round_id_to_commit_pot() -> None:
    client = _make_client()
    params = client.get_parameters(config={})
    client.fit(params, config={"model_id": 1, "round_id": 42})
    call_args = client._wallet.commit_pot.call_args
    assert call_args[0][1] == 42


def test_fit_passes_correct_model_id_to_commit_pot() -> None:
    client = _make_client()
    params = client.get_parameters(config={})
    client.fit(params, config={"model_id": 7, "round_id": 1})
    call_args = client._wallet.commit_pot.call_args
    assert call_args[0][0] == 7


def test_fit_passes_pot_hash_bytes_to_commit_pot() -> None:
    client = _make_client()
    params = client.get_parameters(config={})
    _, _, metrics = client.fit(params, config={"model_id": 1, "round_id": 1})
    call_args = client._wallet.commit_pot.call_args
    committed_hash: bytes = call_args[0][2]
    assert isinstance(committed_hash, bytes) and len(committed_hash) == 32
    # Must match what was returned in metrics
    assert committed_hash.hex() == metrics["pot_hash"]


# ---------------------------------------------------------------------------
# evaluate
# ---------------------------------------------------------------------------


def test_evaluate_returns_loss_num_examples_metrics() -> None:
    client = _make_client()
    params = client.get_parameters(config={})
    loss, num_examples, metrics = client.evaluate(params, config={})
    assert isinstance(loss, float)
    assert isinstance(num_examples, int) and num_examples > 0
    assert "accuracy" in metrics
    assert 0.0 <= float(metrics["accuracy"]) <= 1.0
