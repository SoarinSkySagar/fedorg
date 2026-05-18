"""Rounds API router — P3.1 stub + P3.6 full implementation."""

import uuid
from datetime import UTC, datetime
from typing import Annotated

import structlog
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from onchain_fl_server.api.auth import require_aggregator
from onchain_fl_server.db.session import get_session
from onchain_fl_server.models.db import Round, RoundStatus
from onchain_fl_server.models.schemas import (
    GlobalModelResponse,
    RoundCreate,
    RoundStartResponse,
    RoundStatusResponse,
)

logger: structlog.BoundLogger = structlog.get_logger(__name__)

router = APIRouter(prefix="/rounds", tags=["rounds"])


@router.post(
    "/{model_id}/start",
    response_model=RoundStartResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Start a new round for a model (aggregator only)",
)
async def start_round(
    model_id: int,
    body: RoundCreate,
    session: Annotated[AsyncSession, Depends(get_session)],
    _auth: Annotated[dict[str, object], Depends(require_aggregator)],
) -> RoundStartResponse:
    # Get latest round number for this model
    result = await session.execute(
        select(Round).where(Round.model_id == model_id).order_by(Round.round_number.desc()).limit(1)
    )
    last_round = result.scalar_one_or_none()
    next_round_number = (last_round.round_number + 1) if last_round else 1

    now = datetime.now(tz=UTC)
    new_round = Round(
        model_id=model_id,
        round_number=next_round_number,
        status=RoundStatus.PENDING,
        started_at=now,
    )
    session.add(new_round)
    await session.commit()
    await session.refresh(new_round)

    logger.info("round_started", model_id=model_id, round_id=str(new_round.id))
    return RoundStartResponse(round_id=new_round.id, started_at=new_round.started_at)


@router.get(
    "/{round_id}/status",
    response_model=RoundStatusResponse,
    summary="Get the current status of a round",
)
async def get_round_status(
    round_id: uuid.UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
) -> RoundStatusResponse:
    result = await session.execute(select(Round).where(Round.id == round_id))
    round_obj = result.scalar_one_or_none()
    if round_obj is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Round not found")
    return RoundStatusResponse(
        id=round_obj.id,
        model_id=round_obj.model_id,
        round_number=round_obj.round_number,
        status=round_obj.status,
        submission_count=round_obj.submission_count,
        started_at=round_obj.started_at,
        completed_at=round_obj.completed_at,
        cid=round_obj.cid,
        submissions_received=round_obj.submission_count,
        submissions_expected=None,
    )


@router.get(
    "/{round_id}/global_model",
    response_model=GlobalModelResponse,
    summary="Get the global model CID for a completed round",
)
async def get_global_model(
    round_id: uuid.UUID,
    session: Annotated[AsyncSession, Depends(get_session)],
) -> GlobalModelResponse:
    result = await session.execute(select(Round).where(Round.id == round_id))
    round_obj = result.scalar_one_or_none()
    if round_obj is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Round not found")
    if round_obj.cid is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Round not yet complete")
    from onchain_fl_server.chain.config import get_settings

    settings = get_settings()
    gateway_url = f"{settings.ipfs_gateway_url}/{round_obj.cid}"
    return GlobalModelResponse(cid=round_obj.cid, gateway_url=gateway_url)
