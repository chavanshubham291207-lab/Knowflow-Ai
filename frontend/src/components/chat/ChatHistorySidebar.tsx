import { useState } from 'react';
import { MessageSquare, Plus, Search, X } from 'lucide-react';
import { ChatThread } from '../../types/chat';

interface ChatHistorySidebarProps {
  threads: ChatThread[];
  activeThreadId: string | null;
  onSelectThread: (threadId: string) => void;
  onNewThread: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function ChatHistorySidebar({
  threads,
  activeThreadId,
  onSelectThread,
  onNewThread,
  mobileOpen,
  onCloseMobile,
}: ChatHistorySidebarProps) {
  const [query, setQuery] = useState('');

  const filteredThreads = threads.filter((thread) =>
    thread.title.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <aside
      aria-label="Chat History"
      className={`${
        mobileOpen ? 'fixed inset-y-0 left-0 z-40 flex w-72' : 'hidden'
      } md:static md:flex md:w-[270px] shrink-0 flex-col justify-between bg-surface-container-low border-r border-outline-variant p-4 gap-4`}
    >
      <div className="flex flex-col gap-4 min-h-0">
        <div className="flex items-center justify-between md:hidden">
          <span className="text-xs font-medium uppercase tracking-wider text-on-surface-variant">
            Chat History
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-1 rounded text-on-surface-variant hover:text-on-surface"
            aria-label="Close history"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            onNewThread();
            onCloseMobile();
          }}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-primary-container text-on-primary-container text-sm font-medium hover:opacity-90 transition-opacity"
        >
          <Plus className="w-4 h-4" />
          <span>New Conversation</span>
        </button>

        <div className="relative">
          <Search
            className="w-4 h-4 text-outline absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search conversations..."
            aria-label="Search conversations"
            className="w-full rounded bg-surface-container border border-outline-variant pl-9 pr-3 py-2 text-xs text-on-surface placeholder:text-outline focus:border-primary focus:outline-none"
          />
        </div>

        <div className="flex-1 overflow-y-auto space-y-1">
          <p className="text-[11px] font-medium uppercase tracking-wider text-outline px-2 py-1">
            Conversations
          </p>
          {filteredThreads.length === 0 ? (
            <p className="text-xs text-on-surface-variant px-2 py-3">
              No conversations yet. Start a new thread to begin.
            </p>
          ) : (
            filteredThreads.map((thread) => {
              const isActive = thread.id === activeThreadId;
              return (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => {
                    onSelectThread(thread.id);
                    onCloseMobile();
                  }}
                  className={`w-full text-left flex items-start gap-2.5 px-3 py-2.5 rounded transition-colors ${
                    isActive
                      ? 'bg-surface-container-high border border-outline-variant text-on-surface'
                      : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                  }`}
                >
                  <MessageSquare className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium truncate">{thread.title}</p>
                    <p className="text-[11px] text-outline truncate mt-0.5">
                      {thread.messages.length} messages · {thread.updatedAt}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      <div className="pt-3 border-t border-outline-variant">
        <p className="text-[11px] text-on-surface-variant">
          History persistence pending backend integration
        </p>
      </div>
    </aside>
  );
}
