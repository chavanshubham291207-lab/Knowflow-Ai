import { useCallback, useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  LayoutGrid,
  List,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { StatusBadge } from '../components/StatusBadge';
import {
  deleteDocumentById,
  fetchDocumentDetail,
  fetchDocuments,
  uploadDocumentFile,
} from '../services/documentsApi';
import { DocumentDetail, DocumentStatus, DocumentSummary } from '../types/document';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function statusTone(status: DocumentStatus): 'success' | 'warning' | 'error' | 'neutral' {
  if (status === 'READY') return 'success';
  if (status === 'FAILED') return 'error';
  if (status === 'UPLOADED' || status === 'EXTRACTING' || status === 'CHUNKING') return 'warning';
  return 'neutral';
}

export function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [fileType, setFileType] = useState<'all' | 'pdf' | 'docx'>('all');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const [selectedDetail, setSelectedDetail] = useState<DocumentDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DocumentSummary | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadDocuments = useCallback(async () => {
    try {
      const list = await fetchDocuments({
        search: search.trim() || undefined,
        fileType,
        status: statusFilter,
      });
      setDocuments(list);
      setError(null);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load documents.');
    } finally {
      setLoading(false);
    }
  }, [search, fileType, statusFilter]);

  useEffect(() => {
    setLoading(true);
    void loadDocuments();
  }, [loadDocuments]);

  // Poll while any document is still processing
  useEffect(() => {
    const hasProcessing = documents.some((d) =>
      ['UPLOADED', 'EXTRACTING', 'CHUNKING'].includes(d.status)
    );
    if (!hasProcessing) return;
    const timer = setInterval(() => {
      void loadDocuments();
    }, 2500);
    return () => clearInterval(timer);
  }, [documents, loadDocuments]);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    setError(null);
    setNotice(null);

    try {
      for (const file of Array.from(fileList)) {
        await uploadDocumentFile(file);
      }
      setNotice(`Uploaded ${fileList.length} document(s). Processing in background...`);
      await loadDocuments();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    void handleFiles(e.target.files);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    void handleFiles(e.dataTransfer.files);
  };

  const openDetails = async (docId: string) => {
    setDetailLoading(true);
    try {
      const detail = await fetchDocumentDetail(docId);
      setSelectedDetail(detail);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load document details.');
    } finally {
      setDetailLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteDocumentById(deleteTarget.id);
      if (selectedDetail?.id === deleteTarget.id) {
        setSelectedDetail(null);
      }
      setNotice(`Deleted "${deleteTarget.filename}".`);
      setDeleteTarget(null);
      await loadDocuments();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl sm:text-3xl font-semibold text-on-surface">
            My Documents
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Upload PDF and DOCX files for text extraction and semantic chunking.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadDocuments()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded bg-surface-container border border-outline-variant text-xs font-medium text-on-surface hover:bg-surface-container-high"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            multiple
            onChange={handleFileInputChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-2 px-4 py-2 rounded bg-primary-container text-on-primary-container text-sm font-medium hover:opacity-90 disabled:opacity-50"
          >
            {uploading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
            <span>Upload Documents</span>
          </button>
        </div>
      </div>

      {/* Drag & Drop Upload Area */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={`rounded-lg border-2 border-dashed p-6 text-center transition-colors ${
          dragActive
            ? 'border-primary bg-primary-container/20'
            : 'border-outline-variant bg-surface-container-low hover:border-outline'
        }`}
      >
        <Upload className="w-6 h-6 text-primary mx-auto mb-2" />
        <p className="text-sm text-on-surface font-medium">
          Drag and drop PDF or DOCX files here
        </p>
        <p className="text-xs text-on-surface-variant mt-1">
          Maximum file size: 10 MB ·{' '}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="text-primary hover:underline"
          >
            Browse files
          </button>
        </p>
      </div>

      {/* Notifications */}
      {notice ? (
        <div className="rounded-md border border-success/40 bg-success-container/30 px-4 py-3 flex items-center justify-between gap-2 text-xs text-success">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
          <button type="button" onClick={() => setNotice(null)} aria-label="Dismiss notice">
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="rounded-md border border-error/40 bg-error-container/30 px-4 py-3 flex items-center justify-between gap-2 text-xs text-error"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => setError(null)} aria-label="Dismiss error">
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : null}

      {/* Search & Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search documents..."
            className="w-full rounded bg-surface-container border border-outline-variant pl-9 pr-3 py-2 text-sm text-on-surface placeholder:text-outline focus:border-primary focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'pdf', 'docx'] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setFileType(type)}
              className={`px-3 py-1.5 rounded text-xs font-medium border transition-colors ${
                fileType === type
                  ? 'bg-primary-container text-on-primary-container border-primary/40'
                  : 'bg-surface-container text-on-surface-variant border-outline-variant hover:text-on-surface'
              }`}
            >
              {type.toUpperCase()}
            </button>
          ))}

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by processing status"
            className="rounded bg-surface-container border border-outline-variant px-3 py-1.5 text-xs text-on-surface focus:border-primary focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="READY">READY</option>
            <option value="UPLOADED">UPLOADED</option>
            <option value="EXTRACTING">EXTRACTING</option>
            <option value="CHUNKING">CHUNKING</option>
            <option value="FAILED">FAILED</option>
          </select>

          <div className="inline-flex rounded border border-outline-variant bg-surface-container p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`p-1.5 rounded ${
                viewMode === 'grid'
                  ? 'bg-surface-container-high text-on-surface'
                  : 'text-on-surface-variant'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={`p-1.5 rounded ${
                viewMode === 'list'
                  ? 'bg-surface-container-high text-on-surface'
                  : 'text-on-surface-variant'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Document List / Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-12 text-sm text-on-surface-variant gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
          <span>Loading documents...</span>
        </div>
      ) : documents.length === 0 ? (
        <EmptyState
          icon={<FileText className="w-6 h-6" />}
          title="No documents found"
          description="Upload a PDF or DOCX file above to extract text and create semantic chunks."
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {documents.map((doc) => (
            <div
              key={doc.id}
              onClick={() => void openDetails(doc.id)}
              className="cursor-pointer rounded-lg border border-outline-variant bg-surface-container p-4 flex flex-col justify-between gap-3 hover:bg-surface-container-high transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded bg-surface-container-high border border-outline-variant flex items-center justify-center text-primary shrink-0">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-on-surface truncate">{doc.filename}</p>
                    <p className="text-xs text-on-surface-variant">
                      {formatBytes(doc.size_bytes)} · {doc.chunk_count} chunks
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTarget(doc);
                  }}
                  aria-label={`Delete ${doc.filename}`}
                  className="p-1.5 rounded text-on-surface-variant hover:text-error hover:bg-surface-container"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-outline-variant/60">
                <StatusBadge label={doc.status} tone={statusTone(doc.status)} />
                <span className="text-[11px] font-mono text-outline">
                  {new Date(doc.created_at).toLocaleDateString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-outline-variant bg-surface-container overflow-hidden divide-y divide-outline-variant">
          {documents.map((doc) => (
            <div
              key={doc.id}
              onClick={() => void openDetails(doc.id)}
              className="cursor-pointer px-4 py-3 flex items-center justify-between gap-4 hover:bg-surface-container-high transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <FileText className="w-4 h-4 text-primary shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-on-surface truncate">{doc.filename}</p>
                  <p className="text-xs text-on-surface-variant">
                    {formatBytes(doc.size_bytes)} · {doc.page_count} pages · {doc.chunk_count} chunks
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <StatusBadge label={doc.status} tone={statusTone(doc.status)} />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeleteTarget(doc);
                  }}
                  aria-label={`Delete ${doc.filename}`}
                  className="p-1.5 rounded text-on-surface-variant hover:text-error"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Document Details Panel */}
      {detailLoading || selectedDetail ? (
        <div className="rounded-lg border border-outline-variant bg-surface-container-low p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              {detailLoading ? 'Loading details...' : selectedDetail?.filename}
            </h2>
            <button
              type="button"
              onClick={() => setSelectedDetail(null)}
              className="p-1 rounded text-on-surface-variant hover:text-on-surface"
              aria-label="Close details"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {selectedDetail ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3 text-xs text-on-surface-variant">
                <StatusBadge label={selectedDetail.status} tone={statusTone(selectedDetail.status)} />
                <span>Pages: {selectedDetail.page_count}</span>
                <span>Chunks: {selectedDetail.chunk_count}</span>
                <span>Size: {formatBytes(selectedDetail.size_bytes)}</span>
              </div>

              {selectedDetail.error_message ? (
                <p className="text-xs text-error bg-error-container/30 border border-error/40 rounded p-3">
                  {selectedDetail.error_message}
                </p>
              ) : null}

              <div>
                <h3 className="text-xs font-medium uppercase tracking-wider text-outline mb-2">
                  Semantic Chunks ({selectedDetail.chunks.length})
                </h3>
                {selectedDetail.chunks.length === 0 ? (
                  <p className="text-xs text-on-surface-variant">No chunks generated yet.</p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {selectedDetail.chunks.map((chunk) => (
                      <div
                        key={chunk.id}
                        className="rounded border border-outline-variant bg-surface-container p-3 text-xs text-on-surface"
                      >
                        <div className="flex items-center justify-between text-[11px] text-outline mb-1">
                          <span>Chunk #{chunk.chunk_index + 1}</span>
                          <span>Page {chunk.page_number}</span>
                        </div>
                        <p className="text-on-surface-variant whitespace-pre-wrap line-clamp-4">
                          {chunk.content}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Delete Confirmation Dialog */}
      {deleteTarget ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-lg border border-outline-variant bg-surface-container p-6 space-y-4">
            <h2 className="font-headline text-lg font-semibold text-on-surface">
              Delete Document
            </h2>
            <p className="text-sm text-on-surface-variant">
              Are you sure you want to delete <strong className="text-on-surface">{deleteTarget.filename}</strong>? This will permanently remove the file and its semantic chunks.
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                className="px-3.5 py-2 rounded border border-outline-variant text-xs font-medium text-on-surface hover:bg-surface-container-high"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void confirmDelete()}
                disabled={deleting}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-error-container text-on-error-container text-xs font-medium hover:opacity-90 disabled:opacity-50"
              >
                {deleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
