import { GeminiTestResult, WorkspaceSettings } from '../types/settings';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!response.ok) {
    let detail = `Request failed (${response.status}).`;
    try {
      const err = (await response.json()) as { detail?: string };
      if (err.detail) detail = err.detail;
    } catch {
      // keep default
    }
    throw new Error(detail);
  }
  return response.json() as Promise<T>;
}

export function fetchSettings(): Promise<WorkspaceSettings> {
  return requestJson<WorkspaceSettings>(`${API_BASE_URL}/api/v1/settings`);
}

export function saveProfileSettings(payload: {
  display_name: string;
  email: string;
}): Promise<WorkspaceSettings> {
  return requestJson<WorkspaceSettings>(`${API_BASE_URL}/api/v1/settings/profile`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function saveWorkspaceSettings(payload: {
  workspace_name: string;
  workspace_description: string;
}): Promise<WorkspaceSettings> {
  return requestJson<WorkspaceSettings>(`${API_BASE_URL}/api/v1/settings/workspace`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function saveAIPreferences(payload: {
  ai_model: string;
  temperature: number;
  response_style: string;
}): Promise<WorkspaceSettings> {
  return requestJson<WorkspaceSettings>(`${API_BASE_URL}/api/v1/settings/ai`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function saveAppearanceSettings(payload: {
  theme: 'dark' | 'light';
}): Promise<WorkspaceSettings> {
  return requestJson<WorkspaceSettings>(`${API_BASE_URL}/api/v1/settings/appearance`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function testGeminiIntegration(): Promise<GeminiTestResult> {
  return requestJson<GeminiTestResult>(
    `${API_BASE_URL}/api/v1/settings/integrations/gemini/test`,
    { method: 'POST' }
  );
}
