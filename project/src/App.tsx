import { useCallback, useEffect, useState } from 'react';
import { Activity, History, MessageSquarePlus, Trash2 } from 'lucide-react';
import Chatbot from '@/pages/Chatbot';
import ConversationHistory from '@/components/ConversationHistory';
import { isSupabaseConfigured } from '@/lib/supabase';
import { makeId } from '@/services/fileService';
import {
  deleteConversationRemote,
  loadSessionData,
  saveConversation,
  saveReport,
} from '@/services/supabaseStore';
import type { Conversation, UploadedReport } from '@/types';

function createConversation(partial?: Partial<Conversation>): Conversation {
  return {
    id: makeId(),
    title: 'New Conversation',
    lastMessage: '',
    updatedAt: new Date(),
    messages: [],
    ...partial,
  };
}

function persistConversation(conversation: Conversation) {
  void saveConversation(conversation).catch((err) => {
    console.error('Failed to save conversation to Supabase', err);
  });
}

function persistReport(report: UploadedReport) {
  void saveReport(report).catch((err) => {
    console.error('Failed to save report to Supabase', err);
  });
}

export default function App() {
  const [reports, setReports] = useState<UploadedReport[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>(() => [createConversation()]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    let cancelled = false;
    loadSessionData()
      .then((data) => {
        if (cancelled || !data) return;
        if (data.reports.length > 0) setReports(data.reports);
        if (data.conversations.length > 0) {
          setConversations(data.conversations);
          setActiveConversationId(data.conversations[0].id);
        }
      })
      .catch((err) => {
        console.error('Failed to load Supabase session data', err);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!activeConversationId && conversations[0]) {
      setActiveConversationId(conversations[0].id);
    }
  }, [activeConversationId, conversations]);

  const activeConversation = conversations.find((c) => c.id === activeConversationId) ?? null;

  const handleConversationUpdated = useCallback((updated: Conversation) => {
    setConversations((prev) =>
      prev
        .map((c) => (c.id === updated.id ? updated : c))
        .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
    );
    persistConversation(updated);
  }, []);

  const handleReportReady = useCallback((report: UploadedReport) => {
    setReports((prev) => [report, ...prev]);
    persistReport(report);

    const id = makeId();
    const convo: Conversation = {
      id,
      title: `Discussion: ${report.name}`,
      lastMessage: report.analysis?.summary?.slice(0, 80) ?? '',
      updatedAt: new Date(),
      reportId: report.id,
      messages: [
        {
          id: makeId(),
          role: 'ai',
          text: `I've analysed your ${report.category.toLowerCase()} report (${report.name}). Ask me anything about it — for example "What does my report indicate?" or "Which values are outside the normal range?"`,
          time: new Date(),
          structured: report.analysis
            ? {
                summary: report.analysis.summary,
                findings: report.analysis.findings.map((f) => ({
                  label: f.name,
                  value: f.value,
                  badge:
                    f.status === 'high'
                      ? 'Above range'
                      : f.status === 'low'
                        ? 'Below range'
                        : f.status === 'attention'
                          ? 'Note'
                          : undefined,
                  badgeTone:
                    f.status === 'high' || f.status === 'low'
                      ? ('warn' as const)
                      : f.status === 'attention'
                        ? ('warn' as const)
                        : ('good' as const),
                })),
                normalResults: report.analysis.normalResults,
                toDiscuss: report.analysis.toDiscuss,
                terminology: report.analysis.terminology,
                nextSteps: report.analysis.nextSteps,
              }
            : undefined,
        },
      ],
    };
    setConversations((prev) => [convo, ...prev]);
    setActiveConversationId(id);
    persistConversation(convo);
  }, []);

  const handleNewConversation = useCallback(() => {
    const fresh = createConversation();
    setConversations((prev) => [fresh, ...prev]);
    setActiveConversationId(fresh.id);
    setHistoryOpen(false);
    persistConversation(fresh);
  }, []);

  const handleClearConversation = useCallback(() => {
    if (!activeConversationId) return;
    setConversations((prev) => {
      const next = prev.map((c) =>
        c.id === activeConversationId
          ? {
              ...c,
              messages: [],
              lastMessage: '',
              title: 'New Conversation',
              updatedAt: new Date(),
              reportId: undefined,
            }
          : c
      );
      const cleared = next.find((c) => c.id === activeConversationId);
      if (cleared) persistConversation(cleared);
      return next;
    });
  }, [activeConversationId]);

  const handleDeleteConversation = useCallback(
    (id: string) => {
      void deleteConversationRemote(id).catch((err) => {
        console.error('Failed to delete conversation in Supabase', err);
      });
      setConversations((prev) => {
        const next = prev.filter((c) => c.id !== id);
        if (next.length === 0) {
          const fresh = createConversation();
          setActiveConversationId(fresh.id);
          persistConversation(fresh);
          return [fresh];
        }
        if (id === activeConversationId) {
          setActiveConversationId(next[0].id);
        }
        return next;
      });
    },
    [activeConversationId]
  );

  return (
    <div className="flex h-screen flex-col bg-slate-50">
      <header className="shrink-0 border-b border-slate-200 bg-white">
        <div className="flex items-center gap-3 px-4 py-3 sm:px-6">
          <button
            onClick={() => setHistoryOpen(true)}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Open conversation history"
            type="button"
          >
            <History className="h-5 w-5" />
          </button>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 shadow-md shadow-teal-600/20">
            <Activity className="h-5 w-5 text-white" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-bold text-slate-900">MediGuide AI</h1>
            <p className="truncate text-xs text-slate-500">
              {activeConversation?.title || 'Ask about your medical report in simple words'}
            </p>
          </div>
          <button
            onClick={handleNewConversation}
            className="btn-secondary !px-3 !py-2 text-xs sm:text-sm"
            type="button"
          >
            <MessageSquarePlus className="h-4 w-4" />
            <span className="hidden sm:inline">New chat</span>
          </button>
          <button
            onClick={handleClearConversation}
            className="rounded-xl border border-slate-200 p-2.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
            type="button"
            aria-label="Clear conversation"
            title="Clear conversation"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <ConversationHistory
          conversations={conversations}
          activeId={activeConversationId}
          open={historyOpen}
          onClose={() => setHistoryOpen(false)}
          onOpen={(c) => setActiveConversationId(c.id)}
          onDelete={handleDeleteConversation}
          onNew={handleNewConversation}
        />

        <main className="flex min-h-0 min-w-0 flex-1 flex-col">
          <Chatbot
            activeConversation={activeConversation}
            reports={reports}
            onConversationUpdated={handleConversationUpdated}
            onReportReady={handleReportReady}
            onNewConversation={handleNewConversation}
            onClearConversation={handleClearConversation}
          />
        </main>
      </div>
    </div>
  );
}
