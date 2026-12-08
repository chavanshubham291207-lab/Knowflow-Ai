from fastapi import APIRouter, BackgroundTasks, File, Query, UploadFile, status

from app.schemas.document import (
    DocumentDetailResponse,
    DocumentListResponse,
    DocumentUploadResponse,
)
from app.services.document_service import (
    delete_document,
    get_document_detail,
    list_documents,
    process_document_pipeline,
    store_uploaded_document,
)

router = APIRouter(prefix="/documents", tags=["documents"])


@router.post("/upload", response_model=DocumentUploadResponse)
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
) -> DocumentUploadResponse:
    """Upload a PDF or DOCX file and queue background extraction + semantic chunking."""
    uploaded = await store_uploaded_document(file=file, workspace_id="default")
    background_tasks.add_task(process_document_pipeline, uploaded.id, "default")
    return uploaded


@router.get("", response_model=DocumentListResponse)
def get_documents(
    search: str | None = Query(default=None),
    file_type: str | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
) -> DocumentListResponse:
    """List documents for the current workspace."""
    docs = list_documents(
        workspace_id="default",
        search=search,
        file_type=file_type,
        status_filter=status_filter,
    )
    return DocumentListResponse(documents=docs)


@router.get("/{document_id}", response_model=DocumentDetailResponse)
def get_document(document_id: str) -> DocumentDetailResponse:
    """Get document metadata, extracted text, and semantic chunks."""
    return get_document_detail(doc_id=document_id, workspace_id="default")


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_document(document_id: str) -> None:
    """Delete a document and its stored file."""
    delete_document(doc_id=document_id, workspace_id="default")


@router.post("/{document_id}/reprocess", response_model=DocumentDetailResponse)
def reprocess_document(
    document_id: str,
    background_tasks: BackgroundTasks,
) -> DocumentDetailResponse:
    """Re-run extraction and semantic chunking for an existing document."""
    from app.core.database import get_pg_connection

    detail = get_document_detail(doc_id=document_id, workspace_id="default")
    conn = get_pg_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "UPDATE documents SET status = 'UPLOADED', error_message = NULL WHERE id = %s AND workspace_id = %s",
            (document_id, "default"),
        )
        conn.commit()
        cursor.close()
    finally:
        conn.close()

    background_tasks.add_task(process_document_pipeline, document_id, "default")
    return detail
