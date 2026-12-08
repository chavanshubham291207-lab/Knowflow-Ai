import { Sparkles, ArrowUpRight } from 'lucide-react';

interface ChatWelcomeProps {
  onSelectQuestion: (question: string) => void;
}

const SUGGESTED_QUESTIONS = [
  'Summarize our SOC2 encryption key rotation policy.',
  'What are the onboarding steps for new engineering hires?',
  'List the API rate limits and authentication requirements.',
  'Compare Q3 roadmap priorities across platform teams.',
];

export function ChatWelcome({ onSelectQuestion }: ChatWelcomeProps) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-10 px-4 max-w-2xl mx-auto">
      <div className="w-12 h-12 rounded-md bg-secondary-container text-on-secondary-container flex items-center justify-center mb-4">
        <Sparkles className="w-6 h-6" />
      </div>
      <h2 className="font-headline text-xl sm:text-2xl font-semibold text-on-surface mb-2">
        AI Knowledge Assistant
      </h2>
      <p className="text-sm text-on-surface-variant mb-6 max-w-lg leading-relaxed">
        Ask questions across your workspace knowledge base. Backend RAG retrieval and LLM
        responses are pending integration; you can compose messages and preview the workflow below.
      </p>

      <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
        {SUGGESTED_QUESTIONS.map((question) => (
          <button
            key={question}
            type="button"
            onClick={() => onSelectQuestion(question)}
            className="group rounded-md border border-outline-variant bg-surface-container-low hover:bg-surface-container-high p-3.5 flex items-start justify-between gap-2 transition-colors"
          >
            <span className="text-xs sm:text-sm text-on-surface leading-snug">{question}</span>
            <ArrowUpRight className="w-4 h-4 text-outline group-hover:text-primary shrink-0 mt-0.5" />
          </button>
        ))}
      </div>
    </div>
  );
}
