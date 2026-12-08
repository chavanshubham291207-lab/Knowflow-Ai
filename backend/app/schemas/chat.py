from pydantic import BaseModel, Field


class ChatMessageSchema(BaseModel):
    """Single chat message representation."""

    id: str
    role: str
    content: str
    timestamp: str


class ChatRequest(BaseModel):
    """Request payload for POST /api/v1/chat."""

    threadId: str = Field(..., min_length=1, max_length=128)
    message: str = Field(..., min_length=1, max_length=8000)
    attachmentNames: list[str] = Field(default_factory=list)
    documentIds: list[str] = Field(default_factory=list)


class ChatResponse(BaseModel):
    """Response payload for POST /api/v1/chat."""

    reply: ChatMessageSchema


class ChatThreadSummary(BaseModel):
    """Thread summary returned by GET /api/v1/chat/history."""

    id: str
    title: str
    updatedAt: str
    messages: list[ChatMessageSchema]


class ChatHistoryResponse(BaseModel):
    """Response payload for GET /api/v1/chat/history."""

    threads: list[ChatThreadSummary]
