from fastapi import APIRouter
from pydantic import BaseModel

from app.core.config import settings
from app.core.database import check_database_connection, get_pg_connection, init_db

router = APIRouter(prefix="/overview", tags=["overview"])


class DocumentStats(BaseModel):
    status: str
    total_documents: int
    ready_documents: int
    processing_documents: int
    failed_documents: int
    total_chunks: int
    error: str | None = None


class ServiceStatus(BaseModel):
    status: str
    detail: str


class OverviewResponse(BaseModel):
    app_name: str
    environment: str
    backend_status: str
    database_status: str
    documents: DocumentStats
    gemini_chat: ServiceStatus
    vector_rag: ServiceStatus


@router.get("", response_model=OverviewResponse)
def get_overview() -> OverviewResponse:
    """Return real-time status for backend, PostgreSQL, documents, Gemini chat, and vector RAG."""
    db_ok = check_database_connection()
    doc_stats = DocumentStats(
        status="Disconnected" if not db_ok else "No Documents",
        total_documents=0,
        ready_documents=0,
        processing_documents=0,
        failed_documents=0,
        total_chunks=0,
        error="PostgreSQL is disconnected." if not db_ok else None,
    )

    if db_ok:
        try:
            init_db()
            conn = get_pg_connection()
            try:
                cursor = conn.cursor()
                cursor.execute(
                    """
                    SELECT
                        COUNT(*) AS total,
                        COUNT(*) FILTER (WHERE status = 'READY') AS ready,
                        COUNT(*) FILTER (WHERE status IN ('UPLOADED', 'EXTRACTING', 'CHUNKING')) AS processing,
                        COUNT(*) FILTER (WHERE status = 'FAILED') AS failed
                    FROM documents
                    WHERE workspace_id = 'default'
                    """
                )
                row = cursor.fetchone()
                cursor.execute(
                    "SELECT COUNT(*) FROM document_chunks WHERE workspace_id = 'default'"
                )
                chunk_row = cursor.fetchone()
                cursor.close()

                total = int(row[0] or 0) if row else 0
                ready = int(row[1] or 0) if row else 0
                processing = int(row[2] or 0) if row else 0
                failed = int(row[3] or 0) if row else 0
                chunks = int(chunk_row[0] or 0) if chunk_row else 0

                if processing > 0:
                    doc_status = "Processing"
                elif ready > 0:
                    doc_status = "Ready"
                elif failed > 0:
                    doc_status = "Failed"
                else:
                    doc_status = "No Documents"

                doc_stats = DocumentStats(
                    status=doc_status,
                    total_documents=total,
                    ready_documents=ready,
                    processing_documents=processing,
                    failed_documents=failed,
                    total_chunks=chunks,
                )
            finally:
                conn.close()
        except Exception as exc:
            doc_stats.status = "Failed"
            doc_stats.error = str(exc)

    gemini_configured = bool(settings.gemini_api_key.strip())
    gemini_chat = ServiceStatus(
        status="Connected" if gemini_configured else "Not Configured",
        detail=(
            f"Model: {settings.gemini_model}"
            if gemini_configured
            else "GEMINI_API_KEY is missing in backend/.env"
        ),
    )

    vector_rag = ServiceStatus(
        status="Not Configured",
        detail="ChromaDB vector retrieval is pending the RAG milestone.",
    )

    return OverviewResponse(
        app_name=settings.app_name,
        environment=settings.app_env,
        backend_status="Connected",
        database_status="Connected" if db_ok else "Disconnected",
        documents=doc_stats,
        gemini_chat=gemini_chat,
        vector_rag=vector_rag,
    )
