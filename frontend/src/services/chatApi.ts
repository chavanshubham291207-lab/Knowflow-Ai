import { ChatThread, SendMessageRequest, SendMessageResponse } from '../types/chat';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000';

interface ChatHistoryApiResponse {
  threads: ChatThread[];
}

export async function sendChatMessage(
  payload: SendMessageRequest
): Promise<SendMessageResponse> {
  const response = await fetch(`${API_BASE_URL}/api/v1/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    let detail = `Chat request failed with status ${response.status}.`;
    try {
      const errBody = (await response.json()) as { detail?: string };
      if (errBody.detail) {
        detail = errBody.detail;
      }
    } catch {
      // Keep default status message
    }
    throw new Error(detail);
  }

  return response.json() as Promise<SendMessageResponse>;
}

export interface DocumentUploadResponse {
  id: string;
  filename: string;
  size_bytes: number;
  content_type: string;
  status: string;
  extracted_chars: number;
}

export async function uploadDocument(file: File): Promise<DocumentUploadResponse> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_BASE_URL}/api/v1/documents/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    let detail = `Document upload failed (${response.status}).`;
    try {
      const errBody = (await response.json()) as { detail?: string };
      if (errBody.detail) {
        detail = errBody.detail;
      }
    } catch {
      // Keep default status message
    }
    throw new Error(detail);
  }

  return response.json() as Promise<DocumentUploadResponse>;
}

export async function fetchChatHistory(): Promise<ChatThread[]> {
  const response = await fetch(`${API_BASE_URL}/api/v1/chat/history`);
  if (!response.ok) {
    throw new Error(`Failed to load chat history (${response.status}).`);
  }
  const data = (await response.json()) as ChatHistoryApiResponse;
  return data.threads;
}
