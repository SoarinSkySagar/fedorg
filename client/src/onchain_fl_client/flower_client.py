"""Flower NumPyClient for the hospital federated learning participant.

Critical invariant: fit() calls commit_pot() and WAITS for on-chain
confirmation before returning parameters to the aggregator.  The tx hash
is included in the metrics dict so the server can verify the commitment.
"""

from __future__ import annotations

import asyncio
import json
from typing import Any

import structlog
from flwr.client import NumPyClient
from flwr.common import Config, NDArrays, Scalar

from onchain_fl_client.chain.client_wallet import ClientWallet
from onchain_fl_client.pot.logger import TrainingLogger
from onchain_fl_client.trainers.base import BaseTrainer

logger: structlog.BoundLogger = structlog.get_logger(__name__)


class FLClient(NumPyClient):
    """Wraps a BaseTrainer for use with Flower, adding on-chain PoT commitment.

    Args:
        trainer: A concrete BaseTrainer (ResNet18Trainer or TabularMLPTrainer).
        train_loader: DataLoader for training data.
        val_loader: DataLoader for validation data.
        wallet: ClientWallet for on-chain operations.
        dataset_size: Number of training samples (included in the PoT log).
    """

    def __init__(
        self,
        trainer: BaseTrainer,
        train_loader: Any,
        val_loader: Any,
        wallet: ClientWallet,
        dataset_size: int | None = None,
    ) -> None:
        self._trainer = trainer
        self._train_loader = train_loader
        self._val_loader = val_loader
        self._wallet = wallet
        self._dataset_size = dataset_size

    # ------------------------------------------------------------------
    # Flower interface
    # ------------------------------------------------------------------

    def get_parameters(self, config: Config) -> NDArrays:
        return self._trainer.get_parameters()

    def fit(
        self, parameters: NDArrays, config: Config
    ) -> tuple[NDArrays, int, dict[str, Scalar]]:
        """Train, commit PoT on-chain (waiting for confirmation), return params.

        Metrics returned:
          - loss, accuracy: training metrics
          - log_json: canonical JSON of the training log (string)
          - nonce: hex-encoded 32-byte nonce
          - pot_hash: hex-encoded 32-byte commitment hash
          - pot_tx: on-chain tx hash (or "" if already committed)
          - client_address: committing account address
        """
        if "model_id" not in config:
            raise ValueError("Flower fit config must include model_id")
        if "round_id" not in config:
            raise ValueError("Flower fit config must include round_id")
        model_id = int(config["model_id"])
        round_id = int(config["round_id"])

        self._trainer.set_parameters(parameters)

        with TrainingLogger(dataset_size=self._dataset_size) as training_log:
            train_metrics = self._trainer.fit(
                self._train_loader,
                epochs=int(config.get("epochs", 1)),
                logger=training_log,
            )
            log_dict, nonce, pot_hash = training_log.finalize()

        logger.info(
            "fit_complete_committing_pot",
            model_id=model_id,
            round_id=round_id,
            pot_hash=pot_hash.hex(),
        )

        # Commit on-chain and WAIT for confirmation
        loop = asyncio.new_event_loop()
        try:
            pot_tx = loop.run_until_complete(
                self._wallet.commit_pot(model_id, round_id, pot_hash)
            )
        finally:
            loop.close()

        logger.info("pot_committed_on_chain", model_id=model_id, round_id=round_id, tx=pot_tx)

        num_examples = int(train_metrics.get("num_examples", 0))
        metrics: dict[str, Scalar] = {
            "loss": float(train_metrics.get("loss", 0.0)),
            "accuracy": float(train_metrics.get("accuracy", 0.0)),
            "log_json": json.dumps(log_dict),
            "nonce": nonce.hex(),
            "pot_hash": pot_hash.hex(),
            "pot_tx": pot_tx,
            "client_address": self._wallet.address,
        }
        return self._trainer.get_parameters(), num_examples, metrics

    def evaluate(
        self, parameters: NDArrays, config: Config
    ) -> tuple[float, int, dict[str, Scalar]]:
        self._trainer.set_parameters(parameters)
        eval_metrics = self._trainer.evaluate(self._val_loader)
        loss = float(eval_metrics.get("loss", 0.0))
        num_examples = int(eval_metrics.get("num_examples", 0))
        metrics: dict[str, Scalar] = {
            "accuracy": float(eval_metrics.get("accuracy", 0.0)),
        }
        return loss, num_examples, metrics
