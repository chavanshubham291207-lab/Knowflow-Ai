import { useEffect, useState } from 'react';
import { AlertCircle, History, Loader2, RotateCcw } from 'lucide-react';
import { ChatComposer } from '../components/chat/ChatComposer';
import { ChatHistorySidebar } from '../components/chat/ChatHistorySidebar';
import { ChatMessageItem } from '../components/chat/ChatMessageItem';
import { ChatWelcome } from '../components/chat/ChatWelcome';
import { fetchChatHistory, sendChatMessage, uploadDocument } from '../services/chatApi';
import { ChatAttachment, ChatMessage, ChatThread } from '../types/chat';

function formatTime(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function ChatPage() {
  const [threads, setThreads] = useState<ChatThread[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState('');
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchChatHistory()
      .then((loadedThreads) => {
        if (!cancelled && loadedThreads.length > 0) {
          setThreads(loadedThreads);
        }
      })
      .catch(() => {
        // History load failure is non-fatal; user can still start a new thread
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const activeThread = threads.find((t) => t.id === activeThreadId) ?? null;

  const handleNewThread = () => {
    setActiveThreadId(null);
    setError(null);
  };

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? inputValue).trim();
    if (!text && attachments.length === 0) return;

    const timestamp = formatTime();
    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: text || 'Attached documents for review.',
      timestamp,
      attachments: attachments.length > 0 ? [...attachments] : undefined,
    };

    let targetThreadId = activeThreadId;

    if (!targetThreadId) {
      const newThread: ChatThread = {
        id: `thread-${Date.now()}`,
        title: text.slice(0, 42) || 'New Conversation',
        updatedAt: timestamp,
        messages: [userMessage],
      };
      setThreads((prev) => [newThread, ...prev]);
      setActiveThreadId(newThread.id);
      targetThreadId = newThread.id;
    } else {
      setThreads((prev) =>
        prev.map((thread) =>
          thread.id === targetThreadId
            ? {
                ...thread,
                updatedAt: timestamp,
                messages: [...thread.messages, userMessage],
              }
            : thread
        )
      );
    }

    if (!overrideText) {
      setInputValue('');
    }
    setAttachments([]);
    setError(null);
    setLoading(true);

    try {
      const documentIds: string[] = [];
      for (const attachment of userMessage.attachments ?? []) {
        if (attachment.documentId) {
          documentIds.push(attachment.documentId);
        } else if (attachment.file) {
          const uploaded = await uploadDocument(attachment.file);
          documentIds.push(uploaded.id);
        }
      }

      const response = await sendChatMessage({
        threadId: targetThreadId,
        message: userMessage.content,
        attachmentNames: userMessage.attachments?.map((a) => a.name),
        documentIds,
      });

      setThreads((prev) =>
        prev.map((thread) =>
          thread.id === targetThreadId
            ? {
                ...thread,
                updatedAt: formatTime(),
                messages: [...thread.messages, response.reply],
              }
            : thread
        )
      );
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to reach chat backend. Feature is pending integration.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRegenerate = () => {
    if (!activeThread || loading) return;
    const lastUserMessage = [...activeThread.messages]
      .reverse()
      .find((m) => m.role === 'user');
    if (lastUserMessage) {
      void handleSend(lastUserMessage.content);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] min-h-[540px] rounded-lg border border-outline-variant bg-surface overflow-hidden">
      <div className="px-4 sm:px-6 py-3.5 border-b border-outline-variant bg-surface-container-low flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-headline text-lg sm:text-xl font-semibold text-on-surface truncate">
            AI Knowledge Assistant
          </h1>
          <p className="text-xs text-on-surface-variant truncate">
            Connected to FastAPI · Gemini LLM
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium bg-success-container text-on-success-container">
            Gemini API
          </span>
          <button
            type="button"
            onClick={() => setMobileHistoryOpen(true)}
            className="md:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-surface-container border border-outline-variant text-xs font-medium text-on-surface"
          >
            <History className="w-3.5 h-3.5" />
            <span>History</span>
          </button>
        </div>
      </div>

      <div className="flex-1 flex min-h-0">
        <ChatHistorySidebar
          threads={threads}
          activeThreadId={activeThreadId}
          onSelectThread={(id) => {
            setActiveThreadId(id);
            setError(null);
          }}
          onNewThread={handleNewThread}
          mobileOpen={mobileHistoryOpen}
          onCloseMobile={() => setMobileHistoryOpen(false)}
        />

        <section
          aria-label="Conversation Area"
          className="flex-1 flex flex-col justify-between min-w-0 bg-surface"
        >
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
            {!activeThread || activeThread.messages.length === 0 ? (
              <ChatWelcome
                onSelectQuestion={(question) => {
                  setInputValue(question);
                }}
              />
            ) : (
              <div className="max-w-3xl mx-auto flex flex-col gap-6">
                {activeThread.messages.map((message) => (
                  <ChatMessageItem
                    key={message.id}
                    message={message}
                    onRegenerate={message.role === 'assistant' ? handleRegenerate : undefined}
                  />
                ))}

                {loading ? (
                  <div className="flex items-center gap-2 text-xs text-on-surface-variant">
                    <Loader2 className="w-4 h-4 animate-spin text-primary" />
                    <span>Contacting backend assistant...</span>
                  </div>
                ) : null}

                {error ? (
                  <div
                    role="alert"
                    className="rounded-md border border-error/40 bg-error-container/30 px-4 py-3 flex items-start justify-between gap-3 text-xs text-error"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-medium">Unable to generate response</p>
                        <p className="text-on-surface-variant mt-0.5">{error}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleRegenerate}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-surface-container border border-outline-variant text-on-surface hover:bg-surface-container-high shrink-0"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Retry</span>
                    </button>
                  </div>
                ) : null}
              </div>
            )}
          </div>

          <ChatComposer
            value={inputValue}
            onChange={setInputValue}
            attachments={attachments}
            onAddAttachments={(files) => setAttachments((prev) => [...prev, ...files])}
            onRemoveAttachment={(id) =>
              setAttachments((prev) => prev.filter((item) => item.id !== id))
            }
            onSubmit={() => void handleSend()}
            disabled={loading}
          />
        </section>
      </div>
    </div>
  );
}
