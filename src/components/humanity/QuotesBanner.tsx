import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { HUMANITY_QUOTES } from '../../data/chennaiSeed';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { SupportedLanguage } from '../../types/domain';

export const QuotesBanner: React.FC = () => {
  const { i18n } = useTranslation();
  const reducedMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const lang = (i18n.language as SupportedLanguage) || 'en';
  const resolvedLang: SupportedLanguage = lang === 'hi' || lang === 'ta' ? lang : 'en';

  useEffect(() => {
    if (reducedMotion) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % HUMANITY_QUOTES.length);
    }, 8000);
    return () => clearInterval(timer);
  }, [reducedMotion]);

  const quote = HUMANITY_QUOTES[index];

  return (
    <section
      aria-label="Inspirational compassion quotes"
      className="glass-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl border-emerald-400/25 px-5 py-4"
    >
      <div className="flex items-start gap-3">
        <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" aria-hidden="true" />
        <div>
          <p className="text-sm font-medium text-slate-100 md:text-base">
            “{quote.text[resolvedLang]}”
          </p>
          <p className="mt-1 text-xs text-emerald-300/90">— {quote.author[resolvedLang]}</p>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() =>
            setIndex((prev) => (prev - 1 + HUMANITY_QUOTES.length) % HUMANITY_QUOTES.length)
          }
          aria-label="Previous quote"
          className="rounded-lg border border-slate-700 bg-slate-900/80 p-1.5 text-slate-300 hover:text-white"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setIndex((prev) => (prev + 1) % HUMANITY_QUOTES.length)}
          aria-label="Next quote"
          className="rounded-lg border border-slate-700 bg-slate-900/80 p-1.5 text-slate-300 hover:text-white"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
};
