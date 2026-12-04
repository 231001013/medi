import type { Finding, ReportAnalysis, StructuredAIResponse } from '@/types';

export interface AnalysisResultPayload {
  id?: string;
  analysis: ReportAnalysis;
}

export interface AIReplyPayload {
  text: string;
  structured?: StructuredAIResponse;
}

export interface AIHistoryPayload {
  history: { role: string; text: string }[];
}

export interface ReportSummaryPayload {
  summary: ReportAnalysis | null;
}

// ---------------------------------------------------------------------------
// Configurable endpoints — Python FastAPI backend
// ---------------------------------------------------------------------------
export const API_CONFIG = {
  // Prefer same-origin `/api/v1` (Vite proxies to FastAPI). Override with absolute URL if needed.
  baseUrl: import.meta.env.VITE_API_BASE_URL ?? '/api/v1',
  endpoints: {
    uploadReport: '/reports/upload',
    analyseReport: '/reports/analyse',
    sendMessage: '/chat/message',
    reportSummary: '/reports/summary',
    listReports: '/reports',
  },
};

function apiUrl(path: string, query?: Record<string, string>): string {
  const base = API_CONFIG.baseUrl.replace(/\/$/, '');
  const urlPath = `${base}${path}`;
  if (!query || Object.keys(query).length === 0) return urlPath;
  const params = new URLSearchParams(query);
  return `${urlPath}?${params.toString()}`;
}

async function parseError(res: Response): Promise<string> {
  try {
    const body = await res.json();
    if (typeof body?.detail === 'string') return body.detail;
    if (Array.isArray(body?.detail)) {
      return body.detail.map((d: { msg?: string }) => d.msg ?? JSON.stringify(d)).join('; ');
    }
    return body?.message ?? res.statusText;
  } catch {
    return res.statusText || 'Request failed';
  }
}

export async function uploadReport(file: File, category: string): Promise<AnalysisResultPayload> {
  const form = new FormData();
  form.append('file', file);
  form.append('category', category);

  const res = await fetch(apiUrl(API_CONFIG.endpoints.uploadReport), {
    method: 'POST',
    body: form,
  });

  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return res.json();
}

export async function analyseReport(file: File, category: string): Promise<AnalysisResultPayload> {
  const form = new FormData();
  form.append('file', file);
  form.append('category', category);

  const res = await fetch(apiUrl(API_CONFIG.endpoints.analyseReport), {
    method: 'POST',
    body: form,
  });

  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return res.json();
}

export async function getReportSummary(reportId: string): Promise<ReportSummaryPayload> {
  const res = await fetch(
    apiUrl(API_CONFIG.endpoints.reportSummary, { report_id: reportId })
  );

  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return res.json();
}

export async function sendMessage(
  message: string,
  context?: string,
  reportId?: string,
  history?: { role: string; text: string }[],
  reportAnalysis?: ReportAnalysis | null
): Promise<AIReplyPayload> {
  const res = await fetch(apiUrl(API_CONFIG.endpoints.sendMessage), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message,
      context: context ?? null,
      reportId: reportId ?? null,
      reportAnalysis: reportAnalysis ?? null,
      history: history ?? [],
    }),
  });

  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return res.json();
}

// Kept for local/offline fallback demos if the API is unreachable.
export function buildOfflineAnalysis(category: string, fileName: string): ReportAnalysis {
  void fileName;
  const base = {
    findings: [] as Finding[],
    normalResults: [] as string[],
    toDiscuss: [] as string[],
    terminology: [] as { term: string; meaning: string }[],
    nextSteps: [] as string[],
  };

  switch (category) {
    case 'Blood Test':
      return {
        reportType: 'Complete Blood Count (CBC)',
        summary:
          'Your blood report shows most values within the laboratory\'s reference ranges. Your haemoglobin reads 10 g/dL, which is below many commonly used adult ranges. This is not a diagnosis — many factors affect it and ranges vary between laboratories.',
        ...base,
        findings: [
          { name: 'Haemoglobin', value: '10 g/dL', range: '12.0 – 15.5 g/dL', status: 'low' },
          { name: 'White Blood Cell Count', value: '7.2 ×10⁹/L', range: '4.0 – 11.0 ×10⁹/L', status: 'normal' },
          { name: 'Platelets', value: '280 ×10⁹/L', range: '150 – 400 ×10⁹/L', status: 'normal' },
          { name: 'Cholesterol (total)', value: '196 mg/dL', range: '< 200 mg/dL', status: 'normal' },
        ],
        normalResults: ['White blood cell count', 'Platelet count', 'Total cholesterol'],
        toDiscuss: ['Haemoglobin is 10 g/dL — below the laboratory\'s stated reference range.'],
        terminology: [
          { term: 'Haemoglobin', meaning: 'A protein in red blood cells that carries oxygen throughout your body.' },
          { term: 'Reference range', meaning: 'The range of values seen in most healthy people for a test. It can vary between laboratories.' },
        ],
        nextSteps: [
          'Ask your doctor whether your haemoglobin result needs further investigation.',
          'Ask what your laboratory\'s own reference range is for haemoglobin.',
        ],
      };
    default:
      return {
        reportType: 'General Medical Report',
        summary:
          'This is a general explanation of your report. Key sections, values and medical words are broken down below in simple language, without diagnosing anything.',
        ...base,
        findings: [{ name: 'Document', value: 'Parsed and summarised', range: '—', status: 'normal' }],
        normalResults: ['Sections that read "within normal limits" or "unremarkable"'],
        toDiscuss: ['Any section your doctor has marked for follow-up'],
        terminology: [
          { term: 'Unremarkable', meaning: 'A medical word meaning "nothing unusual was seen".' },
        ],
        nextSteps: ['List any words you don\'t understand and ask your doctor to explain them.'],
      };
  }
}

export type { StructuredAIResponse };
