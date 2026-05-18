"""Async Pinata IPFS client with exponential-backoff retry."""

import asyncio
import io
from typing import Any

import aiohttp
import structlog
from pydantic_settings import BaseSettings, SettingsConfigDict

from onchain_fl_server.ipfs.exceptions import IPFSRetrieveError, IPFSUploadError

logger: structlog.BoundLogger = structlog.get_logger(__name__)

_PINATA_UPLOAD_URL = "https://api.pinata.cloud/pinning/pinFileToIPFS"
_PINATA_GATEWAY = "https://gateway.pinata.cloud/ipfs"
_MAX_ATTEMPTS = 3
_RETRIABLE_STATUSES = {429, 500, 502, 503, 504}


class _PinataSettings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    pinata_api_key: str = ""
    pinata_secret_key: str = ""


class IPFSManager:
    """Async IPFS upload/retrieve manager backed by Pinata."""

    def __init__(self) -> None:
        cfg = _PinataSettings()
        self._api_key = cfg.pinata_api_key
        self._secret_key = cfg.pinata_secret_key

    async def upload(self, data: bytes, name: str | None = None) -> str:
        """Upload *data* to Pinata and return the IPFS CID.

        Retries up to 3 times with exponential backoff on 429 or 5xx.
        Raises IPFSUploadError immediately on 4xx (except 429).
        """
        form = aiohttp.FormData()
        filename = name or "upload.bin"
        form.add_field(
            "file", io.BytesIO(data), filename=filename, content_type="application/octet-stream"
        )

        headers = {
            "pinata_api_key": self._api_key,
            "pinata_secret_api_key": self._secret_key,
        }

        for attempt in range(1, _MAX_ATTEMPTS + 1):
            async with (
                aiohttp.ClientSession() as session,
                session.post(_PINATA_UPLOAD_URL, data=form, headers=headers) as resp,
            ):
                if resp.status == 200:
                    body: dict[str, Any] = await resp.json()
                    cid: str = body["IpfsHash"]
                    logger.info("ipfs_upload_ok", cid=cid, size=len(data))
                    return cid

                body_text = await resp.text()

                if resp.status in _RETRIABLE_STATUSES and attempt < _MAX_ATTEMPTS:
                    wait = 2 ** (attempt - 1)
                    logger.warning(
                        "ipfs_upload_retry",
                        attempt=attempt,
                        status=resp.status,
                        wait=wait,
                    )
                    await asyncio.sleep(wait)
                    # Re-create form for next attempt (consumed by this iteration)
                    form = aiohttp.FormData()
                    form.add_field(
                        "file",
                        io.BytesIO(data),
                        filename=filename,
                        content_type="application/octet-stream",
                    )
                    continue

                raise IPFSUploadError(
                    f"Pinata upload failed [{resp.status}]: {body_text}",
                    status_code=resp.status,
                )

        raise IPFSUploadError("Pinata upload failed after maximum retries")

    async def retrieve(self, cid: str) -> bytes:
        """Download and return the bytes for *cid* from the Pinata gateway.

        Retries up to 3 times with exponential backoff on 429 or 5xx.
        """
        url = f"{_PINATA_GATEWAY}/{cid}"

        for attempt in range(1, _MAX_ATTEMPTS + 1):
            async with aiohttp.ClientSession() as session, session.get(url) as resp:
                if resp.status == 200:
                    content = await resp.read()
                    logger.info("ipfs_retrieve_ok", cid=cid, size=len(content))
                    return content

                body_text = await resp.text()

                if resp.status in _RETRIABLE_STATUSES and attempt < _MAX_ATTEMPTS:
                    wait = 2 ** (attempt - 1)
                    logger.warning(
                        "ipfs_retrieve_retry",
                        attempt=attempt,
                        status=resp.status,
                        wait=wait,
                    )
                    await asyncio.sleep(wait)
                    continue

                raise IPFSRetrieveError(
                    f"Pinata retrieve failed [{resp.status}]: {body_text}",
                    status_code=resp.status,
                )

        raise IPFSRetrieveError("Pinata retrieve failed after maximum retries")
