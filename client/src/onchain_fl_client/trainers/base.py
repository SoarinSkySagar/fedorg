"""Abstract base class for all reference trainers."""

from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any

import numpy as np
import torch
import torch.nn as nn

from onchain_fl_client.pot.logger import TrainingLogger


class BaseTrainer(ABC):
    """Common interface every concrete trainer must implement."""

    def __init__(self, model: nn.Module, device: str | torch.device = "cpu") -> None:
        self.model = model
        self.device = torch.device(device)
        self.model.to(self.device)

    # ------------------------------------------------------------------
    # Parameter exchange (Flower-compatible)
    # ------------------------------------------------------------------

    def get_parameters(self) -> list[np.ndarray[Any, Any]]:
        """Return model weights as a list of numpy arrays."""
        return [val.cpu().numpy() for _, val in self.model.state_dict().items()]

    def set_parameters(self, parameters: list[np.ndarray[Any, Any]]) -> None:
        """Load model weights from a list of numpy arrays."""
        state_dict = self.model.state_dict()
        params_dict = zip(state_dict.keys(), parameters, strict=True)
        state_dict = {k: torch.tensor(v) for k, v in params_dict}
        self.model.load_state_dict(state_dict, strict=True)

    # ------------------------------------------------------------------
    # Training
    # ------------------------------------------------------------------

    @abstractmethod
    def fit(
        self,
        train_loader: Any,
        *,
        epochs: int = 1,
        logger: TrainingLogger | None = None,
    ) -> dict[str, float]:
        """Train for *epochs* and return a metrics dict.

        If *logger* is provided, call ``logger.record(...)`` for every batch.
        """

    @abstractmethod
    def evaluate(self, val_loader: Any) -> dict[str, float]:
        """Evaluate on *val_loader* and return a metrics dict."""
