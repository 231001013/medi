import { useCallback, useState } from 'react';
import ChatWindow from '@/components/ChatWindow';
import { sendMessage, uploadReport } from '@/services/aiService';
import { makeId, validateFile } from '@/services/fileService';
import type { ChatMessage, Conversation, ReportCategory, UploadedReport } from '@/types';

interface ChatbotProps {
  activeConversation: Conversation | null;
  reports: UploadedReport[];
  onConversationUpdated: (conversation: Conversation) => void;
  onReportReady: (report: UploadedReport) => void;
  onNewConversation: () => void;
  onClearConversation: () => void;
}

export default function Chatbot({
  activeConversation,
  reports,
  onConversationUpdated,
  onReportReady,
  onNewConversation,
  onClearConversation,
}: ChatbotProps) {
  const [isTyping, setIsTyping] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleSend = useCallback(
    async (text: string) => {
      if (!activeConversation) return;
      const userMsg: ChatMessage = { id: makeId(), role: 'user', text, time: new Date() };
      const updated: Conversation = {
        ...activeConversation,
        messages: [...activeConversation.messages, userMsg],
        lastMessage: text,
        updatedAt: new Date(),
        title:
          activeConversation.title === 'New Conversation'
            ? text.slice(0, 48)
            : activeConversation.title,
      };
      onConversationUpdated(updated);
      setIsTyping(true);

      const linkedReport = updated.reportId
        ? reports.find((r) => r.id === updated.reportId)
        : undefined;
      const context = linkedReport?.analysis?.reportType;
      const history = updated.messages.map((m) => ({ role: m.role, text: m.text }));

      try {
        const reply = await sendMessage(
          text,
          context,
          updated.reportId,
          history,
          linkedReport?.analysis ?? null
        );
        const aiMsg: ChatMessage = {
          id: makeId(),
          role: 'ai',
          text: reply.text,
          time: new Date(),
          structured: reply.structured,
        };
        onConversationUpdated({
          ...updated,
          messages: [...updated.messages, aiMsg],
          lastMessage: reply.structured?.summary ?? reply.text,
          updatedAt: new Date(),
        });
      } catch (err) {
        const aiMsg: ChatMessage = {
          id: makeId(),
          role: 'ai',
          text:
            err instanceof Error
              ? `Sorry — I could not reach the assistant (${err.message}). Check that the MediGuide API is running on port 8000.`
              : 'Sorry — I could not reach the assistant. Please try again.',
          time: new Date(),
        };
        onConversationUpdated({
          ...updated,
          messages: [...updated.messages, aiMsg],
          lastMessage: aiMsg.text,
          updatedAt: new Date(),
        });
      } finally {
        setIsTyping(false);
      }
    },
    [activeConversation, onConversationUpdated, reports]
  );

  const handleFileAttach = useCallback(
    async (file: File, category: ReportCategory) => {
      const validationError = validateFile(file);
      if (validationError) {
        setUploadError(validationError);
        return;
      }

      setUploadError(null);
      setIsUploading(true);
      try {
        const { id, analysis } = await uploadReport(file, category);
        onReportReady({
          id: id ?? makeId(),
          name: file.name,
          size: file.size,
          type: file.type || file.name.split('.').pop()?.toUpperCase() || 'FILE',
          category,
          uploadedAt: new Date(),
          status: 'analysed',
          analysis,
        });
      } catch (err) {
        setUploadError(
          err instanceof Error ? err.message : 'Upload failed. Is the backend running?'
        );
      } finally {
        setIsUploading(false);
      }
    },
    [onReportReady]
  );

  const messages = activeConversation?.messages ?? [];
  const linkedReport = activeConversation?.reportId
    ? reports.find((r) => r.id === activeConversation.reportId)
    : undefined;

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-slate-50">
      {linkedReport && (
        <div className="shrink-0 border-b border-slate-200 bg-white px-4 py-2.5 sm:px-6">
          <p className="text-xs text-slate-500">
            Discussing report: <span className="font-semibold text-slate-800">{linkedReport.name}</span>
            {' · '}
            <span className="text-teal-600">
              {linkedReport.analysis?.reportType ?? linkedReport.category}
            </span>
          </p>
        </div>
      )}
      {uploadError && (
        <div className="shrink-0 border-b border-rose-200 bg-rose-50 px-4 py-2 text-sm text-rose-700 sm:px-6">
          {uploadError}
        </div>
      )}
      <div className="min-h-0 flex-1">
        <ChatWindow
          messages={messages}
          isTyping={isTyping || isUploading}
          showSuggestions={messages.length === 0 && !isUploading}
          onSend={handleSend}
          onFileAttach={handleFileAttach}
          onNewConversation={onNewConversation}
          onClearConversation={onClearConversation}
        />
      </div>
    </div>
  );
}
