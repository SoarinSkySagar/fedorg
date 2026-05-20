"""Tests for the REST API endpoints."""

from fastapi.testclient import TestClient
from jose import jwt


def _make_token(secret: str = "test-secret") -> str:
    return jwt.encode({"sub": "aggregator"}, secret, algorithm="HS256")


# ---------------------------------------------------------------------------
# Model endpoints
# ---------------------------------------------------------------------------


def test_get_model_requires_no_auth(client: TestClient) -> None:
    """GET /api/v1/models/{id} should work without auth (expected 404, 422, or 500 without chain)."""
    response = client.get("/api/v1/models/1")
    # Without a running chain we expect 404, 422, or 500 but not 401
    assert response.status_code in (404, 422, 500)


def test_register_model_requires_auth(client: TestClient) -> None:
    """POST /api/v1/models without auth should return 422 or 401."""
    response = client.post(
        "/api/v1/models",
        json={"name": "test", "architecture_uri": "Qm123", "metric_kind": "accuracy"},
    )
    assert response.status_code in (401, 422)


def test_register_model_invalid_auth_returns_401(client: TestClient) -> None:
    response = client.post(
        "/api/v1/models",
        json={"name": "test", "architecture_uri": "Qm123", "metric_kind": "accuracy"},
        headers={"Authorization": "Bearer invalid_token"},
    )
    assert response.status_code == 401


def test_register_model_valid_auth_but_no_chain_returns_error(client: TestClient) -> None:
    token = _make_token()
    response = client.post(
        "/api/v1/models",
        json={"name": "test", "architecture_uri": "Qm123", "metric_kind": "accuracy"},
        headers={"Authorization": f"Bearer {token}"},
    )
    # Without a real chain/IPFS we expect 422 or 500
    assert response.status_code in (422, 500)


# ---------------------------------------------------------------------------
# Round endpoints
# ---------------------------------------------------------------------------


def test_start_round_requires_auth(client: TestClient) -> None:
    response = client.post(
        "/api/v1/rounds/1/start",
        json={
            "model_id": 1,
            "min_clients": 2,
            "max_clients": 4,
            "local_epochs": 3,
            "target_accuracy": 0.9,
        },
    )
    assert response.status_code in (401, 422)


def test_start_round_invalid_auth_returns_401(client: TestClient) -> None:
    response = client.post(
        "/api/v1/rounds/1/start",
        json={
            "model_id": 1,
            "min_clients": 2,
            "max_clients": 4,
            "local_epochs": 3,
            "target_accuracy": 0.9,
        },
        headers={"Authorization": "Bearer bad"},
    )
    assert response.status_code == 401


def test_get_round_status_not_found(client: TestClient) -> None:
    response = client.get("/api/v1/rounds/00000000-0000-0000-0000-000000000000/status")
    # Without DB this will return 500; with DB it returns 404
    assert response.status_code in (404, 500)


def test_get_global_model_not_found(client: TestClient) -> None:
    response = client.get("/api/v1/rounds/00000000-0000-0000-0000-000000000000/global_model")
    assert response.status_code in (404, 500)


# ---------------------------------------------------------------------------
# Submissions
# ---------------------------------------------------------------------------


def test_submissions_placeholder(client: TestClient) -> None:
    response = client.get("/api/v1/submissions/")
    assert response.status_code == 200
    assert response.json()["status"] == "not_implemented"


# ---------------------------------------------------------------------------
# OpenAPI
# ---------------------------------------------------------------------------


def test_openapi_schema_available(client: TestClient) -> None:
    response = client.get("/openapi.json")
    assert response.status_code == 200
    schema = response.json()
    assert schema["info"]["title"] == "Onchain FL Aggregator"


def test_docs_page_available(client: TestClient) -> None:
    response = client.get("/docs")
    assert response.status_code == 200
