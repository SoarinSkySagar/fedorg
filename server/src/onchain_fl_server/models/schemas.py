"""Pydantic v2 schemas for API request/response shapes."""

import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field

from onchain_fl_server.models.db import JobStatus, RoundStatus

# ---------------------------------------------------------------------------
# Round schemas
# ---------------------------------------------------------------------------


class RoundBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    model_id: int
    round_number: int
    status: RoundStatus
    submission_count: int


class RoundResponse(RoundBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    started_at: datetime
    completed_at: datetime | None = None
    cid: str | None = None


class RoundCreate(BaseModel):
    model_id: int
    min_clients: int = Field(gt=0)
    max_clients: int = Field(gt=0)
    local_epochs: int = Field(gt=0)
    target_accuracy: float = Field(gt=0.0, le=1.0)


class RoundStartResponse(BaseModel):
    round_id: uuid.UUID
    started_at: datetime


class RoundStatusResponse(RoundResponse):
    model_config = ConfigDict(from_attributes=True)

    submissions_received: int
    submissions_expected: int | None = None


class GlobalModelResponse(BaseModel):
    cid: str
    gateway_url: str
    size_bytes: int | None = None


# ---------------------------------------------------------------------------
# Submission schemas
# ---------------------------------------------------------------------------


class SubmissionBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    round_id: uuid.UUID
    client_address: str
    dataset_size: int
    parameters_cid: str


class SubmissionResponse(SubmissionBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    verified: bool | None = None
    received_at: datetime
    training_log: dict[str, Any]


# ---------------------------------------------------------------------------
# AggregatorJob schemas
# ---------------------------------------------------------------------------


class AggregatorJobBase(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    round_id: uuid.UUID
    status: JobStatus


class AggregatorJobResponse(AggregatorJobBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    started_at: datetime
    completed_at: datetime | None = None
    error: str | None = None


# ---------------------------------------------------------------------------
# Model (on-chain FL model) schemas
# ---------------------------------------------------------------------------


class ModelCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    architecture_uri: str = Field(description="IPFS CID of the model architecture")
    metric_kind: str = Field(min_length=1, max_length=50)


class ModelResponse(BaseModel):
    model_id: int
    name: str
    architecture_uri: str
    metric_kind: str
    owner: str
    aggregator: str
    current_round: int
    latest_cid: str | None = None
    active: bool


class ModelRegisterResponse(BaseModel):
    model_id: int
    tx_hash: str


# ---------------------------------------------------------------------------
# Health check
# ---------------------------------------------------------------------------


class HealthResponse(BaseModel):
    status: str
    version: str


# ---------------------------------------------------------------------------
# Error response
# ---------------------------------------------------------------------------


class ErrorResponse(BaseModel):
    error: str
    detail: str
