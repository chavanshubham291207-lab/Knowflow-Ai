export interface GeminiIntegrationStatus {
  provider: string;
  configured: boolean;
  model: string;
  embedding_model: string;
  managed_by: string;
}

export interface WorkspaceSettings {
  workspace_id: string;
  display_name: string;
  email: string;
  workspace_name: string;
  workspace_description: string;
  workspace_role: string;
  ai_model: string;
  temperature: number;
  response_style: 'concise' | 'balanced' | 'detailed' | string;
  theme: 'dark' | 'light' | string;
  supported_models: string[];
  gemini_integration: GeminiIntegrationStatus;
}

export interface GeminiTestResult {
  ok: boolean;
  model: string;
  message: string;
}
