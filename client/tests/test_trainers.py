"""Tests for ResNet18Trainer and TabularMLPTrainer (P4.3)."""

from __future__ import annotations

import numpy as np
import torch
from torch.utils.data import DataLoader, TensorDataset

from onchain_fl_client.pot.logger import TrainingLogger
from onchain_fl_client.trainers.base import BaseTrainer
from onchain_fl_client.trainers.resnet18 import ResNet18Trainer, build_resnet18
from onchain_fl_client.trainers.tabular_mlp import TabularMLP, TabularMLPTrainer

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

_NUM_CLASSES = 3


def _make_image_loader(n: int = 16, batch_size: int = 8) -> DataLoader:
    x = torch.randn(n, 3, 32, 32)
    y = torch.randint(0, _NUM_CLASSES, (n,))
    return DataLoader(TensorDataset(x, y), batch_size=batch_size)


def _make_tabular_loader(
    n: int = 16,
    batch_size: int = 8,
    num_cat: int = 2,
    vocab: int = 5,
    num_cont: int = 4,
    num_classes: int = _NUM_CLASSES,
) -> DataLoader:
    x_cat = torch.randint(0, vocab, (n, num_cat))
    x_cont = torch.randn(n, num_cont)
    y = torch.randint(0, num_classes, (n,))
    return DataLoader(TensorDataset(x_cat, x_cont, y), batch_size=batch_size)


# ---------------------------------------------------------------------------
# build_resnet18
# ---------------------------------------------------------------------------


def test_build_resnet18_default_classes() -> None:
    model = build_resnet18(num_classes=10)
    assert model.fc.out_features == 10  # type: ignore[union-attr]


def test_build_resnet18_custom_classes() -> None:
    model = build_resnet18(num_classes=_NUM_CLASSES)
    assert model.fc.out_features == _NUM_CLASSES  # type: ignore[union-attr]


def test_build_resnet18_output_shape() -> None:
    model = build_resnet18(num_classes=_NUM_CLASSES)
    model.eval()
    with torch.no_grad():
        out = model(torch.randn(2, 3, 32, 32))
    assert out.shape == (2, _NUM_CLASSES)


# ---------------------------------------------------------------------------
# ResNet18Trainer — base interface
# ---------------------------------------------------------------------------


def test_resnet18_trainer_is_base_trainer() -> None:
    trainer = ResNet18Trainer(num_classes=_NUM_CLASSES)
    assert isinstance(trainer, BaseTrainer)


def test_resnet18_get_set_parameters_roundtrip() -> None:
    trainer = ResNet18Trainer(num_classes=_NUM_CLASSES)
    params = trainer.get_parameters()
    assert all(isinstance(p, np.ndarray) for p in params)

    trainer2 = ResNet18Trainer(num_classes=_NUM_CLASSES)
    trainer2.set_parameters(params)
    params2 = trainer2.get_parameters()
    for a, b in zip(params, params2, strict=True):
        np.testing.assert_array_equal(a, b)


def test_resnet18_fit_returns_metrics() -> None:
    trainer = ResNet18Trainer(num_classes=_NUM_CLASSES, total_epochs=1)
    loader = _make_image_loader()
    metrics = trainer.fit(loader, epochs=1)
    assert "loss" in metrics
    assert "accuracy" in metrics
    assert "num_examples" in metrics
    assert metrics["num_examples"] == 16


def test_resnet18_evaluate_returns_metrics() -> None:
    trainer = ResNet18Trainer(num_classes=_NUM_CLASSES)
    loader = _make_image_loader()
    metrics = trainer.evaluate(loader)
    assert 0.0 <= metrics["accuracy"] <= 1.0


def test_resnet18_fit_with_training_logger() -> None:
    trainer = ResNet18Trainer(num_classes=_NUM_CLASSES, total_epochs=1)
    loader = _make_image_loader(n=8, batch_size=4)

    with TrainingLogger(dataset_size=8) as log:
        trainer.fit(loader, epochs=1, logger=log)
        log_dict, nonce, pot_hash = log.finalize()

    assert len(log_dict["entries"]) == 2  # 8 samples / batch_size 4 = 2 batches
    assert isinstance(pot_hash, bytes) and len(pot_hash) == 32


