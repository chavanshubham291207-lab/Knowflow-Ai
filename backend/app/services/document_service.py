import logging
from io import BytesIO
from pathlib import Path
from uuid import uuid4

from docx import Document as DocxDocument
from fastapi import HTTPException, UploadFile, status
from pypdf import PdfReader

from app.core.database import get_pg_connection, init_db
from app.schemas.document import (
    DocumentChunkSchema,
    DocumentDetailResponse,
    DocumentSummary,
    DocumentUploadResponse,
)
from app.services.chunking_service import create_semantic_chunks

logger = logging.getLogger(__name__)

MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB
ALLOWED_EXTENSIONS = {".pdf", ".docx"}
ALLOWED_MIME_TYPES = {
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/octet-stream",
}
UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads"


def _extract_pdf_pages(content: bytes) -> list[tuple[int, str]]:
    try:
        reader = PdfReader(BytesIO(content))
    except Exception as exc:
        raise ValueError(f"Corrupted or invalid PDF file: {exc}") from exc

    pages: list[tuple[int, str]] = []
    for idx, page in enumerate(reader.pages, start=1):
        text = (page.extract_text() or "").strip()
        if text:
            pages.append((idx, text))

    if not pages:
        raise ValueError(
            "No extractable text found in PDF. Scanned or image-only PDFs require OCR."
        )
    return pages


def _extract_docx_pages(content: bytes) -> list[tuple[int, str]]:
    try:
        doc = DocxDocument(BytesIO(content))
    except Exception as exc:
        raise ValueError(f"Corrupted or invalid DOCX file: {exc}") from exc

    blocks: list[str] = []
    for para in doc.paragraphs:
        if para.text.strip():
            blocks.append(para.text.strip())

    for table in doc.tables:
        for row in table.rows:
            cells = [cell.text.strip() for cell in row.cells if cell.text.strip()]
            if cells:
                blocks.append(" | ".join(cells))

    full_text = "\n".join(blocks).strip()
    if not full_text:
        raise ValueError("No readable text or table content found in DOCX file.")
    return [(1, full_text)]


def _update_document_status(
    doc_id: str,
    status_value: str,
    error_message: str | None = None,
    extracted_text: str | None = None,
    page_count: int | None = None,
) -> None:
    conn = get_pg_connection()
    try:
        cursor = conn.cursor()
        if extracted_text is not None and page_count is not None:
            cursor.execute(
                """
                UPDATE documents
                SET status = %s, error_message = %s, extracted_text = %s, page_count = %s
                WHERE id = %s
                """,
                (status_value, error_message, extracted_text, page_count, doc_id),
            )
        else:
            cursor.execute(
                "UPDATE documents SET status = %s, error_message = %s WHERE id = %s",
                (status_value, error_message, doc_id),
            )
        conn.commit()
        cursor.close()
    finally:
        conn.close()


async def store_uploaded_document(
    file: UploadFile,
    workspace_id: str = "default",
) -> DocumentUploadResponse:
    """Validate and store an uploaded PDF or DOCX file with status UPLOADED."""
    original_name = Path(file.filename or "").name
    if not original_name:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Filename is required.",
        )

    ext = Path(original_name).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file type. Only PDF and DOCX files are allowed.",
        )

    content_type = (file.content_type or "application/octet-stream").lower()
    if content_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported MIME type: {content_type}",
        )

    content = await file.read()
    size_bytes = len(content)
    if size_bytes == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )
    if size_bytes > MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File exceeds the 10 MB size limit.",
        )

    doc_id = f"doc-{uuid4().hex[:12]}"
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    safe_storage_path = UPLOAD_DIR / f"{doc_id}{ext}"
    safe_storage_path.write_bytes(content)

    init_db()
    conn = get_pg_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO documents (
                id, workspace_id, filename, content_type, size_bytes,
                storage_path, extracted_text, status, page_count
            )
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (
                doc_id,
                workspace_id,
                original_name,
                content_type,
                size_bytes,
                str(safe_storage_path),
                "",
                "UPLOADED",
                0,
            ),
        )
        conn.commit()
        cursor.close()
    finally:
        conn.close()

    logger.info("Document uploaded: id=%s filename=%s size=%d", doc_id, original_name, size_bytes)
    return DocumentUploadResponse(
        id=doc_id,
        filename=original_name,
        size_bytes=size_bytes,
        content_type=content_type,
        status="UPLOADED",
        extracted_chars=0,
    )


