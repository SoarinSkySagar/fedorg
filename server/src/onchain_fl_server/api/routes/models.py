"""Models API router — P3.6 full implementation."""

import hashlib
from typing import Annotated

import structlog
from fastapi import APIRouter, Depends, HTTPException, status

from onchain_fl_server.api.auth import require_aggregator
from onchain_fl_server.chain.config import get_settings
from onchain_fl_server.models.schemas import (
    ModelCreate,
    ModelRegisterResponse,
    ModelResponse,
)

logger: structlog.BoundLogger = structlog.get_logger(__name__)

router = APIRouter(prefix="/models", tags=["models"])


@router.post(
    "",
    response_model=ModelRegisterResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new model on-chain (aggregator only)",
)
async def register_model(
    body: ModelCreate,
    _auth: Annotated[dict[str, object], Depends(require_aggregator)],
) -> ModelRegisterResponse:
    """Register a new FL model on-chain and return its model_id."""
    import aiohttp

    from onchain_fl_server.chain.aggregator_wallet import get_wallet
    from onchain_fl_server.chain.contracts import get_model_registry

    settings = get_settings()
    gateway_url = f"{settings.ipfs_gateway_url}/{body.architecture_uri}"

    async with aiohttp.ClientSession() as http, http.get(gateway_url) as resp:
        if resp.status != 200:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Could not fetch architecture from IPFS: {resp.status}",
            )
        arch_bytes = await resp.read()

    architecture_hash = hashlib.sha256(arch_bytes).hexdigest()
    logger.info("architecture_hash_computed", hash=architecture_hash)

    registry = get_model_registry()
    wallet = get_wallet()
    fn = registry.functions.registerModel(body.architecture_uri, body.metric_kind)
    tx_hash = await wallet.send_tx(fn)

    # Read back the newly assigned model_id
    model_id: int = registry.functions.nextModelId().call() - 1
    return ModelRegisterResponse(model_id=model_id, tx_hash=tx_hash)


@router.get(
    "/{model_id}",
    response_model=ModelResponse,
    summary="Get model details (on-chain + off-chain)",
)
async def get_model(model_id: int) -> ModelResponse:
    """Read model metadata from on-chain state."""
    from onchain_fl_server.chain.contracts import get_model_registry

    registry = get_model_registry()
    try:
        result = registry.functions.models(model_id).call()
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=f"Model not found: {exc}"
        ) from exc

    owner, arch_hash, metric_kind, current_round, active = result
    settings = get_settings()
    return ModelResponse(
        model_id=model_id,
        name=f"Model #{model_id}",
        architecture_uri=body_architecture_uri_from_hash(str(arch_hash)),
        metric_kind=str(metric_kind),
        owner=str(owner),
        aggregator=settings.aggregator_api_secret[:6] + "...",
        current_round=int(current_round),
        latest_cid=None,
        active=bool(active),
    )


def body_architecture_uri_from_hash(arch_hash: str) -> str:
    """Placeholder: in production this would reverse-lookup from a registry."""
    return arch_hash
