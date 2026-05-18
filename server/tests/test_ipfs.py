"""Tests for the IPFS/Pinata client."""

import os

import pytest

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

FAKE_CID = "QmTestCID123456789"
UPLOAD_URL = "https://api.pinata.cloud/pinning/pinFileToIPFS"
GATEWAY_URL = f"https://gateway.pinata.cloud/ipfs/{FAKE_CID}"


def _make_manager():
    from onchain_fl_server.ipfs.pinata import IPFSManager

    return IPFSManager()


# ---------------------------------------------------------------------------
# Upload tests (using aiohttp mocking via pytest-httpx is for httpx;
# for aiohttp we use aioresponses)
# ---------------------------------------------------------------------------


@pytest.fixture
def aioresponses_fixture():
    from aioresponses import aioresponses

    with aioresponses() as m:
        yield m


@pytest.mark.asyncio
async def test_upload_happy_path(aioresponses_fixture) -> None:
    aioresponses_fixture.post(UPLOAD_URL, payload={"IpfsHash": FAKE_CID}, status=200)
    mgr = _make_manager()
    cid = await mgr.upload(b"hello world", name="test.bin")
    assert cid == FAKE_CID


@pytest.mark.asyncio
async def test_upload_retries_on_429(aioresponses_fixture) -> None:
    """Should retry 3 times on 429, succeeding on the 3rd attempt."""
    aioresponses_fixture.post(UPLOAD_URL, status=429, body="rate limited")
    aioresponses_fixture.post(UPLOAD_URL, status=429, body="rate limited")
    aioresponses_fixture.post(UPLOAD_URL, payload={"IpfsHash": FAKE_CID}, status=200)

    mgr = _make_manager()

    async def fast_sleep(_: float) -> None:
        pass

    import unittest.mock as mock

    with mock.patch("asyncio.sleep", side_effect=fast_sleep):
        cid = await mgr.upload(b"data", name="test.bin")
    assert cid == FAKE_CID


@pytest.mark.asyncio
async def test_upload_raises_after_3_500_failures(aioresponses_fixture) -> None:
    """Should raise IPFSUploadError after exhausting retries on 5xx."""
    from onchain_fl_server.ipfs.exceptions import IPFSUploadError

    aioresponses_fixture.post(UPLOAD_URL, status=500, body="server error")
    aioresponses_fixture.post(UPLOAD_URL, status=500, body="server error")
    aioresponses_fixture.post(UPLOAD_URL, status=500, body="server error")

    mgr = _make_manager()
    import unittest.mock as mock

    async def fast_sleep(_: float) -> None:
        pass

    with mock.patch("asyncio.sleep", side_effect=fast_sleep), pytest.raises(IPFSUploadError):
        await mgr.upload(b"data", name="test.bin")


@pytest.mark.asyncio
async def test_upload_raises_immediately_on_401(aioresponses_fixture) -> None:
    """4xx other than 429 should raise immediately without retry."""
    from onchain_fl_server.ipfs.exceptions import IPFSUploadError

    aioresponses_fixture.post(UPLOAD_URL, status=401, body="unauthorized")
    # Only one response registered — if it retried it would get a connection error

    mgr = _make_manager()
    with pytest.raises(IPFSUploadError) as exc_info:
        await mgr.upload(b"data", name="test.bin")
    assert exc_info.value.status_code == 401


@pytest.mark.asyncio
async def test_retrieve_happy_path(aioresponses_fixture) -> None:
    expected = b"model bytes here"
    aioresponses_fixture.get(GATEWAY_URL, body=expected, status=200)
    mgr = _make_manager()
    data = await mgr.retrieve(FAKE_CID)
    assert data == expected


@pytest.mark.integration
@pytest.mark.skipif(
    not os.environ.get("PINATA_INTEGRATION"),
    reason="Set PINATA_INTEGRATION=1 to run real Pinata integration tests",
)
@pytest.mark.asyncio
async def test_upload_integration_real_pinata() -> None:
    mgr = _make_manager()
    cid = await mgr.upload(b"integration test payload", name="integration-test.bin")
    assert cid.startswith("Qm") or cid.startswith("bafy")
