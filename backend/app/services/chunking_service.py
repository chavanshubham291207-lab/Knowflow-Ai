import json
from dataclasses import dataclass

from langchain_experimental.text_splitter import SemanticChunker
from langchain_google_genai import GoogleGenerativeAIEmbeddings

from app.core.config import settings


@dataclass
class SemanticChunkResult:
    page_number: int
    chunk_index: int
    content: str
    metadata_json: str


def create_semantic_chunks(
    pages: list[tuple[int, str]],
    document_id: str,
    filename: str,
) -> list[SemanticChunkResult]:
    """Split extracted page texts into semantic chunks using LangChain SemanticChunker."""
    api_key = settings.gemini_api_key.strip()
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY is required for semantic chunking.")

    embeddings = GoogleGenerativeAIEmbeddings(
        model=settings.gemini_embedding_model,
        google_api_key=api_key,
    )
    chunker = SemanticChunker(
        embeddings=embeddings,
        breakpoint_threshold_type=settings.chunk_breakpoint_threshold_type,
        breakpoint_threshold_amount=settings.chunk_breakpoint_threshold_amount,
    )

    results: list[SemanticChunkResult] = []
    chunk_idx = 0
    for page_num, page_text in pages:
        cleaned = page_text.strip()
        if not cleaned:
            continue
        docs = chunker.create_documents(
            [cleaned],
            metadatas=[
                {
                    "document_id": document_id,
                    "page_number": page_num,
                    "source": filename,
                }
            ],
        )
        for doc in docs:
            text = doc.page_content.strip()
            if not text:
                continue
            meta = {
                "document_id": document_id,
                "page_number": page_num,
                "chunk_index": chunk_idx,
                "source": filename,
            }
            results.append(
                SemanticChunkResult(
                    page_number=page_num,
                    chunk_index=chunk_idx,
                    content=text,
                    metadata_json=json.dumps(meta),
                )
            )
            chunk_idx += 1

    if not results:
        raise RuntimeError("Semantic chunking produced no chunks.")

    return results
