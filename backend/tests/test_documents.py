from io import BytesIO
from unittest.mock import patch

from docx import Document as DocxDocument
from fastapi.testclient import TestClient

from app.main import app
from app.services.chunking_service import SemanticChunkResult
from app.services.document_service import get_document_detail, process_document_pipeline

client = TestClient(app)


def test_upload_unsupported_extension_rejected() -> None:
    response = client.post(
        "/api/v1/documents/upload",
        files={"file": ("notes.txt", b"hello", "text/plain")},
    )
    assert response.status_code == 400
    assert "Only PDF and DOCX" in response.json()["detail"]


def test_upload_list_detail_and_delete_docx() -> None:
    doc = DocxDocument()
    doc.add_paragraph("KnowFlow AI Milestone 2 secret code: ALPHA-942.")
    buf = BytesIO()
    doc.save(buf)
    buf.seek(0)

    mock_chunks = [
        SemanticChunkResult(
            page_number=1,
            chunk_index=0,
            content="KnowFlow AI Milestone 2 secret code: ALPHA-942.",
            metadata_json='{"page_number": 1, "chunk_index": 0}',
        )
    ]

    with patch(
        "app.services.document_service.create_semantic_chunks",
        return_value=mock_chunks,
    ):
        upload_resp = client.post(
            "/api/v1/documents/upload",
            files={
                "file": (
                    "policy.docx",
                    buf.read(),
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                )
            },
        )
        assert upload_resp.status_code == 200
        uploaded = upload_resp.json()
        doc_id = uploaded["id"]
        assert uploaded["filename"] == "policy.docx"

        # Ensure pipeline completed or run synchronously
        process_document_pipeline(doc_id, "default")

    list_resp = client.get("/api/v1/documents")
    assert list_resp.status_code == 200
    assert any(d["id"] == doc_id for d in list_resp.json()["documents"])

    detail_resp = client.get(f"/api/v1/documents/{doc_id}")
    assert detail_resp.status_code == 200
    detail = detail_resp.json()
    assert detail["status"] == "READY"
    assert "ALPHA-942" in detail["extracted_text"]
    assert len(detail["chunks"]) == 1

    # Verify workspace ownership isolation
    try:
        get_document_detail(doc_id, workspace_id="other-workspace")
        assert False, "Expected 404 for another workspace"
    except Exception as exc:
        assert getattr(exc, "status_code", None) == 404

    del_resp = client.delete(f"/api/v1/documents/{doc_id}")
    assert del_resp.status_code == 204

    after_del = client.get(f"/api/v1/documents/{doc_id}")
    assert after_del.status_code == 404
