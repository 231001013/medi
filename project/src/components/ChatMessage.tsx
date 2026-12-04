import { FileText, Image as ImageIcon, ShieldCheck } from 'lucide-react';
import type { StructuredAIResponse } from '@/types';

interface ChatMessageProps {
  role: 'user' | 'ai';
  text: string;
  structured?: StructuredAIResponse;
}

const TONE_STYLES: Record<'good' | 'warn' | 'bad', string> = {
  good: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  warn: 'bg-amber-50 text-amber-700 border-amber-200',
  bad: 'bg-rose-50 text-rose-700 border-rose-200',
};

export default function ChatMessage({ role, text, structured }: ChatMessageProps) {
  if (role === 'user') {
    return (
      <div className="flex justify-end animate-fade-in-up">
        <div className="max-w-[85%] sm:max-w-[70%] rounded-2xl rounded-br-md bg-teal-600 px-4 py-3 text-sm leading-relaxed text-white shadow-sm">
          {text}
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start animate-fade-in-up">
      <div className="flex max-w-full sm:max-w-[85%] gap-3">
        <div className="mt-1 hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-600 sm:flex">
          {structured && structured.findings.length > 0 ? (
            <ShieldCheck className="h-4 w-4 text-white" />
          ) : (
            <FileText className="h-4 w-4 text-white" />
          )}
        </div>
        <div className="min-w-0 rounded-2xl rounded-tl-md border border-slate-200 bg-white px-4 py-3 text-sm leading-relaxed text-slate-700 shadow-sm">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-teal-600">
            MediGuide AI — explanation, not a diagnosis
          </p>
          {text}

          {structured && (
            <div className="mt-3 space-y-4">
              {structured.findings.length > 0 && (
                <Section title="1. Important Findings">
                  <div className="overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 text-slate-500">
                        <tr>
                          <th className="px-3 py-2 font-semibold">Item</th>
                          <th className="px-3 py-2 font-semibold">Result</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {structured.findings.map((f, i) => (
                          <tr key={i} className="text-slate-700">
                            <td className="px-3 py-2 font-medium">{f.label}</td>
                            <td className="px-3 py-2">{f.value}</td>
                            {f.badge && (
                              <td>
                                <span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${TONE_STYLES[f.badgeTone ?? 'good']}`}>
                                  {f.badge}
                                </span>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Section>
              )}

              {structured.normalResults.length > 0 && (
                <Section title="2. Normal Results">
                  <ul className="space-y-1">
                    {structured.normalResults.map((n, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                        {n}
                      </li>
                    ))}
                  </ul>
                </Section>
              )}

              {structured.toDiscuss.length > 0 && (
                <Section title="3. Values to Discuss with Your Doctor">
                  <ul className="space-y-1">
                    {structured.toDiscuss.map((d, i) => (
                      <li key={i} className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-100 px-3 py-2 text-amber-800">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                        {d}
                      </li>
                    ))}
                  </ul>
                </Section>
              )}

              {structured.terminology.length > 0 && (
                <Section title="4. What These Words Mean">
                  <div className="space-y-2">
                    {structured.terminology.map((t, i) => (
                      <div key={i} className="rounded-lg bg-sky-50 border border-sky-100 px-3 py-2">
                        <span className="font-semibold text-sky-900">{t.term}:</span>{' '}
                        <span className="text-sky-800">{t.meaning}</span>
                      </div>
                    ))}
                  </div>
                </Section>
              )}

              {structured.nextSteps.length > 0 && (
                <Section title="5. Next Steps">
                  <ul className="space-y-1">
                    {structured.nextSteps.map((s, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="mt-0.5 font-semibold text-teal-600">{i + 1}.</span>
                        {s}
                      </li>
                    ))}
                  </ul>
                </Section>
              )}

              <p className="border-t border-slate-100 pt-2 text-[11px] text-slate-400">
                Reference ranges vary between laboratories. MediGuide AI extracts report findings and
                explains them in plain language — it does not diagnose, prescribe, or replace advice
                from your doctor. In an emergency, call your local emergency number.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1.5 text-xs font-bold text-slate-800">{title}</p>
      {children}
    </div>
  );
}
