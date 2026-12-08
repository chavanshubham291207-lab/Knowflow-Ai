import asyncio
from google import genai
from google.genai import errors as genai_errors
from google.genai import types

from app.core.config import settings


class LLMConfigurationError(Exception):
    """Raised when the LLM provider is not configured (e.g., missing API key)."""


class LLMProviderError(Exception):
    """Raised when the upstream LLM provider fails, times out, or hits rate limits."""


class GeminiProvider:
    """Configurable Gemini API provider using the official google-genai SDK."""

    async def generate_reply(
        self,
        prompt: str,
        history: list[dict[str, str]] | None = None,
    ) -> str:
        api_key = settings.gemini_api_key.strip()
        if not api_key:
            raise LLMConfigurationError(
                "GEMINI_API_KEY is not configured. Set GEMINI_API_KEY in backend/.env."
            )

        contents: list[types.Content] = []
        if history:
            for item in history:
                role = "model" if item.get("role") == "assistant" else "user"
                text = item.get("content", "").strip()
                if text:
                    contents.append(
                        types.Content(role=role, parts=[types.Part.from_text(text=text)])
                    )

        contents.append(types.Content(role="user", parts=[types.Part.from_text(text=prompt)]))

        client = genai.Client(api_key=api_key)

        try:
            response = await asyncio.wait_for(
                client.aio.models.generate_content(
                    model=settings.gemini_model,
                    contents=contents,
                ),
                timeout=settings.gemini_timeout_seconds,
            )
        except asyncio.TimeoutError as exc:
            raise LLMProviderError("Gemini API request timed out. Please try again.") from exc
        except genai_errors.APIError as exc:
            status_code = getattr(exc, "code", None)
            if status_code in (401, 403):
                raise LLMConfigurationError(
                    "Invalid Gemini API key or insufficient permissions."
                ) from exc
            if status_code == 429:
                raise LLMProviderError(
                    "Gemini API rate limit or quota exceeded. Please wait and retry."
                ) from exc
            raise LLMProviderError(f"Gemini API error: {exc}") from exc
        except Exception as exc:
            raise LLMProviderError(f"Failed to reach Gemini API: {exc}") from exc

        text = (response.text or "").strip()
        if not text:
            raise LLMProviderError("Gemini API returned an empty response.")

        return text


gemini_provider = GeminiProvider()
