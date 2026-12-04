# Project memory

## Product intent & audience

- **MediGuide AI** — hospital medical report chatbot; patients upload reports (blood, urine, MRI, CT, X-ray, ultrasound, general) and ask an AI to explain results in simple, non-technical language.
- Audience: patients; also demoable to hospital management. Frontend-only demo (no DB, no real auth/storage; React state/session-only data).

## Brand personality & voice

- Professional, calm, reassuring healthcare tone. Plain-English explanations of medical terms.
- Strict safety posture in copy: no diagnosis, no prescriptions, no dosage advice, no disease claims; always note lab reference ranges vary; distinguish extracted findings from AI explanations; encourage consulting doctors; emergency guidance triggered by life-threatening symptom phrases (e.g. "chest pain").

## Visual design & UX direction

- Clean minimal healthcare dashboard: white background, soft blue/teal palette, light grey surfaces, rounded cards, subtle shadows, modern typography.
- ChatGPT-style chat: user messages right, AI left, typing indicator, auto-scroll, attachment button, clickable suggested questions.
- AI responses structured into numbered sections (Summary, Important Findings, Normal Results, Values to Discuss, What You Should Understand, Next Steps) with tables, color-coded badges, visual indicators.
- Upload UX: drag-and-drop + browse, PDF/PNG/JPG/JPEG up to 10 MB, category picker, image previews, progress animation, "Analysing…" state, remove option.
- Responsive across desktop/tablet/mobile; avoid complexity.

## Decisions, constraints & rationale

- Vite + React + JS + Tailwind + lucide-react only; `@/` path alias (per `.bolt/prompt`).
- All data session-only (reports vanish on refresh); uploads never persist.
- `services/aiService.js` exposes uploadReport / analyseReport / sendMessage / getReportSummary with configurable endpoints, mock responses — structured for future Python FastAPI backend.
- Component/page structure as user specified (components/, pages/, services/).
- Dark/System theme options in Settings shown as "coming soon" to avoid breaking the white readable design with a half-implemented dark mode.
- Mock analysis data includes realistic sample values (e.g. haemoglobin 10 g/dL below range) per report category.

## Open questions & assumptions

- Dark theme intended later — currently stubbed; confirm if it should be implemented.
- Real backend (FastAPI), real file handling, and auth remain future scope; mock data assumed acceptable for demos.