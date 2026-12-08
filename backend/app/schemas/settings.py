from typing import Literal

from pydantic import BaseModel, Field


class ProfileSettingsUpdate(BaseModel):
    display_name: str = Field(..., min_length=1, max_length=120)
    email: str = Field(default="", max_length=255)


class WorkspaceSettingsUpdate(BaseModel):
    workspace_name: str = Field(..., min_length=1, max_length=120)
    workspace_description: str = Field(default="", max_length=500)


class AIPreferencesUpdate(BaseModel):
    ai_model: Literal["gemini-3.5-flash-lite"]
    temperature: float = Field(..., ge=0.0, le=1.0)
    response_style: Literal["concise", "balanced", "detailed"]


class AppearanceSettingsUpdate(BaseModel):
    theme: Literal["dark", "light"]


class GeminiIntegrationStatus(BaseModel):
    provider: str = "Google Gemini"
    configured: bool
    model: str
    embedding_model: str
    managed_by: str = "environment"


class SettingsResponse(BaseModel):
    workspace_id: str
    display_name: str
    email: str
    workspace_name: str
    workspace_description: str
    workspace_role: str
    ai_model: str
    temperature: float
    response_style: str
    theme: str
    supported_models: list[str]
    gemini_integration: GeminiIntegrationStatus


class GeminiTestResponse(BaseModel):
    ok: bool
    model: str
    message: str
