import { useState } from 'react';
import { FileText, X, MessageSquarePlus } from 'lucide-react';
import ReportCard from '@/components/ReportCard';
import type { UploadedReport } from '@/types';

interface MyReportsProps {
  reports: UploadedReport[];
  onDelete: (id: string) => void;
  onDiscuss: (report: UploadedReport) => void;
}

export default function MyReports({ reports, onDelete, onDiscuss }: MyReportsProps) {
  const [viewing, setViewing] = useState<UploadedReport | null>(null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">My Reports</h1>
        <p className="mt-1 text-sm text-slate-500">
          Reports uploaded during this session. They are kept in temporary memory only and disappear
          when you refresh the page.
        </p>
      </div>

      {reports.length === 0 ? (
        <div className="card flex flex-col items-center py-16 text-center">
          <FileText className="h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-700">No reports uploaded yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Go to the Dashboard to upload your first medical report.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map((r) => (
            <ReportCard
              key={r.id}
              report={r}
              onView={setViewing}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}

      {viewing && viewing.analysis && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setViewing(null)} />
          <div className="relative max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl animate-fade-in-up">
            <button
              onClick={() => setViewing(null)}
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-lg font-bold text-slate-900">{viewing.name}</h3>
            <p className="text-xs text-slate-500">
              {viewing.category} · AI analysis of extracted findings
            </p>
            <div className="mt-4 space-y-4 text-sm">
              <div>
                <p className="font-bold text-slate-800">Overall Summary</p>
                <p className="mt-1 leading-relaxed text-slate-600">{viewing.analysis.summary}</p>
              </div>
              <div>
                <p className="font-bold text-slate-800">Important Findings</p>
                <div className="mt-2 overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Test</th>
                        <th className="px-3 py-2 font-semibold">Your value</th>
                        <th className="px-3 py-2 font-semibold">Reference range</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {viewing.analysis.findings.map((f, i) => (
                        <tr key={i}>
                          <td className="px-3 py-2 font-medium text-slate-700">{f.name}</td>
                          <td className="px-3 py-2 text-slate-700">{f.value}</td>
                          <td className="px-3 py-2 text-slate-500">{f.range}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <div>
                <p className="font-bold text-slate-800">Values to Discuss with Your Doctor</p>
                {viewing.analysis.toDiscuss.length ? (
                  <ul className="mt-1 list-inside list-disc text-slate-600">
                    {viewing.analysis.toDiscuss.map((d, i) => <li key={i}>{d}</li>)}
                  </ul>
                ) : (
                  <p className="mt-1 text-slate-600">Nothing flagged — everything falls within the ranges shown.</p>
                )}
              </div>
              <p className="border-t border-slate-100 pt-3 text-xs text-slate-400">
                Reference ranges vary between laboratories. This explanation is not a diagnosis —
                please consult your doctor.
              </p>
              <button
                onClick={() => {
                  onDiscuss(viewing);
                  setViewing(null);
                }}
                className="btn-primary w-full"
              >
                <MessageSquarePlus className="h-4 w-4" /> Discuss this report in chat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
