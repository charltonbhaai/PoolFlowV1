import React from 'react';
import { ArrowRight } from 'lucide-react';
import { PHASES, PHASE_ORDER, PhaseId } from '../sim/phases';

interface MultiportDialProps {
  activePhase: PhaseId;
  onSelectPhase: (phase: PhaseId) => void;
}

export const MultiportDial: React.FC<MultiportDialProps> = ({
  activePhase,
  onSelectPhase,
}) => {
  const phase = PHASES[activePhase];

  return (
    <section aria-label="Multiport Valve Selector" className="space-y-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-display text-sm font-semibold text-slate-900">
          Multiport Valve Position
        </h2>
        <span className="text-xs font-medium text-slate-500 whitespace-nowrap">
          {phase.badgeText}
        </span>
      </div>

      {/* Touch-friendly tactile grid (>=44px tap targets for Android thumb use) */}
      <div className="grid grid-cols-4 sm:grid-cols-4 gap-1.5" role="radiogroup" aria-label="Valve phase">
        {PHASE_ORDER.map((id) => {
          const item = PHASES[id];
          const isActive = id === activePhase;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={isActive}
              onClick={() => onSelectPhase(id)}
              style={
                isActive
                  ? {
                      backgroundColor: item.accentHex,
                      borderColor: item.accentHex,
                    }
                  : undefined
              }
              className={`min-h-[44px] px-2 py-2 rounded-xl border text-xs font-semibold transition-all duration-150 whitespace-nowrap truncate focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 active:scale-[0.97] ${
                isActive
                  ? 'text-white shadow-sm'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
              } ${id === 'winterize' ? 'col-span-2' : ''}`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Concise phase summary & live flow path */}
      <div className="pt-2 border-t border-slate-200/80 space-y-2">
        <p className="text-xs leading-relaxed text-slate-600">{phase.summary}</p>
        <div
          className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] font-mono text-slate-700"
          aria-label="Water flow sequence"
        >
          {phase.flowPath.map((step, i) => (
            <React.Fragment key={step}>
              <span className={i === phase.flowPath.length - 1 ? 'font-semibold text-slate-900' : ''}>
                {step}
              </span>
              {i < phase.flowPath.length - 1 && (
                <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" aria-hidden="true" />
              )}
            </React.Fragment>
          ))}
        </div>
        {phase.warningText && (
          <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {phase.warningText}
          </p>
        )}
      </div>
    </section>
  );
};
