import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Info,
  Search,
  X,
} from 'lucide-react';
import {
  TROUBLESHOOTING_ARTICLES,
  TROUBLE_CATEGORIES,
  TroubleArticle,
  TroubleCategoryId,
} from '../data/troubleshooting';
import { PhaseId } from '../sim/phases';

interface TroubleshootingKBProps {
  onSimulatePhase: (phase: PhaseId) => void;
  onJumpToConfig: () => void;
  onAddDebrisAndView: () => void;
}

export const TroubleshootingKB: React.FC<TroubleshootingKBProps> = ({
  onSimulatePhase,
  onJumpToConfig,
  onAddDebrisAndView,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<TroubleCategoryId>('all');
  const [openId, setOpenId] = useState<string | null>(TROUBLESHOOTING_ARTICLES[0].id);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TROUBLESHOOTING_ARTICLES.filter((article) => {
      if (category !== 'all' && article.category !== category) return false;
      if (!q) return true;
      const haystack = [
        article.question,
        article.quickSummary,
        article.categoryLabel,
        article.severityLabel,
        ...article.likelyCauses,
        ...article.steps,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [query, category]);

  const handleArticleAction = (article: TroubleArticle) => {
    if (article.actionType === 'phase' && article.actionPhase) {
      onSimulatePhase(article.actionPhase);
    } else if (article.actionType === 'config') {
      onJumpToConfig();
    } else if (article.actionType === 'debris') {
      onAddDebrisAndView();
    }
  };

  const getSeverityVisual = (severity: TroubleArticle['severity']) => {
    if (severity === 'urgent') {
      return {
        color: 'text-red-700',
        Icon: AlertTriangle,
      };
    }
    if (severity === 'attention') {
      return {
        color: 'text-amber-700',
        Icon: Info,
      };
    }
    return {
      color: 'text-teal-700',
      Icon: CheckCircle2,
    };
  };

  return (
    <section
      id="troubleshooting"
      aria-label="Troubleshooting Knowledge Base"
      className="space-y-5 scroll-mt-20"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Troubleshooting Knowledge Base
          </h2>
          <p className="text-sm text-slate-600">
            Search common pool pump, filter, pressure, and valve issues with step-by-step checks.
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
          {filtered.length} of {TROUBLESHOOTING_ARTICLES.length} guides
        </span>
      </div>

      {/* Instant Search + Category Filter Tabs */}
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pressure, cloudy water, air bubbles, leaks..."
            aria-label="Search troubleshooting guides"
            className="w-full min-h-[42px] pl-9 pr-9 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/25 focus:border-sky-600"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 rounded-lg min-w-[32px] min-h-[32px] flex items-center justify-center"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div
          className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 clean-scroll"
          role="tablist"
          aria-label="Filter troubleshooting category"
        >
          {TROUBLE_CATEGORIES.map((cat) => {
            const active = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(cat.id)}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Expandable Q&A List separated by clean hairline dividers */}
      {filtered.length === 0 ? (
        <div className="py-10 text-center border-y border-slate-200 space-y-2">
          <p className="text-sm font-medium text-slate-700">
            No maintenance guides match &ldquo;{query}&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('all');
            }}
            className="text-xs font-semibold text-sky-700 hover:text-sky-900 underline underline-offset-2 min-h-[36px] px-2"
          >
            Reset search &amp; filters
          </button>
        </div>
      ) : (
        <div className="divide-y divide-slate-200 border-y border-slate-200">
          {filtered.map((article) => {
            const isOpen = openId === article.id;
            const { color, Icon } = getSeverityVisual(article.severity);

            return (
              <article key={article.id} className="py-1">
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : article.id)}
                  aria-expanded={isOpen}
                  className="w-full py-3.5 px-2 -mx-2 rounded-xl text-left flex items-start justify-between gap-3 hover:bg-slate-50/90 transition-colors min-h-[56px]"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium">
                      <span className="text-slate-500">{article.categoryLabel}</span>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className={`inline-flex items-center gap-1 ${color}`}>
                        <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>{article.severityLabel}</span>
                      </span>
                    </div>
                    <h3 className="font-display text-sm sm:text-[15px] font-semibold text-slate-900">
                      {article.question}
                    </h3>
                    {!isOpen && (
                      <p className="text-xs text-slate-500 line-clamp-1">
                        {article.quickSummary}
                      </p>
                    )}
                  </div>

                  <ChevronDown
                    className={`w-4 h-4 text-slate-400 shrink-0 mt-1 transition-transform duration-150 ${
                      isOpen ? 'rotate-180 text-slate-700' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {isOpen && (
                  <div className="px-2 pb-4 pt-1 space-y-4">
                    <p className="text-sm leading-relaxed text-slate-700 max-w-3xl">
                      {article.quickSummary}
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-4xl">
                      <div className="space-y-2">
                        <h4 className="text-xs font-semibold text-slate-900">
                          Likely Causes
                        </h4>
                        <ul className="space-y-1.5 text-xs leading-relaxed text-slate-600 list-disc pl-4">
                          {article.likelyCauses.map((cause) => (
                            <li key={cause}>{cause}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="space-y-2">
                        <h4 className="text-xs font-semibold text-slate-900">
                          Recommended Steps
                        </h4>
                        <ol className="space-y-1.5 text-xs leading-relaxed text-slate-700 list-decimal pl-4">
                          {article.steps.map((step) => (
                            <li key={step}>{step}</li>
                          ))}
                        </ol>
                      </div>
                    </div>

                    {article.actionLabel && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => handleArticleAction(article)}
                          className="min-h-[40px] px-4 py-2 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                        >
                          <span>{article.actionLabel}</span>
                          <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
