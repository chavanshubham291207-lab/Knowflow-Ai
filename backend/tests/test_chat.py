from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

from app.main import app
from app.services.llm_provider import LLMConfigurationError, LLMProviderError

client = TestClient(app)


def test_chat_missing_api_key_returns_503() -> None:
    with patch(
        "app.api.v1.chat.gemini_provider.generate_reply",
        new=AsyncMock(side_effect=LLMConfigurationError("GEMINI_API_KEY is not configured.")),
    ):
        response = client.post(
            "/api/v1/chat",
            json={"threadId": "t-1", "message": "Hello"},
        )
    assert response.status_code == 503
    assert "GEMINI_API_KEY" in response.json()["detail"]


def test_chat_provider_error_returns_502() -> None:
    with patch(
        "app.api.v1.chat.gemini_provider.generate_reply",
        new=AsyncMock(side_effect=LLMProviderError("Gemini API request timed out.")),
    ):
        response = client.post(
            "/api/v1/chat",
            json={"threadId": "t-1", "message": "Hello"},
        )
    assert response.status_code == 502
    assert "timed out" in response.json()["detail"]


def test_chat_success_and_history() -> None:
    with patch(
        "app.api.v1.chat.gemini_provider.generate_reply",
        new=AsyncMock(return_value="Hello from Gemini!"),
    ):
        response = client.post(
            "/api/v1/chat",
            json={"threadId": "t-success", "message": "Hi there"},
        )
    assert response.status_code == 200
    data = response.json()
    assert data["reply"]["role"] == "assistant"
    assert data["reply"]["content"] == "Hello from Gemini!"

    history_resp = client.get("/api/v1/chat/history")
    assert history_resp.status_code == 200
    threads = history_resp.json()["threads"]
    assert any(t["id"] == "t-success" for t in threads)
