import { useCallback, useEffect, useRef, useState } from 'react';
import { UploadCloud, FileText, Image as ImageIcon, X, Loader2, CheckCircle2, Eye } from 'lucide-react';
import { CATEGORIES, formatFileSize, getFileKind, validateFile } from '@/services/fileService';
import { uploadReport } from '@/services/aiService';
import type { ReportCategory, UploadedReport } from '@/types';

interface FileUploadProps {
  onReportReady: (report: UploadedReport) => void;
  onGoToChat: () => void;
}

export default function FileUpload({ onReportReady, onGoToChat }: FileUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [category, setCategory] = useState<ReportCategory>('Blood Test');
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<'idle' | 'uploading' | 'analysing' | 'done'>('idle');
  const [analysis, setAnalysis] = useState<UploadedReport['analysis'] | null>(null);
  const dragCounter = useRef(0);

  const accept = useCallback((f: File) => {
    const err = validateFile(f);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setFile(f);
    setAnalysis(null);
    setPhase('idle');
    setPreviewUrl(getFileKind(f.name) === 'image' ? URL.createObjectURL(f) : null);
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    dragCounter.current = 0;
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) accept(dropped);
  };

  const handleAnalyse = async () => {
    if (!file) return;
    setError(null);
    setPhase('uploading');
    setProgress(0);

    // Simulated upload progress animation while the API request runs
    const interval = window.setInterval(() => {
      setProgress((p) => {
        if (p >= 90) return 90;
        return p + Math.random() * 18 + 8;
      });
    }, 180);

    try {
      const uploadPromise = uploadReport(file, category);
      await new Promise((r) => setTimeout(r, 800));
      window.clearInterval(interval);
      setProgress(100);
      setPhase('analysing');

      const { id, analysis: result } = await uploadPromise;
      setAnalysis(result);
      setPhase('done');

      onReportReady({
        id: id ?? Math.random().toString(36).slice(2) + Date.now().toString(36),
        name: file.name,
        size: file.size,
        type: file.type || file.name.split('.').pop()?.toUpperCase() || 'FILE',
        category,
        uploadedAt: new Date(),
        status: 'analysed',
        previewUrl: previewUrl ?? undefined,
        analysis: result,
      });
    } catch (err) {
      window.clearInterval(interval);
      setPhase('idle');
      setProgress(0);
      setError(err instanceof Error ? err.message : 'Upload failed. Is the backend running?');
    }
  };

  const reset = () => {
    setFile(null);
    setPreviewUrl(null);
    setError(null);
    setProgress(0);
    setPhase('idle');
    setAnalysis(null);
  };

  return (
    <div className="space-y-5">
      <div
        onDragOver={(e) => e.preventDefault()}
        onDragEnter={(e) => {
          e.preventDefault();
          dragCounter.current += 1;
        }}
        onDragLeave={() => {
          dragCounter.current = Math.max(0, dragCounter.current - 1);
        }}
        onDrop={handleDrop}
        className={`rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
          dragCounter.current > 0
            ? 'border-teal-500 bg-teal-50'
            : 'border-slate-300 bg-white hover:border-teal-400 hover:bg-teal-50/50'
        }`}
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 border border-teal-100">
          <UploadCloud className="h-7 w-7 text-teal-600" />
        </div>
        <p className="mt-4 text-sm font-semibold text-slate-800">
          Drag &amp; drop your medical report here
        </p>
        <p className="mt-1 text-xs text-slate-500">PDF, PNG, JPG or JPEG · up to 10 MB</p>
        <label className="btn-secondary mt-4 cursor-pointer">
          Browse files
          <input
            type="file"
            accept=".pdf,.png,.jpg,.jpeg"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) accept(f);
              e.target.value = '';
            }}
          />
        </label>
      </div>

      {error && (
        <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
          {error}
        </p>
      )}

      {file && (
        <div className="card p-4 animate-fade-in-up">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 border border-sky-100">
              {getFileKind(file.name) === 'pdf' ? (
                <FileText className="h-5 w-5 text-sky-600" />
              ) : (
                <ImageIcon className="h-5 w-5 text-sky-600" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900">{file.name}</p>
              <p className="text-xs text-slate-500">{formatFileSize(file.size)}</p>

              <div className="mt-3">
                <label className="text-xs font-medium text-slate-600">Report category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ReportCategory)}
                  className="input-field mt-1 !py-2"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              {phase === 'uploading' && (
                <div className="mt-3">
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-teal-500 transition-all duration-200"
                      style={{ width: `${Math.min(100, progress)}%` }}
                    />
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                    <Loader2 className="h-3 w-3 animate-spin" /> Uploading… {Math.min(100, Math.round(progress))}%
                  </p>
                </div>
              )}

              {phase === 'analysing' && (
                <p className="mt-3 flex items-center gap-2 text-sm font-medium text-teal-700">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analysing your report with AI…
                </p>
              )}
            </div>

            <button
              onClick={reset}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-500"
              aria-label="Remove file"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {previewUrl && (
            <div className="mt-4 border border-slate-100 rounded-xl overflow-hidden bg-slate-50">
              <img src={previewUrl} alt={`Preview of ${file.name}`} className="max-h-64 w-full object-contain" />
            </div>
          )}

          {phase === 'done' && analysis && (
            <div className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50 p-4 animate-fade-in-up">
              <p className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4" /> Analysis complete — {analysis.reportType}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-emerald-900">{analysis.summary}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button onClick={onGoToChat} className="btn-primary !py-2 !text-xs">
                  <Eye className="h-4 w-4" /> Discuss this report in chat
                </button>
              </div>
            </div>
          )}

          <div className="mt-4 flex justify-end">
            <button
              onClick={handleAnalyse}
              disabled={phase === 'uploading' || phase === 'analysing'}
              className="btn-primary"
            >
              {phase === 'uploading' || phase === 'analysing' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Working…
                </>
              ) : (
                'Analyse My Report'
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
