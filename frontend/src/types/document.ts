export type DocumentStatus = 'UPLOADED' | 'EXTRACTING' | 'CHUNKING' | 'READY' | 'FAILED' | string;

export interface DocumentSummary {
  id: string;
  filename: string;
  content_type: string;
  size_bytes: number;
  status: DocumentStatus;
  error_message?: string | null;
  page_count: number;
  chunk_count: number;
  created_at: string;
}

export interface DocumentChunk {
  id: string;
  page_number: number;
  chunk_index: number;
  content: string;
}

export interface DocumentDetail extends DocumentSummary {
  extracted_text: string;
  chunks: DocumentChunk[];
}
