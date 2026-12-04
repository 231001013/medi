const SUGGESTED_QUESTIONS = [
  'Explain my report in simple words.',
  'Which values are outside the normal range?',
  'What does this medical term mean?',
  'Can you explain my scan findings?',
  'What questions should I ask my doctor?',
];

interface SuggestedQuestionsProps {
  onQuestionClick: (question: string) => void;
}

export default function SuggestedQuestions({ onQuestionClick }: SuggestedQuestionsProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">
        Suggested questions
      </p>
      <div className="flex flex-wrap gap-2">
        {SUGGESTED_QUESTIONS.map((q) => (
          <button
            key={q}
            onClick={() => onQuestionClick(q)}
            className="rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-xs font-medium text-teal-700 transition-colors hover:bg-teal-100"
          >
            {q}
          </button>
        ))}
      </div>
    </div>
  );
}
