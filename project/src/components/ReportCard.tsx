import { FileText, Image as ImageIcon, Trash2, Eye, CheckCircle2, Clock } from 'lucide-react';
import { formatFileSize, formatDateTime, getFileKind } from '@/services/fileService';
import type { UploadedReport } from '@/types';

interface ReportCardProps {
  report: UploadedReport;
  onView: (report: UploadedReport) => void;
  onDelete: (id: string) => void;
}

export default function ReportCard({ report, onView, onDelete }: ReportCardProps) {
  const isPdf = getFileKind(report.name) === 'pdf';
  return (
    <div className="card p-5 transition-shadow hover:shadow-md">
      <div className="flex items-start gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 border border-sky-100">
          {isPdf ? (
            <FileText className="h-5 w-5 text-sky-600" />
          ) : (
            <ImageIcon className="h-5 w-5 text-sky-600" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-900">{report.name}</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
              {report.category}
            </span>
            <span>{formatFileSize(report.size)}</span>
            <span>{formatDateTime(report.uploadedAt)}</span>
          </div>
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium">
            {report.status === 'analysed' ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" /> Analysed
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-amber-600">
                <Clock className="h-3.5 w-3.5" /> Pending analysis
              </span>
            )}
          </p>
        </div>
        <div className="flex shrink-0 gap-1">
          <button
            onClick={() => onView(report)}
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-teal-50 hover:text-teal-600"
            aria-label="View report analysis"
            title="View report"
          >
            <Eye className="h-4.5 w-4.5 h-[18px] w-[18px]" />
          </button>
          <button
            onClick={() => onDelete(report.id)}
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-500"
            aria-label="Delete report"
            title="Delete report"
          >
            <Trash2 className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>
    </div>
  );
}
