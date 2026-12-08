import { useState } from 'react';
import { Check, Copy, Paperclip, RotateCcw, Sparkles } from 'lucide-react';
import { ChatMessage } from '../../types/chat';
import { SourceCitationCard } from './SourceCitationCard';

interface ChatMessageItemProps {
  message: ChatMessage;
  onRegenerate?: (messageId: string) => void;
}

export function ChatMessageItem({ message, onRegenerate }: ChatMessageItemProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-xl rounded-md bg-primary-container text-on-primary-container px-4 py-3 flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-medium">You</span>
            <span className="text-[11px] font-mono opacity-80">{message.timestamp}</span>
          </div>
          <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
          {message.attachments && message.attachments.length > 0 ? (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {message.attachments.map((file) => (
                <span
                  key={file.id}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/20 text-[11px]"
                >
                  <Paperclip className="w-3 h-3" />
                  {file.name}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <article className="flex items-start gap-3">
      <div className="w-8 h-8 rounded-md bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
        <Sparkles className="w-4 h-4" />
      </div>

      <div className="flex-1 min-w-0 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-on-surface">KnowFlow Assistant</span>
            {message.isPendingIntegration ? (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-warning-container text-on-warning-container">
                Pending Backend Integration
              </span>
            ) : null}
          </div>
          <span className="text-[11px] font-mono text-outline">{message.timestamp}</span>
        </div>

        <div className="rounded-md bg-surface-container-low border border-outline-variant p-4 flex flex-col gap-3">
          <p className="text-sm text-on-surface leading-relaxed whitespace-pre-wrap">
            {message.content}
          </p>

          {message.citations && message.citations.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
              {message.citations.map((citation) => (
                <SourceCitationCard key={citation.id} citation={citation} />
              ))}
            </div>
          ) : null}

          <div className="flex items-center gap-2 pt-1 border-t border-outline-variant/60">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-success" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>

            {onRegenerate ? (
              <button
                type="button"
                onClick={() => onRegenerate(message.id)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Regenerate</span>
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}
