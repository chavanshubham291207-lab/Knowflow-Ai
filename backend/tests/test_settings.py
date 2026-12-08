from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_get_and_update_settings() -> None:
    resp = client.get("/api/v1/settings")
    assert resp.status_code == 200
    data = resp.json()
    assert data["workspace_id"] == "default"
    assert "gemini_integration" in data

    prof = client.put(
        "/api/v1/settings/profile",
        json={"display_name": "Shubham Chavan", "email": "shubham@example.com"},
    )
    assert prof.status_code == 200
    assert prof.json()["display_name"] == "Shubham Chavan"

    ws = client.put(
        "/api/v1/settings/workspace",
        json={"workspace_name": "KnowFlow Prod", "workspace_description": "Main workspace"},
    )
    assert ws.status_code == 200
    assert ws.json()["workspace_name"] == "KnowFlow Prod"

    ai = client.put(
        "/api/v1/settings/ai",
        json={"ai_model": "gemini-3.5-flash-lite", "temperature": 0.4, "response_style": "concise"},
    )
    assert ai.status_code == 200
    assert ai.json()["temperature"] == 0.4

    app_resp = client.put("/api/v1/settings/appearance", json={"theme": "dark"})
    assert app_resp.status_code == 200
    assert app_resp.json()["theme"] == "dark"


def test_invalid_ai_model_rejected() -> None:
    resp = client.put(
        "/api/v1/settings/ai",
        json={"ai_model": "unsupported-model", "temperature": 0.5, "response_style": "balanced"},
    )
    assert resp.status_code == 422
