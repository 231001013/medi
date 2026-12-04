import { FileText, MessagesSquare, BarChart3, Upload, MessageSquarePlus, ShieldAlert, Sparkles } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import FileUpload from '@/components/FileUpload';
import type { UploadedReport } from '@/types';

interface DashboardProps {
  reports: UploadedReport[];
  activeConversations: number;
  onNavigate: (page: 'chat' | 'reports' | 'history') => void;
  onReportReady: (report: UploadedReport) => void;
}

const SUMMARY_CARDS: { label: string; icon: LucideIcon; tone: string }[] = [
  { label: 'Reports Uploaded', icon: FileText, tone: 'bg-sky-50 text-sky-600 border-sky-100' },
  { label: 'Active Conversations', icon: MessagesSquare, tone: 'bg-teal-50 text-teal-600 border-teal-100' },
  { label: 'Reports Analysed', icon: BarChart3, tone: 'bg-emerald-50 text-emerald-600 border-emerald-100' },
];

export default function Dashboard({
  reports, activeConversations, onNavigate, onReportReady,
}: DashboardProps) {
  const analysed = reports.filter((r) => r.status === 'analysed').length;
  const values = [reports.length, activeConversations, analysed];

  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          Hello! Welcome to MediGuide AI
        </h1>
        <p className="mt-2 max-w-2xl text-sm sm:text-base text-slate-500">
          Understand your medical reports with simple AI-powered explanations.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        {SUMMARY_CARDS.map(({ label, icon: Icon, tone }, i) => (
          <div key={label} className="card flex items-center gap-4 p-5 transition-shadow hover:shadow-md">
            <div className={`flex h-12 w-12 items-center justify-center rounded-xl border ${tone}`}>
              <Icon className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-slate-900">{values[i]}</p>
              <p className="text-xs font-medium text-slate-500">{label}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <div className="card p-5 sm:p-6">
            <div className="mb-4 flex items-center gap-2">
              <Upload className="h-5 w-5 text-teal-600" />
              <h3 className="text-base font-bold text-slate-900">Upload a medical report</h3>
            </div>
            <FileUpload
              onReportReady={onReportReady}
              onGoToChat={() => onNavigate('chat')}
            />
          </div>
        </div>

        <div className="space-y-4 lg:col-span-2">
          <div className="card p-5">
            <div className="mb-3 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-teal-600" />
              <h3 className="text-base font-bold text-slate-900">Quick actions</h3>
            </div>
            <div className="space-y-2">
              <button
                onClick={() => onNavigate('chat')}
                className="flex w-full items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-teal-50 hover:text-teal-700"
              >
                <MessageSquarePlus className="h-4 w-4 text-teal-600" />
                Start a new conversation
              </button>
              <button
                onClick={() => onNavigate('reports')}
                className="flex w-full items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-teal-50 hover:text-teal-700"
              >
                <FileText className="h-4 w-4 text-teal-600" />
                View my reports
              </button>
              <button
                onClick={() => onNavigate('history')}
                className="flex w-full items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-teal-50 hover:text-teal-700"
              >
                <BarChart3 className="h-4 w-4 text-teal-600" />
                Browse chat history
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-amber-600" />
              <h3 className="text-base font-bold text-amber-900">Important safety note</h3>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-amber-800">
              MediGuide AI explains your reports in simple words, but it never diagnoses conditions or
              suggests medicines. Reference ranges vary between laboratories. Always discuss results
              with your doctor. In an emergency, call your local emergency number immediately.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
