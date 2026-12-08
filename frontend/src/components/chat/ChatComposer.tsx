import { useRef, type ChangeEvent, type FormEvent, type KeyboardEvent } from 'react';
import { Paperclip, Send, X } from 'lucide-react';
import { ChatAttachment } from '../../types/chat';

interface ChatComposerProps {
  value: string;
  onChange: (value: string) => void;
  attachments: ChatAttachment[];
  onAddAttachments: (files: ChatAttachment[]) => void;
  onRemoveAttachment: (id: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
}

export function ChatComposer({
  value,
  onChange,
  attachments,
  onAddAttachments,
  onRemoveAttachment,
  onSubmit,
  disabled = false,
}: ChatComposerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;

    const nextAttachments: ChatAttachment[] = Array.from(fileList).map((file) => ({
      id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: file.name,
      sizeBytes: file.size,
      file,
      uploadStatus: 'pending',
    }));

    onAddAttachments(nextAttachments);
    event.target.value = '';
  };

  const handleFormSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (disabled || (!value.trim() && attachments.length === 0)) return;
    onSubmit();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (!disabled && (value.trim() || attachments.length > 0)) {
        onSubmit();
      }
    }
  };

  return (
    <form
      onSubmit={handleFormSubmit}
      className="border-t border-outline-variant bg-surface-container-low p-3 sm:p-4"
    >
      <div className="max-w-3xl mx-auto rounded-md border border-outline-variant bg-surface-container p-2.5 flex flex-col gap-2">
        {attachments.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 px-1">
            {attachments.map((file) => (
              <span
                key={file.id}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-surface-container-high border border-outline-variant text-xs text-on-surface"
              >
                <Paperclip className="w-3 h-3 text-primary" />
                <span className="truncate max-w-[160px]">{file.name}</span>
                <span className="text-[10px] text-outline">
                  ({Math.max(1, Math.round(file.sizeBytes / 1024))} KB)
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveAttachment(file.id)}
                  className="text-on-surface-variant hover:text-on-surface"
                  aria-label={`Remove ${file.name}`}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        ) : null}

        <textarea
          rows={2}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask a question about your workspace documents..."
          aria-label="Message input"
          disabled={disabled}
          className="w-full resize-none bg-transparent px-2 py-1 text-sm text-on-surface placeholder:text-outline focus:outline-none disabled:opacity-50"
        />

        <div className="flex items-center justify-between gap-2 pt-1 border-t border-outline-variant/60">
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              multiple
              onChange={handleFileChange}
              className="hidden"
              aria-label="Attach documents"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={disabled}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high disabled:opacity-50 transition-colors"
            >
              <Paperclip className="w-3.5 h-3.5" />
              <span>Attach</span>
            </button>
          </div>

          <button
            type="submit"
            disabled={disabled || (!value.trim() && attachments.length === 0)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-primary-container text-on-primary-container text-xs font-medium hover:opacity-90 disabled:opacity-40 transition-opacity"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send</span>
          </button>
        </div>
      </div>
    </form>
  );
}