def process_document_pipeline(doc_id: str, workspace_id: str = "default") -> None:
    """Run EXTRACTING -> CHUNKING -> READY pipeline for a stored document."""
    init_db()
    conn = get_pg_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT filename, storage_path, status FROM documents WHERE id = %s AND workspace_id = %s",
            (doc_id, workspace_id),
        )
        row = cursor.fetchone()
        cursor.close()
    finally:
        conn.close()

    if not row:
        return

    filename, storage_path_str, current_status = str(row[0]), str(row[1]), str(row[2])
    if current_status in {"EXTRACTING", "CHUNKING", "READY"}:
        return

    try:
        _update_document_status(doc_id, "EXTRACTING")
        file_path = Path(storage_path_str)
        content = file_path.read_bytes()
        ext = file_path.suffix.lower()

        pages = _extract_pdf_pages(content) if ext == ".pdf" else _extract_docx_pages(content)
        full_text = "\n\n".join(text for _, text in pages)
        _update_document_status(
            doc_id,
            "CHUNKING",
            extracted_text=full_text,
            page_count=len(pages),
        )

        chunks = create_semantic_chunks(pages=pages, document_id=doc_id, filename=filename)

        conn = get_pg_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("DELETE FROM document_chunks WHERE document_id = %s", (doc_id,))
            for chunk in chunks:
                chunk_id = f"chk-{uuid4().hex[:12]}"
                cursor.execute(
                    """
                    INSERT INTO document_chunks (
                        id, document_id, workspace_id, page_number, chunk_index, content, metadata_json
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, %s)
                    """,
                    (
                        chunk_id,
                        doc_id,
                        workspace_id,
                        chunk.page_number,
                        chunk.chunk_index,
                        chunk.content,
                        chunk.metadata_json,
                    ),
                )
            conn.commit()
            cursor.close()
        finally:
            conn.close()

        _update_document_status(doc_id, "READY")
        logger.info("Document READY: id=%s pages=%d chunks=%d", doc_id, len(pages), len(chunks))
    except Exception as exc:
        safe_err = str(exc)[:300]
        _update_document_status(doc_id, "FAILED", error_message=safe_err)
        logger.warning("Document FAILED: id=%s reason=%s", doc_id, safe_err)


def list_documents(
    workspace_id: str = "default",
    search: str | None = None,
    file_type: str | None = None,
    status_filter: str | None = None,
) -> list[DocumentSummary]:
    """List documents for the workspace with optional search, file_type, and status filters."""
    init_db()
    conn = get_pg_connection()
    try:
        cursor = conn.cursor()
        clauses = ["d.workspace_id = %s"]
        params: list[object] = [workspace_id]

        if search:
            clauses.append("LOWER(d.filename) LIKE %s")
            params.append(f"%{search.strip().lower()}%")
        if file_type and file_type.lower() in {"pdf", "docx"}:
            clauses.append("LOWER(d.filename) LIKE %s")
            params.append(f"%.{file_type.lower()}")
        if status_filter and status_filter.upper() != "ALL":
            clauses.append("d.status = %s")
            params.append(status_filter.upper())

        where_sql = " AND ".join(clauses)
        cursor.execute(
            f"""
            SELECT d.id, d.filename, d.content_type, d.size_bytes, d.status,
                   d.error_message, d.page_count, COUNT(c.id) AS chunk_count,
                   d.created_at
            FROM documents d
            LEFT JOIN document_chunks c ON c.document_id = d.id
            WHERE {where_sql}
            GROUP BY d.id
            ORDER BY d.created_at DESC
            """,
            params,
        )
        rows = cursor.fetchall()
        cursor.close()
        return [
            DocumentSummary(
                id=str(r[0]),
                filename=str(r[1]),
                content_type=str(r[2]),
                size_bytes=int(r[3]),
                status=str(r[4]),
                error_message=str(r[5]) if r[5] is not None else None,
                page_count=int(r[6] or 0),
                chunk_count=int(r[7] or 0),
                created_at=r[8].isoformat() if hasattr(r[8], "isoformat") else str(r[8]),
            )
            for r in rows
        ]
    finally:
        conn.close()


