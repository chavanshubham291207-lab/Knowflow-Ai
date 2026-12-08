import { HealthStatus } from '../types/health';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000';

export interface OverviewStatus {
  app_name: string;
  environment: string;
  backend_status: string;
  database_status: string;
  documents: {
    status: string;
    total_documents: number;
    ready_documents: number;
    processing_documents: number;
    failed_documents: number;
    total_chunks: number;
    error?: string | null;
  };
  gemini_chat: {
    status: string;
    detail: string;
  };
  vector_rag: {
    status: string;
    detail: string;
  };
}

export async function fetchHealthStatus(): Promise<HealthStatus> {
  const response = await fetch(`${API_BASE_URL}/health`);
  if (!response.ok) {
    throw new Error(`Health check failed with status ${response.status}`);
  }
  return response.json() as Promise<HealthStatus>;
}

export async function fetchOverviewStatus(): Promise<OverviewStatus> {
  const response = await fetch(`${API_BASE_URL}/api/v1/overview`);
  if (!response.ok) {
    throw new Error(`Overview status failed with status ${response.status}`);
  }
  return response.json() as Promise<OverviewStatus>;
}
