import React from 'react';
import { ArrowRight } from 'lucide-react';
import { SystemConfig } from '../sim/config';
import { PHASES, PHASE_ORDER, PhaseId } from '../sim/phases';
import { InstallOnPhonePanel } from './InstallOnPhonePanel';
import { SystemConfigPanel } from './SystemConfigPanel';
import { TroubleshootingKB } from './TroubleshootingKB';

interface PhaseGuideProps {
  activePhase: PhaseId;
  onSelectPhase: (phase: PhaseId) => void;
  config: SystemConfig;
  unitSystem: 'psi' | 'bar';
  onChangeConfig: (next: Partial<SystemConfig>) => void;
  onResetConfig: () => void;
  onAddDebrisAndView: () => void;
}

export const PhaseGuide: React.FC<PhaseGuideProps> = ({
  activePhase,
  onSelectPhase,
  config,
  unitSystem,
  onChangeConfig,
  onResetConfig,
  onAddDebrisAndView,
}) => {
  const handleJumpToConfig = () => {
    document.getElementById('system-config')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="space-y-8">
      {/* Install on Phone (PWA) inside Guide tab */}
      <InstallOnPhonePanel />

      <hr className="border-slate-200" />

      {/* Customizable Physical System Configuration */}
      <SystemConfigPanel
        config={config}
        unitSystem={unitSystem}
        onChange={onChangeConfig}
        onReset={onResetConfig}
      />

      <hr className="border-slate-200" />

      {/* Troubleshooting Knowledge Base */}
      <TroubleshootingKB
        onSimulatePhase={onSelectPhase}
        onJumpToConfig={handleJumpToConfig}
        onAddDebrisAndView={onAddDebrisAndView}
      />

      <hr className="border-slate-200" />

      {/* Valve Phase Reference */}
      <section aria-label="Valve Phase Reference Guide" className="space-y-4">
        <div className="space-y-1">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Multiport Valve Guide
          </h2>
          <p className="text-sm text-slate-600">
            Always power off the pump before rotating the multiport handle to protect the internal spider gasket.
          </p>
        </div>

        <div className="divide-y divide-slate-200 border-y border-slate-200">
          {PHASE_ORDER.map((id) => {
            const item = PHASES[id];
            const isCurrent = id === activePhase;
            return (
              <div
                key={id}
                className={`py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3 transition-colors ${
                  isCurrent ? 'bg-sky-50/60 -mx-3 px-3 rounded-lg' : ''
                }`}
              >
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex items-baseline gap-2.5">
                    <span
                      className="font-display text-sm font-semibold"
                      style={{ color: item.accentHex }}
                    >
                      {item.label}
                    </span>
                    <span className="text-xs text-slate-500">· {item.badgeText}</span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-700">{item.summary}</p>
                  <p className="text-xs text-slate-500">
                    <span className="font-medium text-slate-700">When to use:</span>{' '}
                    {item.whenToUse}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 pt-0.5 text-[11px] font-mono text-slate-600">
                    {item.flowPath.map((step, i) => (
                      <React.Fragment key={step}>
                        <span>{step}</span>
                        {i < item.flowPath.length - 1 && (
                          <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" aria-hidden="true" />
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectPhase(id)}
                  className={`min-h-[40px] px-4 py-2 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors self-start ${
                    isCurrent
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {isCurrent ? 'Active' : 'Simulate'}
                </button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
