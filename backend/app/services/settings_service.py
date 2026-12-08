from fastapi import HTTPException, status

from app.core.config import settings as app_settings
from app.core.database import get_pg_connection, init_db
from app.schemas.settings import (
    AIPreferencesUpdate,
    AppearanceSettingsUpdate,
    GeminiIntegrationStatus,
    ProfileSettingsUpdate,
    SettingsResponse,
    WorkspaceSettingsUpdate,
)

SUPPORTED_MODELS = ["gemini-3.5-flash-lite"]


def _ensure_settings_row(workspace_id: str = "default") -> None:
    init_db()
    conn = get_pg_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO workspace_settings (workspace_id, ai_model)
            VALUES (%s, %s)
            ON CONFLICT (workspace_id) DO NOTHING
            """,
            (workspace_id, app_settings.gemini_model),
        )
        conn.commit()
        cursor.close()
    finally:
        conn.close()


def get_settings(workspace_id: str = "default") -> SettingsResponse:
    _ensure_settings_row(workspace_id)
    conn = get_pg_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT workspace_id, display_name, email, workspace_name,
                   workspace_description, workspace_role, ai_model,
                   temperature, response_style, theme
            FROM workspace_settings
            WHERE workspace_id = %s
            """,
            (workspace_id,),
        )
        row = cursor.fetchone()
        cursor.close()
    finally:
        conn.close()

    if not row:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Workspace settings not found.",
        )

    return SettingsResponse(
        workspace_id=str(row[0]),
        display_name=str(row[1]),
        email=str(row[2]),
        workspace_name=str(row[3]),
        workspace_description=str(row[4]),
        workspace_role=str(row[5]),
        ai_model=str(row[6]),
        temperature=float(row[7]),
        response_style=str(row[8]),
        theme=str(row[9]),
        supported_models=SUPPORTED_MODELS,
        gemini_integration=GeminiIntegrationStatus(
            configured=bool(app_settings.gemini_api_key.strip()),
            model=app_settings.gemini_model,
            embedding_model=app_settings.gemini_embedding_model,
        ),
    )


def update_profile_settings(
    payload: ProfileSettingsUpdate,
    workspace_id: str = "default",
) -> SettingsResponse:
    _ensure_settings_row(workspace_id)
    conn = get_pg_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            UPDATE workspace_settings
            SET display_name = %s, email = %s, updated_at = NOW()
            WHERE workspace_id = %s
            """,
            (payload.display_name.strip(), payload.email.strip(), workspace_id),
        )
        conn.commit()
        cursor.close()
    finally:
        conn.close()
    return get_settings(workspace_id)


def update_workspace_settings(
    payload: WorkspaceSettingsUpdate,
    workspace_id: str = "default",
) -> SettingsResponse:
    current = get_settings(workspace_id)
    if current.workspace_role not in {"owner", "admin"}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only workspace owners or admins can modify workspace settings.",
        )

    conn = get_pg_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            UPDATE workspace_settings
            SET workspace_name = %s, workspace_description = %s, updated_at = NOW()
            WHERE workspace_id = %s
            """,
            (
                payload.workspace_name.strip(),
                payload.workspace_description.strip(),
                workspace_id,
            ),
        )
        conn.commit()
        cursor.close()
    finally:
        conn.close()
    return get_settings(workspace_id)


def update_ai_preferences(
    payload: AIPreferencesUpdate,
    workspace_id: str = "default",
) -> SettingsResponse:
    _ensure_settings_row(workspace_id)
    conn = get_pg_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            UPDATE workspace_settings
            SET ai_model = %s, temperature = %s, response_style = %s, updated_at = NOW()
            WHERE workspace_id = %s
            """,
            (payload.ai_model, payload.temperature, payload.response_style, workspace_id),
        )
        conn.commit()
        cursor.close()
    finally:
        conn.close()
    return get_settings(workspace_id)


def update_appearance_settings(
    payload: AppearanceSettingsUpdate,
    workspace_id: str = "default",
) -> SettingsResponse:
    _ensure_settings_row(workspace_id)
    conn = get_pg_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            UPDATE workspace_settings
            SET theme = %s, updated_at = NOW()
            WHERE workspace_id = %s
            """,
            (payload.theme, workspace_id),
        )
        conn.commit()
        cursor.close()
    finally:
        conn.close()
    return get_settings(workspace_id)
