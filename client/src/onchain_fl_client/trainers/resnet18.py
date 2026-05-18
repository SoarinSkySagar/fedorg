"""ResNet-18 trainer with AdamW, cosine LR schedule, warmup, and mixed precision."""

from __future__ import annotations

from typing import Any

import torch
import torch.nn as nn
from torch.amp import GradScaler  # type: ignore[attr-defined]
from torch.optim import AdamW
from torch.optim.lr_scheduler import CosineAnnealingLR, LinearLR, SequentialLR
from torchvision.models import ResNet18_Weights, resnet18

from onchain_fl_client.pot.logger import TrainingLogger
from onchain_fl_client.trainers.base import BaseTrainer


def build_resnet18(num_classes: int = 10, pretrained: bool = False) -> nn.Module:
    weights = ResNet18_Weights.DEFAULT if pretrained else None
    model = resnet18(weights=weights)
    in_features: int = model.fc.in_features
    model.fc = nn.Linear(in_features, num_classes)
    return model  # type: ignore[no-any-return]


class ResNet18Trainer(BaseTrainer):
    """Train a ResNet-18 with AdamW + cosine LR + linear warmup + AMP."""

    def __init__(
        self,
        num_classes: int = 10,
        lr: float = 1e-3,
        weight_decay: float = 1e-4,
        warmup_epochs: int = 1,
        total_epochs: int = 10,
        device: str | torch.device = "cpu",
        pretrained: bool = False,
    ) -> None:
        model = build_resnet18(num_classes=num_classes, pretrained=pretrained)
        super().__init__(model, device=device)
        self._lr = lr
        self._weight_decay = weight_decay
        self._warmup_epochs = warmup_epochs
        self._total_epochs = total_epochs
        self._criterion = nn.CrossEntropyLoss()
        # AMP scaler — no-op on CPU
        self._scaler = GradScaler("cuda", enabled=self.device.type == "cuda")

    def _build_optimizer_and_scheduler(
        self, num_steps_per_epoch: int
    ) -> tuple[AdamW, SequentialLR]:
        optimizer = AdamW(
            self.model.parameters(), lr=self._lr, weight_decay=self._weight_decay
        )
        warmup_steps = self._warmup_epochs * num_steps_per_epoch
        total_steps = self._total_epochs * num_steps_per_epoch
        cosine_steps = max(total_steps - warmup_steps, 1)

        warmup_sched = LinearLR(
            optimizer, start_factor=1e-3, end_factor=1.0, total_iters=warmup_steps
        )
        cosine_sched = CosineAnnealingLR(optimizer, T_max=cosine_steps, eta_min=1e-6)
        scheduler = SequentialLR(
            optimizer,
            schedulers=[warmup_sched, cosine_sched],
            milestones=[warmup_steps],
        )
        return optimizer, scheduler

    def fit(
        self,
        train_loader: Any,
        *,
        epochs: int = 1,
        logger: TrainingLogger | None = None,
    ) -> dict[str, float]:
        self.model.train()
        optimizer, scheduler = self._build_optimizer_and_scheduler(len(train_loader))

        total_loss = 0.0
        total_correct = 0
        total_samples = 0
        global_batch = 0

        use_amp = self.device.type == "cuda"

        for _ in range(epochs):
            for x, y in train_loader:
                x = x.to(self.device)
                y = y.to(self.device)

                optimizer.zero_grad()
                with torch.autocast(device_type=self.device.type, enabled=use_amp):
                    logits = self.model(x)
                    loss = self._criterion(logits, y)

                self._scaler.scale(loss).backward()
                self._scaler.step(optimizer)
                self._scaler.update()
                scheduler.step()

                batch_loss = loss.item()
                preds = logits.argmax(dim=1)
                correct = int((preds == y).sum().item())
                bs = int(x.size(0))

                total_loss += batch_loss * bs
                total_correct += correct
                total_samples += bs

                if logger is not None:
                    logger.record(
                        batch_idx=global_batch,
                        loss=batch_loss,
                        accuracy=correct / bs if bs > 0 else 0.0,
                        batch_size=bs,
                    )
                global_batch += 1

        avg_loss = total_loss / max(total_samples, 1)
        accuracy = total_correct / max(total_samples, 1)
        return {"loss": avg_loss, "accuracy": accuracy, "num_examples": total_samples}

    def evaluate(self, val_loader: Any) -> dict[str, float]:
        self.model.eval()
        total_loss = 0.0
        total_correct = 0
        total_samples = 0

        with torch.no_grad():
            for x, y in val_loader:
                x = x.to(self.device)
                y = y.to(self.device)
                logits = self.model(x)
                loss = self._criterion(logits, y)
                preds = logits.argmax(dim=1)
                bs = int(x.size(0))
                total_loss += loss.item() * bs
                total_correct += int((preds == y).sum().item())
                total_samples += bs

        avg_loss = total_loss / max(total_samples, 1)
        accuracy = total_correct / max(total_samples, 1)
        return {"loss": avg_loss, "accuracy": accuracy, "num_examples": total_samples}
