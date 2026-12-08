from urllib.parse import urlparse

import pg8000

from app.core.config import settings


def get_pg_connection() -> pg8000.Connection:
    """Create a new PostgreSQL connection using configured settings."""
    parsed = urlparse(settings.database_url)
    return pg8000.connect(
        user=parsed.username or "knowflow",
        password=parsed.password or "",
        host=parsed.hostname or "localhost",
        port=parsed.port or 5432,
        database=(parsed.path or "/knowflow_db").lstrip("/"),
        timeout=5,
    )


def init_db() -> None:
    """Create required application tables if they do not exist."""
    conn = get_pg_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS documents (
                id VARCHAR(64) PRIMARY KEY,
                workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
                filename VARCHAR(255) NOT NULL,
                content_type VARCHAR(128) NOT NULL,
                size_bytes INTEGER NOT NULL,
                storage_path TEXT NOT NULL,
                extracted_text TEXT NOT NULL DEFAULT '',
                status VARCHAR(32) NOT NULL,
                error_message TEXT,
                page_count INTEGER NOT NULL DEFAULT 0,
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
            """
        )
        cursor.execute(
            "ALTER TABLE documents ADD COLUMN IF NOT EXISTS error_message TEXT"
        )
        cursor.execute(
            "ALTER TABLE documents ADD COLUMN IF NOT EXISTS page_count INTEGER NOT NULL DEFAULT 0"
        )
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS document_chunks (
                id VARCHAR(64) PRIMARY KEY,
                document_id VARCHAR(64) NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
                workspace_id VARCHAR(64) NOT NULL DEFAULT 'default',
                page_number INTEGER NOT NULL DEFAULT 1,
                chunk_index INTEGER NOT NULL,
                content TEXT NOT NULL,
                metadata_json TEXT NOT NULL DEFAULT '{}',
                created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
            """
        )
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS workspace_settings (
                workspace_id VARCHAR(64) PRIMARY KEY,
                display_name VARCHAR(120) NOT NULL DEFAULT 'Workspace Member',
                email VARCHAR(255) NOT NULL DEFAULT '',
                workspace_name VARCHAR(120) NOT NULL DEFAULT 'Default Workspace',
                workspace_description TEXT NOT NULL DEFAULT '',
                workspace_role VARCHAR(32) NOT NULL DEFAULT 'owner',
                ai_model VARCHAR(64) NOT NULL DEFAULT 'gemini-3.5-flash-lite',
                temperature DOUBLE PRECISION NOT NULL DEFAULT 0.7,
                response_style VARCHAR(32) NOT NULL DEFAULT 'balanced',
                theme VARCHAR(16) NOT NULL DEFAULT 'dark',
                updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
            )
            """
        )
        conn.commit()
        cursor.close()
    finally:
        conn.close()


def check_database_connection() -> bool:
    """Verify PostgreSQL connectivity with a lightweight query."""
    try:
        conn = get_pg_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("SELECT 1")
            cursor.close()
        finally:
            conn.close()
        return True
    except Exception:
        return False
