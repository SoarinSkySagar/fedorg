"""Submissions API router — placeholder."""

from fastapi import APIRouter

router = APIRouter(prefix="/submissions", tags=["submissions"])


@router.get("/", summary="List submissions (not yet implemented)")
async def list_submissions() -> dict[str, str]:
    return {"status": "not_implemented"}
