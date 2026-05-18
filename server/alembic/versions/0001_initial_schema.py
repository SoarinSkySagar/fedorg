"""initial schema

Revision ID: 0001
Revises:
Create Date: 2025-05-18 00:00:00.000000

"""

from typing import Sequence, Union

import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "0001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Enum types
    round_status = postgresql.ENUM(
        "pending", "active", "aggregating", "complete", "failed", name="round_status"
    )
    job_status = postgresql.ENUM(
        "pending", "running", "success", "failed", name="job_status"
    )
    round_status.create(op.get_bind(), checkfirst=True)
    job_status.create(op.get_bind(), checkfirst=True)

    # rounds table
    op.create_table(
        "rounds",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("model_id", sa.Integer(), nullable=False, index=True),
        sa.Column("round_number", sa.Integer(), nullable=False),
        sa.Column(
            "status",
            sa.Enum(
                "pending", "active", "aggregating", "complete", "failed", name="round_status"
            ),
            nullable=False,
        ),
        sa.Column(
            "started_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("cid", sa.String(128), nullable=True),
        sa.Column("submission_count", sa.Integer(), nullable=False, default=0),
    )

    # submissions table
    op.create_table(
        "submissions",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "round_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("rounds.id", ondelete="CASCADE"),
            nullable=False,
            index=True,
        ),
        sa.Column("client_address", sa.String(42), nullable=False, index=True),
        sa.Column("dataset_size", sa.Integer(), nullable=False),
        sa.Column("parameters_cid", sa.String(128), nullable=False),
        sa.Column("training_log", postgresql.JSON(), nullable=False),
        sa.Column("nonce", sa.LargeBinary(32), nullable=False),
        sa.Column("pot_hash", sa.LargeBinary(32), nullable=False),
        sa.Column("verified", sa.Boolean(), nullable=True),
        sa.Column(
            "received_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )

    # aggregator_jobs table
    op.create_table(
        "aggregator_jobs",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "round_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("rounds.id", ondelete="CASCADE"),
            nullable=False,
            index=True,
        ),
        sa.Column(
            "status",
            sa.Enum("pending", "running", "success", "failed", name="job_status"),
            nullable=False,
        ),
        sa.Column(
            "started_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("error", sa.Text(), nullable=True),
    )

    # Key-value store for listener state persistence
    op.create_table(
        "listener_state",
        sa.Column("key", sa.String(128), primary_key=True),
        sa.Column("value", sa.Text(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("listener_state")
    op.drop_table("aggregator_jobs")
    op.drop_table("submissions")
    op.drop_table("rounds")

    bind = op.get_bind()
    sa.Enum(name="job_status").drop(bind, checkfirst=True)
    sa.Enum(name="round_status").drop(bind, checkfirst=True)
