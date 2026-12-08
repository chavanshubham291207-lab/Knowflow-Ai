from unittest.mock import patch

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_endpoint_connected() -> None:
    with patch("app.api.v1.health.check_database_connection", return_value=True):
        response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["database"] == "connected"
    assert data["app_name"] == "KnowFlow AI"


def test_api_v1_health_endpoint_degraded() -> None:
    with patch("app.api.v1.health.check_database_connection", return_value=False):
        response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "degraded"
    assert data["database"] == "disconnected"
