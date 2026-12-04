import { History, MessageSquare, Trash2, Plus } from 'lucide-react';
import { formatDateTime } from '@/services/fileService';
import type { Conversation } from '@/types';

interface ChatHistoryProps {
  conversations: Conversation[];
  activeId: string | null;
  onOpen: (conversation: Conversation) => void;
  onDelete: (id: string) => void;
  onNew: () => void;
}

export default function ChatHistory({
  conversations, activeId, onOpen, onDelete, onNew,
}: ChatHistoryProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Chat History</h1>
          <p className="mt-1 text-sm text-slate-500">
            Conversations from this session, kept in temporary memory only.
          </p>
        </div>
        <button onClick={onNew} className="btn-primary">
          <Plus className="h-4 w-4" /> New conversation
        </button>
      </div>

      {conversations.length === 0 ? (
        <div className="card flex flex-col items-center py-16 text-center">
          <History className="h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-700">No conversations yet</p>
          <p className="mt-1 text-sm text-slate-500">Start chatting and your sessions will appear here.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {conversations
            .slice()
            .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
            .map((c) => (
              <div
                key={c.id}
                className={`card p-5 transition-shadow hover:shadow-md ${
                  c.id === activeId ? 'ring-2 ring-teal-500/40' : ''
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 border border-teal-100">
                    <MessageSquare className="h-5 w-5 text-teal-600" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">{c.title}</p>
                    <p className="mt-0.5 truncate text-sm text-slate-500">{c.lastMessage || 'No messages yet'}</p>
                    <p className="mt-1 text-xs text-slate-400">{formatDateTime(c.updatedAt)}</p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      onClick={() => onOpen(c)}
                      className="rounded-lg px-3 py-1.5 text-xs font-semibold text-teal-600 transition-colors hover:bg-teal-50"
                    >
                      Open
                    </button>
                    <button
                      onClick={() => onDelete(c.id)}
                      className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-500"
                      aria-label={`Delete ${c.title}`}
                      title="Delete conversation"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
