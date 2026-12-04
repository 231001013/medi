import { HelpCircle, Upload, MessageSquare, FileText, Bot, Stethoscope } from 'lucide-react';

const FAQS = [
  {
    icon: Upload,
    title: 'How do I upload a medical report?',
    body: 'Go to the Dashboard and either drag your report file onto the upload area or click "Browse files". Choose the report category (blood test, scan, and so on), then press "Analyse My Report".',
  },
  {
    icon: MessageSquare,
    title: 'How do I ask questions?',
    body: 'Open a conversation and type in your own words — for example "What does my blood report indicate?" You can also tap the suggested question chips to get started quickly.',
  },
  {
    icon: FileText,
    title: 'Which file types are supported?',
    body: 'PDF, PNG, JPG and JPEG files up to 10 MB. Uploaded files are kept only in temporary memory during your session and are never permanently stored.',
  },
  {
    icon: Bot,
    title: 'How do AI explanations work?',
    body: 'The assistant reads the values and wording in your report, then explains them in structured sections: an overall summary, important findings, normal results, values to discuss with your doctor, simple word meanings, and suggested next steps.',
  },
  {
    icon: Stethoscope,
    title: 'Why should I still consult my doctor?',
    body: 'MediGuide AI never diagnoses conditions, never prescribes medicines and never suggests changing a prescription. Reference ranges vary between laboratories, and only your doctor can interpret results in the context of your health. In an emergency, always call your local emergency number.',
  },
];

export default function Help() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Help &amp; Support</h1>
        <p className="mt-1 text-sm text-slate-500">
          Everything you need to know about using MediGuide AI.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {FAQS.map(({ icon: Icon, title, body }) => (
          <div key={title} className="card p-5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 border border-teal-100">
                <Icon className="h-5 w-5 text-teal-600" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">{title}</h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">{body}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-teal-100 bg-teal-50 p-5">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-5 w-5 text-teal-600" />
          <h3 className="text-base font-bold text-teal-900">Need more help?</h3>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-teal-800">
          Ask the hospital staff at the front desk, or speak to your care team. For medical
          emergencies, always call your local emergency number — MediGuide AI is not an emergency
          service.
        </p>
      </div>
    </div>
  );
}
