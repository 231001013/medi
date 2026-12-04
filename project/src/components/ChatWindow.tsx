import { useEffect, useRef, useState } from 'react';
import { Send, Paperclip, RotateCcw, Trash2, Bot, Loader2 } from 'lucide-react';
import ChatMessage from './ChatMessage';
import SuggestedQuestions from './SuggestedQuestions';
import { CATEGORIES } from '@/services/fileService';
import type { ChatMessage as ChatMessageType, ReportCategory } from '@/types';

interface ChatWindowProps {
  messages: ChatMessageType[];
  isTyping: boolean;
  showSuggestions: boolean;
  onSend: (text: string) => void;
  onFileAttach: (file: File, category: ReportCategory) => void;
  onNewConversation: () => void;
  onClearConversation: () => void;
}

export default function ChatWindow({
  messages,
  isTyping,
  showSuggestions,
  onSend,
  onFileAttach,
  onNewConversation,
  onClearConversation,
}: ChatWindowProps) {
  const [input, setInput] = useState('');
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [category, setCategory] = useState<ReportCategory>('Blood Test');
  const fileRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const submit = () => {
    if (pendingFile) {
      onFileAttach(pendingFile, category);
      setPendingFile(null);
      setInput('');
      if (fileRef.current) fileRef.current.value = '';
      return;
    }
    if (!input.trim()) return;
    onSend(input.trim());
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit();
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
        <div className="mx-auto max-w-3xl space-y-5">
          {messages.length === 0 && (
            <div className="flex flex-col items-center py-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-teal-100 bg-teal-50">
                <Bot className="h-7 w-7 text-teal-600" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-slate-900">MediGuide Chat</h3>
              <p className="mt-1 max-w-md text-sm text-slate-500">
                Attach a medical report or ask a question. MediGuide AI explains results in simple,
                everyday language.
              </p>
            </div>
          )}

          {messages.map((m) => (
            <ChatMessage key={m.id} role={m.role} text={m.text} structured={m.structured} />
          ))}

          {isTyping && (
            <div className="flex justify-start">
              <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-md border border-slate-200 bg-white px-4 py-3.5 shadow-sm">
                <span className="typing-dot h-2 w-2 rounded-full bg-teal-500" />
                <span className="typing-dot h-2 w-2 rounded-full bg-teal-500" />
                <span className="typing-dot h-2 w-2 rounded-full bg-teal-500" />
              </div>
            </div>
          )}

          {showSuggestions && !isTyping && (
            <SuggestedQuestions onQuestionClick={(q) => onSend(q)} />
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      <div className="border-t border-slate-200 bg-white px-4 py-4 sm:px-6">
        <div className="mx-auto max-w-3xl">
          {pendingFile && (
            <div className="mb-3 space-y-2 rounded-xl border border-sky-100 bg-sky-50 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-xs font-medium text-sky-800">
                  Ready to analyse: {pendingFile.name}
                </p>
                <button
                  onClick={() => {
                    setPendingFile(null);
                    if (fileRef.current) fileRef.current.value = '';
                  }}
                  className="text-sky-600 hover:text-sky-800"
                  aria-label="Remove attachment"
                  type="button"
                >
                  ×
                </button>
              </div>
              <label className="block text-[11px] font-medium text-sky-900">
                Report category
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ReportCategory)}
                  className="input-field mt-1 !py-2 text-sm"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
          <div className="flex items-end gap-2">
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                setPendingFile(f);
              }}
            />
            <button
              onClick={() => fileRef.current?.click()}
              className="rounded-xl border border-slate-200 p-3 text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700"
              aria-label="Attach a file"
              title="Attach a report"
              type="button"
              disabled={isTyping}
            >
              <Paperclip className="h-5 w-5" />
            </button>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              placeholder={
                pendingFile
                  ? 'Press send to analyse this report…'
                  : 'Ask about your report… e.g. “What does my blood report indicate?”'
              }
              className="input-field max-h-32 min-h-[46px] flex-1 resize-none py-3"
              disabled={isTyping}
            />
            <button
              onClick={submit}
              disabled={isTyping || (!input.trim() && !pendingFile)}
              className="btn-primary !p-3"
              aria-label="Send message"
              type="button"
            >
              {isTyping ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
            </button>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>MediGuide AI explains — it never diagnoses or prescribes.</span>
            <div className="flex gap-2">
              <button
                onClick={onNewConversation}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                type="button"
              >
                <RotateCcw className="h-3.5 w-3.5" /> New conversation
              </button>
              <button
                onClick={onClearConversation}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-medium text-rose-500 hover:bg-rose-50"
                type="button"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear conversation
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
