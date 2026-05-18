"""TabularMLP trainer: embeddings + skip connections + BatchNorm + GELU."""

from __future__ import annotations

from typing import Any

import torch
import torch.nn as nn
from torch.optim import AdamW
from torch.optim.lr_scheduler import CosineAnnealingLR

from onchain_fl_client.pot.logger import TrainingLogger
from onchain_fl_client.trainers.base import BaseTrainer


class _SkipBlock(nn.Module):
    """One hidden layer with BatchNorm + GELU + residual skip."""

    def __init__(self, in_dim: int, out_dim: int) -> None:
        super().__init__()
        self.linear = nn.Linear(in_dim, out_dim)
        self.bn = nn.BatchNorm1d(out_dim)
        self.act = nn.GELU()
        self.skip = nn.Linear(in_dim, out_dim) if in_dim != out_dim else nn.Identity()

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.act(self.bn(self.linear(x))) + self.skip(x)  # type: ignore[no-any-return]


class TabularMLP(nn.Module):
    """MLP for tabular data with categorical embeddings and skip connections.

    Args:
        cat_dims: list of (vocab_size, embed_dim) per categorical column.
        num_continuous: number of continuous input features.
        hidden_dims: hidden layer widths.
        num_classes: number of output classes.
        dropout: dropout probability applied between blocks.
    """

    def __init__(
        self,
        cat_dims: list[tuple[int, int]],
        num_continuous: int,
        hidden_dims: list[int],
        num_classes: int,
        dropout: float = 0.1,
    ) -> None:
        super().__init__()
        self.embeddings = nn.ModuleList(
            [nn.Embedding(vocab, dim) for vocab, dim in cat_dims]
        )
        embed_total = sum(dim for _, dim in cat_dims)
        in_dim = embed_total + num_continuous

        blocks: list[nn.Module] = []
        current = in_dim
        for h in hidden_dims:
            blocks.append(_SkipBlock(current, h))
            blocks.append(nn.Dropout(dropout))
            current = h
        self.blocks = nn.Sequential(*blocks)
        self.head = nn.Linear(current, num_classes)

    def forward(
        self,
        x_cat: torch.Tensor,  # (B, num_cat) int64
        x_cont: torch.Tensor,  # (B, num_continuous) float32
    ) -> torch.Tensor:
        embeds = [emb(x_cat[:, i]) for i, emb in enumerate(self.embeddings)]
        parts: list[torch.Tensor] = embeds + [x_cont]
        x = torch.cat(parts, dim=1)
        x = self.blocks(x)
        return self.head(x)  # type: ignore[no-any-return]


class TabularMLPTrainer(BaseTrainer):
    """Train a TabularMLP with AdamW + cosine LR."""

    def __init__(
        self,
        cat_dims: list[tuple[int, int]],
        num_continuous: int,
        hidden_dims: list[int] | None = None,
        num_classes: int = 2,
        dropout: float = 0.1,
        lr: float = 1e-3,
        weight_decay: float = 1e-4,
        device: str | torch.device = "cpu",
    ) -> None:
        if hidden_dims is None:
            hidden_dims = [256, 128]
        model = TabularMLP(
            cat_dims=cat_dims,
            num_continuous=num_continuous,
            hidden_dims=hidden_dims,
            num_classes=num_classes,
            dropout=dropout,
        )
        super().__init__(model, device=device)
        self._lr = lr
        self._weight_decay = weight_decay
        self._criterion = nn.CrossEntropyLoss()

    def fit(
        self,
        train_loader: Any,
        *,
        epochs: int = 1,
        logger: TrainingLogger | None = None,
    ) -> dict[str, float]:
        self.model.train()
        optimizer = AdamW(
            self.model.parameters(), lr=self._lr, weight_decay=self._weight_decay
        )
        scheduler = CosineAnnealingLR(optimizer, T_max=max(epochs * len(train_loader), 1))

        total_loss = 0.0
        total_correct = 0
        total_samples = 0
        global_batch = 0

        for _ in range(epochs):
            for batch in train_loader:
                x_cat, x_cont, y = batch
                x_cat = x_cat.to(self.device)
                x_cont = x_cont.to(self.device)
                y = y.to(self.device)

                optimizer.zero_grad()
                logits = self.model(x_cat, x_cont)
                loss = self._criterion(logits, y)
                loss.backward()
                optimizer.step()
                scheduler.step()

                batch_loss = loss.item()
                preds = logits.argmax(dim=1)
                bs = int(x_cat.size(0))
                correct = int((preds == y).sum().item())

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
            for batch in val_loader:
                x_cat, x_cont, y = batch
                x_cat = x_cat.to(self.device)
                x_cont = x_cont.to(self.device)
                y = y.to(self.device)
                logits = self.model(x_cat, x_cont)
                loss = self._criterion(logits, y)
                preds = logits.argmax(dim=1)
                bs = int(x_cat.size(0))
                total_loss += loss.item() * bs
                total_correct += int((preds == y).sum().item())
                total_samples += bs

        avg_loss = total_loss / max(total_samples, 1)
        accuracy = total_correct / max(total_samples, 1)
        return {"loss": avg_loss, "accuracy": accuracy, "num_examples": total_samples}
