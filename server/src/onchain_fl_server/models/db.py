"""SQLAlchemy 2.x ORM models for the off-chain aggregator."""

import enum
import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    LargeBinary,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship


class Base(DeclarativeBase):
    """Shared declarative base for all ORM models."""


class RoundStatus(enum.StrEnum):
    PENDING = "pending"
    ACTIVE = "active"
    AGGREGATING = "aggregating"
    COMPLETE = "complete"
    FAILED = "failed"


class JobStatus(enum.StrEnum):
    PENDING = "pending"
    RUNNING = "running"
    SUCCESS = "success"
    FAILED = "failed"


class Round(Base):
    """A single federated learning round."""

    __tablename__ = "rounds"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    model_id: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    round_number: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[RoundStatus] = mapped_column(
        Enum(RoundStatus, name="round_status"), nullable=False, default=RoundStatus.PENDING
    )
    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    cid: Mapped[str | None] = mapped_column(String(128), nullable=True)
    submission_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    submissions: Mapped[list["Submission"]] = relationship(
        "Submission", back_populates="round", cascade="all, delete-orphan"
    )
    jobs: Mapped[list["AggregatorJob"]] = relationship(
        "AggregatorJob", back_populates="round", cascade="all, delete-orphan"
    )


class Submission(Base):
    """A single client's parameter submission for a round."""

    __tablename__ = "submissions"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    round_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("rounds.id", ondelete="CASCADE"), nullable=False, index=True
    )
    client_address: Mapped[str] = mapped_column(String(42), nullable=False, index=True)
    dataset_size: Mapped[int] = mapped_column(Integer, nullable=False)
    parameters_cid: Mapped[str] = mapped_column(String(128), nullable=False)
    training_log: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False)
    nonce: Mapped[bytes] = mapped_column(LargeBinary(32), nullable=False)
    pot_hash: Mapped[bytes] = mapped_column(LargeBinary(32), nullable=False)
    verified: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    received_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    round: Mapped["Round"] = relationship("Round", back_populates="submissions")


class AggregatorJob(Base):
    """Background aggregation job for a round."""

    __tablename__ = "aggregator_jobs"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    round_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("rounds.id", ondelete="CASCADE"), nullable=False, index=True
    )
    status: Mapped[JobStatus] = mapped_column(
        Enum(JobStatus, name="job_status"), nullable=False, default=JobStatus.PENDING
    )
    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    error: Mapped[str | None] = mapped_column(Text, nullable=True)

    round: Mapped["Round"] = relationship("Round", back_populates="jobs")
