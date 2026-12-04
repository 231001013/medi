import { getOrCreateSessionId, getSupabase, isSupabaseConfigured } from '@/lib/supabase';
import type { ChatMessage, Conversation, ReportAnalysis, UploadedReport } from '@/types';

function toIso(value: Date | string | undefined): string {
  if (!value) return new Date().toISOString();
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function mapReport(row: Record<string, unknown>): UploadedReport {
  return {
    id: String(row.id),
    name: String(row.name),
    size: Number(row.size ?? 0),
    type: String(row.type ?? ''),
    category: row.category as UploadedReport['category'],
    uploadedAt: new Date(String(row.uploaded_at)),
    status: (row.status as UploadedReport['status']) ?? 'analysed',
    analysis: (row.analysis as ReportAnalysis | null) ?? undefined,
  };
}

function mapMessage(raw: Record<string, unknown>): ChatMessage {
  return {
    id: String(raw.id),
    role: raw.role as ChatMessage['role'],
    text: String(raw.text ?? ''),
    time: new Date(String(raw.time)),
    structured: raw.structured as ChatMessage['structured'],
  };
}

function mapConversation(row: Record<string, unknown>): Conversation {
  const messagesRaw = Array.isArray(row.messages) ? row.messages : [];
  return {
    id: String(row.id),
    title: String(row.title ?? 'New Conversation'),
    lastMessage: String(row.last_message ?? ''),
    updatedAt: new Date(String(row.updated_at)),
    reportId: row.report_id ? String(row.report_id) : undefined,
    messages: messagesRaw.map((m) => mapMessage(m as Record<string, unknown>)),
  };
}

export async function loadSessionData(): Promise<{
  reports: UploadedReport[];
  conversations: Conversation[];
} | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = getSupabase();
  if (!supabase) return null;

  const sessionId = getOrCreateSessionId();

  const [reportsRes, convosRes] = await Promise.all([
    supabase
      .from('reports')
      .select('*')
      .eq('session_id', sessionId)
      .order('uploaded_at', { ascending: false }),
    supabase
      .from('conversations')
      .select('*')
      .eq('session_id', sessionId)
      .order('updated_at', { ascending: false }),
  ]);

  if (reportsRes.error) throw reportsRes.error;
  if (convosRes.error) throw convosRes.error;

  return {
    reports: (reportsRes.data ?? []).map((row) => mapReport(row as Record<string, unknown>)),
    conversations: (convosRes.data ?? []).map((row) =>
      mapConversation(row as Record<string, unknown>)
    ),
  };
}

export async function saveReport(report: UploadedReport): Promise<void> {
  if (!isSupabaseConfigured) return;
  const supabase = getSupabase();
  if (!supabase) return;

  const { error } = await supabase.from('reports').upsert(
    {
      id: report.id,
      session_id: getOrCreateSessionId(),
      name: report.name,
      size: report.size,
      type: report.type,
      category: report.category,
      uploaded_at: toIso(report.uploadedAt),
      status: report.status,
      analysis: report.analysis ?? null,
    },
    { onConflict: 'id' }
  );

  if (error) throw error;
}

export async function saveConversation(conversation: Conversation): Promise<void> {
  if (!isSupabaseConfigured) return;
  const supabase = getSupabase();
  if (!supabase) return;

  const { error } = await supabase.from('conversations').upsert(
    {
      id: conversation.id,
      session_id: getOrCreateSessionId(),
      title: conversation.title,
      last_message: conversation.lastMessage,
      updated_at: toIso(conversation.updatedAt),
      report_id: conversation.reportId ?? null,
      messages: conversation.messages.map((m) => ({
        id: m.id,
        role: m.role,
        text: m.text,
        time: toIso(m.time),
        structured: m.structured ?? null,
      })),
    },
    { onConflict: 'id' }
  );

  if (error) throw error;
}

export async function deleteConversationRemote(id: string): Promise<void> {
  if (!isSupabaseConfigured) return;
  const supabase = getSupabase();
  if (!supabase) return;

  const { error } = await supabase
    .from('conversations')
    .delete()
    .eq('id', id)
    .eq('session_id', getOrCreateSessionId());

  if (error) throw error;
}
