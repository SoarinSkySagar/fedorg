"""Pydantic models for Proof-of-Training data structures."""

from pydantic import BaseModel, ConfigDict, Field


class LogEntry(BaseModel):
    """A single per-batch training log entry."""

    model_config = ConfigDict(extra="allow")

    batch_idx: int
    loss: float
    accuracy: float | None = None
    batch_size: int | None = None
    timestamp_ns: int | None = None


class TrainingLog(BaseModel):
    """The complete training log produced by a client during a round."""

    model_config = ConfigDict(extra="allow")

    entries: list[LogEntry] = Field(min_length=1)
    dataset_size: int | None = None


class VerificationResult(BaseModel):
    """Result of running all PoT checks against a submission."""

    passed: bool
    failures: list[str]
