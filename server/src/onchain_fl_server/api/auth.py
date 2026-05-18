"""JWT authentication for aggregator-only endpoints."""

from fastapi import Header, HTTPException, status
from jose import JWTError, jwt

from onchain_fl_server.chain.config import get_settings


def require_aggregator(authorization: str = Header()) -> dict[str, object]:
    """FastAPI dependency that verifies a Bearer JWT token.

    Returns the decoded token payload on success; raises 401/403 otherwise.
    """
    if not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"error": "unauthorized", "detail": "Missing Bearer token"},
        )
    token = authorization.removeprefix("Bearer ")
    settings = get_settings()
    try:
        payload: dict[str, object] = jwt.decode(
            token, settings.aggregator_api_secret, algorithms=["HS256"]
        )
    except JWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={"error": "invalid_token", "detail": str(exc)},
        ) from exc
    return payload
