"""Training-log capture for Proof-of-Training commitments.

Usage::

    with TrainingLogger(dataset_size=len(dataset)) as log:
        for batch_idx, (x, y) in enumerate(loader):
            loss = train_step(x, y)
            log.record(batch_idx=batch_idx, loss=loss, batch_size=len(x))

    log_dict, nonce, pot_hash = log.finalize()

*pot_hash* is SHA-256(canonical_json(log_dict) || nonce) — identical to
the server's verification path.
"""

from __future__ import annotations

import hashlib
import os
import time
from types import TracebackType
from typing import Any

import structlog

from onchain_fl_client.pot.canonical import canonical_json

logger: structlog.BoundLogger = structlog.get_logger(__name__)

_NONCE_BYTES = 32


class TrainingLogger:
    """Context manager that accumulates per-batch metrics and produces a PoT commitment."""

    def __init__(self, dataset_size: int | None = None) -> None:
        self._dataset_size = dataset_size
        self._entries: list[dict[str, Any]] = []
        self._nonce: bytes | None = None
        self._finalised = False

    # ------------------------------------------------------------------
    # Context manager protocol
    # ------------------------------------------------------------------

    def __enter__(self) -> TrainingLogger:
        self._nonce = os.urandom(_NONCE_BYTES)
        self._entries = []
        self._finalised = False
        logger.debug("training_logger_started", dataset_size=self._dataset_size)
        return self

    def __exit__(
        self,
        exc_type: type[BaseException] | None,
        exc_val: BaseException | None,
        exc_tb: TracebackType | None,
    ) -> None:
        if exc_type is not None:
            logger.warning("training_logger_aborted_due_to_exception", exc=str(exc_val))

    # ------------------------------------------------------------------
    # Recording
    # ------------------------------------------------------------------

    def record(
        self,
        *,
        batch_idx: int,
        loss: float,
        accuracy: float | None = None,
        batch_size: int | None = None,
    ) -> None:
        """Append one batch entry.  May be called from the training loop."""
        if self._finalised:
            raise RuntimeError("TrainingLogger has already been finalised — cannot record more")
        entry: dict[str, Any] = {
            "batch_idx": batch_idx,
            "loss": float(loss),
            "timestamp_ns": time.time_ns(),
        }
        if accuracy is not None:
            entry["accuracy"] = float(accuracy)
        if batch_size is not None:
            entry["batch_size"] = int(batch_size)
        self._entries.append(entry)

    # ------------------------------------------------------------------
    # Finalisation
    # ------------------------------------------------------------------

    def finalize(self) -> tuple[dict[str, Any], bytes, bytes]:
        """Compute and return (log_dict, nonce, pot_hash).

        *pot_hash* = SHA-256(canonical_json(log_dict) || nonce)

        Must be called after ``__enter__`` and before ``__exit__`` (or after
        the ``with`` block completes without error).
        """
        if self._nonce is None:
            raise RuntimeError("TrainingLogger must be used as a context manager (call __enter__)")
        if not self._entries:
            raise ValueError("No batches were recorded — cannot produce a PoT commitment")
        if self._finalised:
            raise RuntimeError("finalize() has already been called")

        log_dict: dict[str, Any] = {"entries": self._entries}
        if self._dataset_size is not None:
            log_dict["dataset_size"] = self._dataset_size

        log_bytes = canonical_json(log_dict)
        pot_hash = hashlib.sha256(log_bytes + self._nonce).digest()

        self._finalised = True
        logger.info(
            "training_log_finalised",
            num_entries=len(self._entries),
            pot_hash=pot_hash.hex(),
        )
        return log_dict, self._nonce, pot_hash