def test_resnet18_parameters_change_after_fit() -> None:
    trainer = ResNet18Trainer(num_classes=_NUM_CLASSES, total_epochs=1)
    params_before = [p.copy() for p in trainer.get_parameters()]
    loader = _make_image_loader()
    trainer.fit(loader, epochs=1)
    params_after = trainer.get_parameters()
    changed = any(not np.array_equal(a, b) for a, b in zip(params_before, params_after, strict=True))
    assert changed, "Model weights did not change after training"


# ---------------------------------------------------------------------------
# TabularMLP
# ---------------------------------------------------------------------------


def test_tabular_mlp_forward_shape() -> None:
    model = TabularMLP(
        cat_dims=[(5, 4), (3, 2)],
        num_continuous=4,
        hidden_dims=[32, 16],
        num_classes=_NUM_CLASSES,
    )
    model.eval()
    x_cat = torch.randint(0, 3, (8, 2))
    x_cont = torch.randn(8, 4)
    with torch.no_grad():
        out = model(x_cat, x_cont)
    assert out.shape == (8, _NUM_CLASSES)


def test_tabular_mlp_no_cat_features() -> None:
    model = TabularMLP(
        cat_dims=[],
        num_continuous=6,
        hidden_dims=[16],
        num_classes=2,
    )
    model.eval()
    x_cat = torch.zeros(4, 0, dtype=torch.int64)
    x_cont = torch.randn(4, 6)
    with torch.no_grad():
        out = model(x_cat, x_cont)
    assert out.shape == (4, 2)


# ---------------------------------------------------------------------------
# TabularMLPTrainer
# ---------------------------------------------------------------------------


def test_tabular_trainer_is_base_trainer() -> None:
    trainer = TabularMLPTrainer(
        cat_dims=[(5, 4)], num_continuous=4, num_classes=_NUM_CLASSES
    )
    assert isinstance(trainer, BaseTrainer)


def test_tabular_trainer_fit_returns_metrics() -> None:
    trainer = TabularMLPTrainer(
        cat_dims=[(5, 4), (3, 2)], num_continuous=4, num_classes=_NUM_CLASSES
    )
    # vocab=3 keeps all indices in range for both embeddings (size 3 and 5)
    loader = _make_tabular_loader(vocab=3)
    metrics = trainer.fit(loader, epochs=1)
    assert "loss" in metrics
    assert "accuracy" in metrics
    assert metrics["num_examples"] == 16


def test_tabular_trainer_evaluate_returns_metrics() -> None:
    trainer = TabularMLPTrainer(
        cat_dims=[(5, 4)], num_continuous=4, num_classes=_NUM_CLASSES
    )
    loader = _make_tabular_loader()
    metrics = trainer.evaluate(loader)
    assert 0.0 <= metrics["accuracy"] <= 1.0


def test_tabular_trainer_fit_with_logger() -> None:
    trainer = TabularMLPTrainer(
        cat_dims=[(5, 4)], num_continuous=4, num_classes=_NUM_CLASSES
    )
    loader = _make_tabular_loader(n=8, batch_size=4)

    with TrainingLogger(dataset_size=8) as log:
        trainer.fit(loader, epochs=1, logger=log)
        log_dict, _, pot_hash = log.finalize()

    assert len(log_dict["entries"]) == 2
    assert len(pot_hash) == 32


def test_tabular_get_set_parameters_roundtrip() -> None:
    trainer = TabularMLPTrainer(
        cat_dims=[(5, 4)], num_continuous=4, num_classes=_NUM_CLASSES
    )
    params = trainer.get_parameters()
    trainer2 = TabularMLPTrainer(
        cat_dims=[(5, 4)], num_continuous=4, num_classes=_NUM_CLASSES
    )
    trainer2.set_parameters(params)
    params2 = trainer2.get_parameters()
    for a, b in zip(params, params2, strict=True):
        np.testing.assert_array_equal(a, b)
