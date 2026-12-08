import { DocumentDetail, DocumentSummary } from '../types/document';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000';

export async function fetchDocuments(params?: {
  search?: string;
  fileType?: string;
  status?: string;
}): Promise<DocumentSummary[]> {
  const query = new URLSearchParams();
  if (params?.search) query.set('search', params.search);
  if (params?.fileType && params.fileType !== 'all') query.set('file_type', params.fileType);
  if (params?.status && params.status !== 'ALL') query.set('status', params.status);

  const qs = query.toString();
  const response = await fetch(`${API_BASE_URL}/api/v1/documents${qs ? `?${qs}` : ''}`);
  if (!response.ok) {
    throw new Error(`Failed to load documents (${response.status}).`);
  }
  const data = (await response.json()) as { documents: DocumentSummary[] };
  return data.documents;
}

export async function fetchDocumentDetail(documentId: string): Promise<DocumentDetail> {
  const response = await fetch(`${API_BASE_URL}/api/v1/documents/${documentId}`);
  if (!response.ok) {
    throw new Error(`Failed to load document details (${response.status}).`);
  }
  return response.json() as Promise<DocumentDetail>;
}

export async function uploadDocumentFile(file: File): Promise<DocumentSummary> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_BASE_URL}/api/v1/documents/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    let detail = `Upload failed (${response.status}).`;
    try {
      const err = (await response.json()) as { detail?: string };
      if (err.detail) detail = err.detail;
    } catch {
      // keep default
    }
    throw new Error(detail);
  }

  const uploaded = (await response.json()) as {
    id: string;
    filename: string;
    content_type: string;
    size_bytes: number;
    status: string;
  };

  return {
    ...uploaded,
    page_count: 0,
    chunk_count: 0,
    created_at: new Date().toISOString(),
  };
}

export async function deleteDocumentById(documentId: string): Promise<void> {
  const response = await fetch(`${API_BASE_URL}/api/v1/documents/${documentId}`, {
    method: 'DELETE',
  });
  if (!response.ok) {
    throw new Error(`Failed to delete document (${response.status}).`);
  }
}
