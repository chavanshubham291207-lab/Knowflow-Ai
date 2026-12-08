export interface SourceCitation {
  id: string;
  documentTitle: string;
  section?: string;
  snippet: string;
  relevanceScore?: number;
}

export interface ChatAttachment {
  id: string;
  name: string;
  sizeBytes: number;
  file?: File;
  documentId?: string;
  uploadStatus?: 'pending' | 'uploading' | 'ready' | 'error';
  uploadError?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  attachments?: ChatAttachment[];
  citations?: SourceCitation[];
  isPendingIntegration?: boolean;
}

export interface ChatThread {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface SendMessageRequest {
  threadId: string;
  message: string;
  attachmentNames?: string[];
  documentIds?: string[];
}

export interface SendMessageResponse {
  reply: ChatMessage;
}
