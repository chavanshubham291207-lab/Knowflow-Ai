from pydantic import BaseModel


class DocumentUploadResponse(BaseModel):
    """Response returned after uploading a document."""

    id: str
    filename: str
    size_bytes: int
    content_type: str
    status: str
    extracted_chars: int = 0


class DocumentSummary(BaseModel):
    """Document metadata item for list views."""

    id: str
    filename: str
    content_type: str
    size_bytes: int
    status: str
    error_message: str | None = None
    page_count: int = 0
    chunk_count: int = 0
    created_at: str


class DocumentListResponse(BaseModel):
    """Response returned by GET /api/v1/documents."""

    documents: list[DocumentSummary]


class DocumentChunkSchema(BaseModel):
    """Single semantic chunk belonging to a document."""

    id: str
    page_number: int
    chunk_index: int
    content: str


class DocumentDetailResponse(DocumentSummary):
    """Detailed document view including extracted text preview and chunks."""

    extracted_text: str
    chunks: list[DocumentChunkSchema]
