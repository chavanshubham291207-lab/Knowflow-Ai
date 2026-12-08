import { useCallback, useEffect, useState } from 'react';
import { Activity, Database, FileText, MessageSquare, RefreshCw, Sparkles } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { fetchOverviewStatus, OverviewStatus } from '../services/api';

function mapStatusTone(status?: string): 'success' | 'warning' | 'error' | 'neutral' {
  if (!status) return 'neutral';
  if (status === 'Connected' || status === 'Ready') return 'success';
  if (status === 'Processing') return 'warning';
  if (status === 'Disconnected' || status === 'Failed') return 'error';
  return 'neutral';
}

export function DashboardPage() {
  const [overview, setOverview] = useState<OverviewStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchOverviewStatus();
      setOverview(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to reach backend');
      setOverview(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-headline text-2xl sm:text-3xl font-semibold text-on-surface">
            Overview
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Live platform health, document indexing, and AI service status.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadOverview()}
          disabled={loading}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded bg-surface-container border border-outline-variant text-sm font-medium text-on-surface hover:bg-surface-container-high disabled:opacity-50 transition-colors self-start sm:self-auto"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh status</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-lg border border-outline-variant bg-surface-container p-5 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-on-surface-variant text-xs font-medium uppercase tracking-wider">
              <Activity className="w-4 h-4 text-primary" />
              <span>Backend API</span>
            </div>
            <p className="text-base font-medium text-on-surface">
              {loading ? 'Checking...' : error ? 'Unreachable' : overview?.app_name ?? 'KnowFlow AI'}
            </p>
            <p className="text-xs text-on-surface-variant font-mono">
              {error ? error : overview ? `env: ${overview.environment}` : 'Awaiting response'}
            </p>
          </div>
          <StatusBadge
            label={loading ? 'Checking' : error ? 'Disconnected' : overview?.backend_status ?? 'Unknown'}
            tone={error ? 'error' : mapStatusTone(overview?.backend_status)}
          />
        </div>

        <div className="rounded-lg border border-outline-variant bg-surface-container p-5 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-on-surface-variant text-xs font-medium uppercase tracking-wider">
              <Database className="w-4 h-4 text-secondary" />
              <span>PostgreSQL Database</span>
            </div>
            <p className="text-base font-medium text-on-surface">
              {loading ? 'Checking...' : overview?.database_status ?? 'Disconnected'}
            </p>
            <p className="text-xs text-on-surface-variant font-mono">
              Checked via /api/v1/overview
            </p>
          </div>
          <StatusBadge
            label={loading ? 'Checking' : overview?.database_status ?? 'Disconnected'}
            tone={mapStatusTone(overview?.database_status)}
          />
        </div>

        <div className="rounded-lg border border-outline-variant bg-surface-container p-5 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-on-surface-variant text-xs font-medium uppercase tracking-wider">
              <FileText className="w-4 h-4 text-primary" />
              <span>Documents &amp; Semantic Chunks</span>
            </div>
            <p className="text-base font-medium text-on-surface">
              {loading
                ? 'Checking...'
                : overview
                  ? `${overview.documents.ready_documents} Ready · ${overview.documents.total_chunks} Chunks`
                  : 'Unavailable'}
            </p>
            <p className="text-xs text-on-surface-variant font-mono">
              {overview?.documents.error
                ? overview.documents.error
                : overview
                  ? `total: ${overview.documents.total_documents} · processing: ${overview.documents.processing_documents} · failed: ${overview.documents.failed_documents}`
                  : 'Awaiting response'}
            </p>
          </div>
          <StatusBadge
            label={loading ? 'Checking' : overview?.documents.status ?? 'Unknown'}
            tone={mapStatusTone(overview?.documents.status)}
          />
        </div>

        <div className="rounded-lg border border-outline-variant bg-surface-container p-5 flex flex-col gap-3">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-on-surface-variant text-xs font-medium uppercase tracking-wider">
                <MessageSquare className="w-4 h-4 text-secondary" />
                <span>AI Assistant (Gemini Chat)</span>
              </div>
              <p className="text-base font-medium text-on-surface">
                {loading ? 'Checking...' : overview?.gemini_chat.status ?? 'Unknown'}
              </p>
              <p className="text-xs text-on-surface-variant font-mono">
                {overview?.gemini_chat.detail ?? 'Awaiting response'}
              </p>
            </div>
            <StatusBadge
              label={loading ? 'Checking' : overview?.gemini_chat.status ?? 'Unknown'}
              tone={mapStatusTone(overview?.gemini_chat.status)}
            />
          </div>

          <div className="pt-2 border-t border-outline-variant/60 flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 text-on-surface-variant">
              <Sparkles className="w-3.5 h-3.5 text-secondary" />
              <span>Vector RAG (ChromaDB)</span>
            </span>
            <StatusBadge
              label={loading ? 'Checking' : overview?.vector_rag.status ?? 'Not Configured'}
              tone={mapStatusTone(overview?.vector_rag.status)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
