import { History, MessageSquare, MessageSquarePlus, Trash2, X } from 'lucide-react';
import { formatDateTime } from '@/services/fileService';
import type { Conversation } from '@/types';

interface ConversationHistoryProps {
  conversations: Conversation[];
  activeId: string | null;
  open: boolean;
  onClose: () => void;
  onOpen: (conversation: Conversation) => void;
  onDelete: (id: string) => void;
  onNew: () => void;
}

export default function ConversationHistory({
  conversations,
  activeId,
  open,
  onClose,
  onOpen,
  onDelete,
  onNew,
}: ConversationHistoryProps) {
  const sorted = conversations
    .slice()
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

  const panel = (
    <div className="flex h-full flex-col border-r border-slate-200 bg-white">
      <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-4">
        <History className="h-4 w-4 text-teal-600" />
        <h2 className="flex-1 text-sm font-bold text-slate-900">Conversation history</h2>
        <button
          onClick={onClose}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden"
          aria-label="Close history"
          type="button"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="border-b border-slate-100 p-3">
        <button onClick={onNew} className="btn-primary w-full !py-2.5 text-sm" type="button">
          <MessageSquarePlus className="h-4 w-4" />
          New conversation
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {sorted.length === 0 ? (
          <div className="px-3 py-10 text-center">
            <MessageSquare className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-xs font-semibold text-slate-600">No conversations yet</p>
            <p className="mt-1 text-[11px] text-slate-400">Start chatting and sessions appear here.</p>
          </div>
        ) : (
          <ul className="space-y-1">
            {sorted.map((c) => {
              const active = c.id === activeId;
              return (
                <li key={c.id}>
                  <div
                    className={`group flex items-start gap-2 rounded-xl px-2.5 py-2.5 transition-colors ${
                      active ? 'bg-teal-50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <button
                      onClick={() => {
                        onOpen(c);
                        onClose();
                      }}
                      className="min-w-0 flex-1 text-left"
                      type="button"
                    >
                      <p
                        className={`truncate text-sm font-semibold ${
                          active ? 'text-teal-800' : 'text-slate-800'
                        }`}
                      >
                        {c.title || 'New Conversation'}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {c.lastMessage || 'No messages yet'}
                      </p>
                      <p className="mt-1 text-[10px] text-slate-400">{formatDateTime(c.updatedAt)}</p>
                    </button>
                    <button
                      onClick={() => onDelete(c.id)}
                      className="shrink-0 rounded-lg p-1.5 text-slate-300 opacity-100 transition-colors hover:bg-rose-50 hover:text-rose-500 sm:opacity-0 sm:group-hover:opacity-100"
                      aria-label={`Delete ${c.title}`}
                      title="Delete conversation"
                      type="button"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <p className="border-t border-slate-100 px-4 py-3 text-[10px] leading-relaxed text-slate-400">
        History is kept for this session only and clears when you refresh the page.
      </p>
    </div>
  );

  return (
    <>
      <aside className="hidden w-72 shrink-0 lg:block">{panel}</aside>

      <div
        className={`fixed inset-0 z-40 bg-slate-900/40 transition-opacity lg:hidden ${
          open ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
      />
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 transition-transform duration-200 lg:hidden ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {panel}
      </aside>
    </>
  );
}
