import { FileText } from 'lucide-react';
import { SourceCitation } from '../../types/chat';

interface SourceCitationCardProps {
  citation: SourceCitation;
}

export function SourceCitationCard({ citation }: SourceCitationCardProps) {
  return (
    <div className="rounded border border-outline-variant bg-surface-container p-3 flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="w-3.5 h-3.5 text-primary shrink-0" />
          <span className="text-xs font-medium text-on-surface truncate">
            {citation.documentTitle}
          </span>
        </div>
        {citation.relevanceScore !== undefined ? (
          <span className="text-[11px] font-mono text-secondary shrink-0">
            {Math.round(citation.relevanceScore * 100)}%
          </span>
        ) : null}
      </div>
      {citation.section ? (
        <p className="text-[11px] text-outline truncate">{citation.section}</p>
      ) : null}
      <p className="text-xs text-on-surface-variant line-clamp-2">{citation.snippet}</p>
    </div>
  );
}
