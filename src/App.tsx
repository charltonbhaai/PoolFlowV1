import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, SlidersHorizontal, Waves, X } from 'lucide-react';
import { ControlDeck } from './components/ControlDeck';
import { HydraulicCanvas } from './components/HydraulicCanvas';
import { MultiportDial } from './components/MultiportDial';
import { PhaseGuide } from './components/PhaseGuide';
import {
  DEFAULT_SYSTEM_CONFIG,
  MEDIA_SPECS,
  PUMP_SPECS,
  SystemConfig,
} from './sim/config';
import {
  SimulationControls,
  TelemetrySnapshot,
  cleanPumpBasket,
  createInitialSimState,
  getTelemetry,
  injectDebrisBurst,
  rebuildFlowParticleDensity,
  refillPool,
} from './sim/engine';
import { COMPONENT_INFO, ComponentId, PHASES, PhaseId } from './sim/phases';

type MobileTab = 'simulator' | 'controls' | 'guide';

const AUTO_CYCLE_SEQUENCE: { phase: PhaseId; durationMs: number }[] = [
  { phase: 'filter', durationMs: 4200 },
  { phase: 'backwash', durationMs: 6400 },
  { phase: 'rinse', durationMs: 4200 },
  { phase: 'filter', durationMs: 5000 },
];

const INITIAL_CONTROLS: SimulationControls = {
  phase: 'filter',
  pumpOn: true,
  playing: true,
  pumpSpeed: 72,
  skimmerMix: 65,
  highDensity: false,
};

