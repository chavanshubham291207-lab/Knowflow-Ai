import logging
from datetime import datetime, timezone
from uuid import uuid4

logger = logging.getLogger(__name__)

from fastapi import APIRouter, HTTPException, status

from app.schemas.chat import (
    ChatHistoryResponse,
    ChatMessageSchema,
    ChatRequest,
    ChatResponse,
    ChatThreadSummary,
)
from app.services.document_service import get_documents_text
from app.services.llm_provider import (
    LLMConfigurationError,
    LLMProviderError,
    gemini_provider,
)

router = APIRouter(prefix="/chat", tags=["chat"])

# In-memory thread store for Milestone 2 foundation before database persistence.
_threads: dict[str, ChatThreadSummary] = {}
_thread_documents: dict[str, list[str]] = {}


def _now_label() -> str:
    return datetime.now(timezone.utc).strftime("%H:%M UTC")


@router.post("", response_model=ChatResponse)
async def send_chat_message(payload: ChatRequest) -> ChatResponse:
    """Send a user message to the configured LLM provider and return the assistant reply."""
    now_label = _now_label()
    user_msg = ChatMessageSchema(
        id=f"msg-{uuid4().hex[:10]}",
        role="user",
        content=payload.message,
        timestamp=now_label,
    )

    thread = _threads.get(payload.threadId)
    history = (
        [{"role": m.role, "content": m.content} for m in thread.messages]
        if thread is not None
        else None
    )

    if payload.documentIds:
        existing_ids = _thread_documents.get(payload.threadId, [])
        for doc_id in payload.documentIds:
            if doc_id not in existing_ids:
                existing_ids.append(doc_id)
        _thread_documents[payload.threadId] = existing_ids

    active_doc_ids = _thread_documents.get(payload.threadId, [])
    prompt_to_send = payload.message
    if active_doc_ids:
        docs = get_documents_text(active_doc_ids, workspace_id="default")
        if not docs:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="One or more attached documents could not be found.",
            )
        doc_sections = "\n\n".join(
            f"--- Document: {name} ---\n{text[:24000]}" for name, text in docs
        )
        logger.info(
            "Including %d document(s) in Gemini context for thread=%s",
            len(docs),
            payload.threadId,
        )
        prompt_to_send = (
            "You are KnowFlow AI. The user has attached the document(s) below. "
            "Analyze the supplied document content and answer the user's question based on it. "
            "Do not ask the user to paste the document. "
            "If the requested information is not mentioned in the document(s), clearly state that it is not mentioned.\n\n"
            f"{doc_sections}\n\n"
            f"User Question: {payload.message}"
        )
    else:
        logger.info("No document context for thread=%s (text-only chat)", payload.threadId)

    try:
        reply_text = await gemini_provider.generate_reply(prompt_to_send, history=history)
    except LLMConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except LLMProviderError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc

    assistant_msg = ChatMessageSchema(
        id=f"msg-{uuid4().hex[:10]}",
        role="assistant",
        content=reply_text,
        timestamp=_now_label(),
    )

    thread = _threads.get(payload.threadId)
    if thread is None:
        thread = ChatThreadSummary(
            id=payload.threadId,
            title=payload.message[:42],
            updatedAt=assistant_msg.timestamp,
            messages=[user_msg, assistant_msg],
        )
        _threads[payload.threadId] = thread
    else:
        thread.updatedAt = assistant_msg.timestamp
        thread.messages.extend([user_msg, assistant_msg])

    return ChatResponse(reply=assistant_msg)


@router.get("/history", response_model=ChatHistoryResponse)
def get_chat_history() -> ChatHistoryResponse:
    """Return stored chat threads."""
    return ChatHistoryResponse(threads=list(_threads.values()))
