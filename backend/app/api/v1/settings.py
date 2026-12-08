from fastapi import APIRouter

from app.core.config import settings as app_settings
from app.schemas.settings import (
    AIPreferencesUpdate,
    AppearanceSettingsUpdate,
    GeminiTestResponse,
    ProfileSettingsUpdate,
    SettingsResponse,
    WorkspaceSettingsUpdate,
)
from app.services.llm_provider import (
    LLMConfigurationError,
    LLMProviderError,
    gemini_provider,
)
from app.services.settings_service import (
    get_settings,
    update_ai_preferences,
    update_appearance_settings,
    update_profile_settings,
    update_workspace_settings,
)

router = APIRouter(prefix="/settings", tags=["settings"])


@router.get("", response_model=SettingsResponse)
def read_settings() -> SettingsResponse:
    """Return workspace, profile, AI, appearance, and integration settings."""
    return get_settings("default")


@router.put("/profile", response_model=SettingsResponse)
def save_profile(payload: ProfileSettingsUpdate) -> SettingsResponse:
    return update_profile_settings(payload, "default")


@router.put("/workspace", response_model=SettingsResponse)
def save_workspace(payload: WorkspaceSettingsUpdate) -> SettingsResponse:
    return update_workspace_settings(payload, "default")


@router.put("/ai", response_model=SettingsResponse)
def save_ai_preferences(payload: AIPreferencesUpdate) -> SettingsResponse:
    return update_ai_preferences(payload, "default")


@router.put("/appearance", response_model=SettingsResponse)
def save_appearance(payload: AppearanceSettingsUpdate) -> SettingsResponse:
    return update_appearance_settings(payload, "default")


@router.post("/integrations/gemini/test", response_model=GeminiTestResponse)
async def test_gemini_connection() -> GeminiTestResponse:
    """Safely test the configured Gemini API connection without exposing secrets."""
    try:
        await gemini_provider.generate_reply("Reply with OK.")
        return GeminiTestResponse(
            ok=True,
            model=app_settings.gemini_model,
            message="Connected to Google Gemini API successfully.",
        )
    except (LLMConfigurationError, LLMProviderError) as exc:
        return GeminiTestResponse(
            ok=False,
            model=app_settings.gemini_model,
            message=str(exc),
        )