export default function App() {
  const [controls, setControls] = useState<SimulationControls>(INITIAL_CONTROLS);
  const [showLabels, setShowLabels] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('poolflow_labels');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [unitSystem, setUnitSystem] = useState<'psi' | 'bar'>(() => {
    try {
      return localStorage.getItem('poolflow_units') === 'bar' ? 'bar' : 'psi';
    } catch {
      return 'psi';
    }
  });
  const [systemConfig, setSystemConfig] = useState<SystemConfig>(() => {
    try {
      const raw = localStorage.getItem('poolflow_config');
      if (!raw) return DEFAULT_SYSTEM_CONFIG;
      return { ...DEFAULT_SYSTEM_CONFIG, ...JSON.parse(raw) };
    } catch {
      return DEFAULT_SYSTEM_CONFIG;
    }
  });
  const [selectedComponent, setSelectedComponent] = useState<ComponentId | null>(null);
  const [mobileTab, setMobileTab] = useState<MobileTab>('simulator');
  const [autoCycling, setAutoCycling] = useState(false);

  const simRef = useRef(createInitialSimState(INITIAL_CONTROLS.highDensity));
  const [telemetry, setTelemetry] = useState<TelemetrySnapshot>(() =>
    getTelemetry(simRef.current, { ...INITIAL_CONTROLS, config: DEFAULT_SYSTEM_CONFIG })
  );

  // Persist user preferences and system configuration in localStorage
  useEffect(() => {
    try {
      localStorage.setItem('poolflow_labels', String(showLabels));
      localStorage.setItem('poolflow_units', unitSystem);
      localStorage.setItem('poolflow_config', JSON.stringify(systemConfig));
    } catch {
      // Ignore storage errors in restricted environments
    }
  }, [showLabels, unitSystem, systemConfig]);

  const effectiveControls: SimulationControls = {
    ...controls,
    config: systemConfig,
  };

  const handleChangeConfig = useCallback((patch: Partial<SystemConfig>) => {
    setSystemConfig((prev) => {
      const next = { ...prev, ...patch };
      setTelemetry(getTelemetry(simRef.current, { ...controls, config: next }));
      return next;
    });
  }, [controls]);

  const handleResetConfig = useCallback(() => {
    setSystemConfig(DEFAULT_SYSTEM_CONFIG);
    setTelemetry(getTelemetry(simRef.current, { ...controls, config: DEFAULT_SYSTEM_CONFIG }));
  }, [controls]);

  // Automatic maintenance cycle: Filter -> Backwash -> Rinse -> Filter
  useEffect(() => {
    if (!autoCycling) return;

    let stepIdx = 0;
    let timerId: number;

    const applyStep = () => {
      const step = AUTO_CYCLE_SEQUENCE[stepIdx];
      if (step.phase === 'backwash' && simRef.current.dirtLoad < 0.35) {
        // Ensure visible debris clears during demo
        simRef.current.dirtLoad = 0.62;
        injectDebrisBurst(simRef.current);
      }
      setControls((prev) => ({
        ...prev,
        phase: step.phase,
        pumpOn: true,
        playing: true,
      }));
      timerId = window.setTimeout(() => {
        stepIdx = (stepIdx + 1) % AUTO_CYCLE_SEQUENCE.length;
        applyStep();
      }, step.durationMs);
    };

    applyStep();
    return () => {
      window.clearTimeout(timerId);
    };
  }, [autoCycling]);

  const handleSelectPhase = useCallback((phase: PhaseId) => {
    setAutoCycling(false);
    setControls((prev) => ({
      ...prev,
      phase,
      // Auto-turn off pump when switching to Winterize for realistic safety
      pumpOn: phase === 'winterize' ? false : prev.pumpOn,
    }));
  }, []);

  const handleTogglePump = useCallback(() => {
    setAutoCycling(false);
    setControls((prev) => ({ ...prev, pumpOn: !prev.pumpOn }));
  }, []);

  const handleTogglePlay = useCallback(() => {
    setControls((prev) => ({ ...prev, playing: !prev.playing }));
  }, []);

  const handleChangeSpeed = useCallback((pumpSpeed: number) => {
    setControls((prev) => ({ ...prev, pumpSpeed }));
  }, []);

  const handleChangeSkimmerMix = useCallback((skimmerMix: number) => {
    setControls((prev) => ({ ...prev, skimmerMix }));
  }, []);

  const handleToggleDensity = useCallback(() => {
    setControls((prev) => {
      const next = !prev.highDensity;
      rebuildFlowParticleDensity(simRef.current, next);
      return { ...prev, highDensity: next };
    });
  }, []);

  const handleAddDebris = useCallback(() => {
    injectDebrisBurst(simRef.current);
    setTelemetry(getTelemetry(simRef.current, { ...controls, config: systemConfig }));
  }, [controls, systemConfig]);

  const handleCleanBasket = useCallback(() => {
    cleanPumpBasket(simRef.current);
    setTelemetry(getTelemetry(simRef.current, { ...controls, config: systemConfig }));
  }, [controls, systemConfig]);

  const handleRefillPool = useCallback(() => {
    refillPool(simRef.current);
    setTelemetry(getTelemetry(simRef.current, { ...controls, config: systemConfig }));
  }, [controls, systemConfig]);

  const handleReset = useCallback(() => {
    setAutoCycling(false);
    simRef.current = createInitialSimState(INITIAL_CONTROLS.highDensity);
    setControls(INITIAL_CONTROLS);
    setSelectedComponent(null);
    setTelemetry(getTelemetry(simRef.current, { ...INITIAL_CONTROLS, config: systemConfig }));
  }, [systemConfig]);

  const handleTelemetry = useCallback((snapshot: TelemetrySnapshot) => {
    setTelemetry(snapshot);
  }, []);

  const activePhaseInfo = PHASES[controls.phase];
  const inspectedInfo = selectedComponent ? COMPONENT_INFO[selectedComponent] : null;

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F7FA] text-slate-900">
      {/* Compact 3-Zone Top Bar (<= 52px on mobile to honor 15% sticky cap) */}
      <header className="sticky top-0 z-30 h-[52px] bg-white/95 backdrop-blur-md border-b border-slate-200/90">
        <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element brand wordmark */}
          <a
            href="#simulator"
            onClick={(e) => {
              e.preventDefault();
              setMobileTab('simulator');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            PoolFlow
          </a>

          {/* Zone 2: Clean single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#simulator"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Simulator
            </a>
            <a
              href="#valve-guide"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Guide
            </a>
            <a
              href="#troubleshooting"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Troubleshoot
            </a>
          </nav>

          {/* Zone 3: Single primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setAutoCycling((c) => !c)}
              className={`h-9 px-4 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 active:scale-[0.98] ${
                autoCycling
                  ? 'bg-teal-600 text-white hover:bg-teal-700'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              {autoCycling ? 'Stop Cycle' : 'Run Demo Cycle'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-20 lg:pb-12 space-y-10">
        {/* Two-Zone Interactive Sandbox */}
        <section
          id="simulator"
          className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_370px] gap-5 items-stretch"
        >
          {/* Left / Primary Canvas Stage */}
          <div
            className={`flex flex-col gap-3 ${
              mobileTab !== 'simulator' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {/* Compact inline mobile phase strip for instant 1-tap switching while watching flow */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:hidden clean-scroll">
              {(['filter', 'backwash', 'rinse', 'waste', 'recirculate', 'closed', 'winterize'] as PhaseId[]).map(
                (id) => {
                  const p = PHASES[id];
                  const active = controls.phase === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleSelectPhase(id)}
                      style={active ? { backgroundColor: p.accentHex, borderColor: p.accentHex } : undefined}
                      className={`min-h-[40px] px-3.5 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        active
                          ? 'text-white'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      {p.shortLabel}
                    </button>
                  );
                }
              )}
            </div>

            {/* Primary Live Cutaway Canvas */}
            <div className="flex-1 min-h-0 flex flex-col">
              <HydraulicCanvas
                simRef={simRef}
                controls={effectiveControls}
                showLabels={showLabels}
                unitSystem={unitSystem}
                selectedComponent={selectedComponent}
                onSelectComponent={setSelectedComponent}
                onTelemetry={handleTelemetry}
              />
            </div>

            {/* Quiet Contextual Strip / Tap-to-Inspect Component Bar */}
            <div className="bg-white rounded-2xl border border-slate-200 px-4 py-3 flex items-start justify-between gap-4">
              {inspectedInfo ? (
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-baseline gap-2 text-xs">
                    <span className="font-display font-semibold text-slate-900">
                      {inspectedInfo.title}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span
                      className="font-medium"
                      style={{ color: activePhaseInfo.accentHex }}
                    >
                      {activePhaseInfo.label}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600">
                    {inspectedInfo.roleByPhase[controls.phase]}
                  </p>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 w-full text-xs">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="font-display font-semibold text-slate-900">
                        {activePhaseInfo.label} Phase
                      </span>
                      <span className="text-slate-300">·</span>
                      <span className="text-slate-500">
                        {MEDIA_SPECS[systemConfig.filterMedia].label} · {PUMP_SPECS[systemConfig.pumpHp].label} · {systemConfig.pipeDiameter}&quot; PVC
                      </span>
                    </div>
                    <p className="text-slate-500">
                      Tap the pool, pump, valve, filter tank, or sight glass on the diagram to inspect its role.
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileTab('guide');
                        document.getElementById('valve-guide')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="font-semibold text-sky-700 hover:text-sky-900 underline-offset-2 hover:underline min-h-[32px] whitespace-nowrap"
                    >
                      Configure / Install
                    </button>
                    <div className="flex items-center gap-2 font-mono tabular-nums text-slate-700 lg:hidden">
                      <span>
                        {unitSystem === 'psi'
                          ? `${telemetry.psi.toFixed(1)} PSI`
                          : `${(telemetry.psi * 0.06895).toFixed(2)} bar`}
                      </span>
                      <span className="text-slate-300">|</span>
                      <span>
                        {unitSystem === 'psi'
                          ? `${telemetry.gpm} GPM`
                          : `${Math.round(telemetry.gpm * 3.785)} L/min`}
                      </span>
                    </div>
                  </div>
                </div>
              )}
              {inspectedInfo && (
                <button
                  type="button"
                  onClick={() => setSelectedComponent(null)}
                  aria-label="Close component note"
                  className="p-2 -mr-1 text-slate-400 hover:text-slate-700 rounded-lg min-w-[36px] min-h-[36px] flex items-center justify-center shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Right / Bottom Control & Multiport Deck */}
          <aside
            className={`bg-white rounded-2xl border border-slate-200 p-5 flex flex-col gap-6 ${
              mobileTab !== 'controls' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            <MultiportDial
              activePhase={controls.phase}
              onSelectPhase={handleSelectPhase}
            />
            <div className="border-t border-slate-200/80 pt-5">
              <ControlDeck
                telemetry={telemetry}
                pumpOn={controls.pumpOn}
                playing={controls.playing}
                pumpSpeed={controls.pumpSpeed}
                skimmerMix={controls.skimmerMix}
                highDensity={controls.highDensity}
                showLabels={showLabels}
                unitSystem={unitSystem}
                autoCycling={autoCycling}
                onTogglePump={handleTogglePump}
                onTogglePlay={handleTogglePlay}
                onChangeSpeed={handleChangeSpeed}
                onChangeSkimmerMix={handleChangeSkimmerMix}
                onToggleDensity={handleToggleDensity}
                onToggleLabels={() => setShowLabels((v) => !v)}
                onToggleUnits={() => setUnitSystem((u) => (u === 'psi' ? 'bar' : 'psi'))}
                onAddDebris={handleAddDebris}
                onCleanBasket={handleCleanBasket}
                onRefillPool={handleRefillPool}
                onToggleAutoCycle={() => setAutoCycling((c) => !c)}
                onReset={handleReset}
              />
            </div>
          </aside>
        </section>

        {/* Full-Width Guide, System Configuration & Android APK Packaging */}
        <section
          id="valve-guide"
          className={`bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 ${
            mobileTab !== 'guide' ? 'hidden lg:block' : 'block'
          }`}
        >
          <PhaseGuide
            activePhase={controls.phase}
            config={systemConfig}
            unitSystem={unitSystem}
            onChangeConfig={handleChangeConfig}
            onResetConfig={handleResetConfig}
            onAddDebrisAndView={() => {
              handleAddDebris();
              setMobileTab('simulator');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSelectPhase={(phase) => {
              handleSelectPhase(phase);
              setMobileTab('simulator');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </section>
      </main>

      {/* Android-Style Fixed Bottom Navigation Dock (mobile/tablet < lg, height 56px) */}
      <nav
        aria-label="Mobile view switcher"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 pb-safe bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-3 items-center"
      >
        {(
          [
            { id: 'simulator', label: 'Flow', Icon: Waves },
            { id: 'controls', label: 'Controls', Icon: SlidersHorizontal },
            { id: 'guide', label: 'Guide', Icon: BookOpen },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = mobileTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setMobileTab(id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active ? 'text-sky-700' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
              <span className="text-[11px] font-semibold leading-none">{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