def get_document_detail(
    doc_id: str,
    workspace_id: str = "default",
) -> DocumentDetailResponse:
    """Return full metadata, extracted text, and chunks for a document owned by workspace."""
    init_db()
    conn = get_pg_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT id, filename, content_type, size_bytes, status,
                   error_message, page_count, extracted_text, created_at
            FROM documents
            WHERE id = %s AND workspace_id = %s
            """,
            (doc_id, workspace_id),
        )
        row = cursor.fetchone()
        if not row:
            cursor.close()
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Document not found.",
            )

        cursor.execute(
            """
            SELECT id, page_number, chunk_index, content
            FROM document_chunks
            WHERE document_id = %s AND workspace_id = %s
            ORDER BY chunk_index ASC
            """,
            (doc_id, workspace_id),
        )
        chunk_rows = cursor.fetchall()
        cursor.close()

        return DocumentDetailResponse(
            id=str(row[0]),
            filename=str(row[1]),
            content_type=str(row[2]),
            size_bytes=int(row[3]),
            status=str(row[4]),
            error_message=str(row[5]) if row[5] is not None else None,
            page_count=int(row[6] or 0),
            chunk_count=len(chunk_rows),
            extracted_text=str(row[7] or ""),
            created_at=row[8].isoformat() if hasattr(row[8], "isoformat") else str(row[8]),
            chunks=[
                DocumentChunkSchema(
                    id=str(c[0]),
                    page_number=int(c[1]),
                    chunk_index=int(c[2]),
                    content=str(c[3]),
                )
                for c in chunk_rows
            ],
        )
    finally:
        conn.close()


def delete_document(doc_id: str, workspace_id: str = "default") -> None:
    """Delete a document, its chunks, and its stored file if owned by workspace."""
    init_db()
    conn = get_pg_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT storage_path FROM documents WHERE id = %s AND workspace_id = %s",
            (doc_id, workspace_id),
        )
        row = cursor.fetchone()
        if not row:
            cursor.close()
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Document not found.",
            )
        storage_path = Path(str(row[0]))
        cursor.execute(
            "DELETE FROM documents WHERE id = %s AND workspace_id = %s",
            (doc_id, workspace_id),
        )
        conn.commit()
        cursor.close()
    finally:
        conn.close()

    if storage_path.exists():
        storage_path.unlink(missing_ok=True)


def get_documents_text(
    document_ids: list[str],
    workspace_id: str = "default",
) -> list[tuple[str, str]]:
    """Return (filename, extracted_text) pairs for the given document IDs in the workspace."""
    if not document_ids:
        return []

    init_db()
    conn = get_pg_connection()
    try:
        cursor = conn.cursor()
        placeholders = ", ".join(["%s"] * len(document_ids))
        cursor.execute(
            f"""
            SELECT filename, extracted_text
            FROM documents
            WHERE workspace_id = %s AND id IN ({placeholders})
            """,
            [workspace_id, *document_ids],
        )
        rows = cursor.fetchall()
        cursor.close()
        return [(str(row[0]), str(row[1])) for row in rows]
    finally:
        conn.close()
