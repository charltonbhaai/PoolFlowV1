import React from 'react';
import {
  Droplets,
  Leaf,
  Pause,
  Play,
  Power,
  Repeat,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { TelemetrySnapshot } from '../sim/engine';

interface ControlDeckProps {
  telemetry: TelemetrySnapshot;
  pumpOn: boolean;
  playing: boolean;
  pumpSpeed: number;
  skimmerMix: number;
  highDensity: boolean;
  showLabels: boolean;
  unitSystem: 'psi' | 'bar';
  autoCycling: boolean;
  onTogglePump: () => void;
  onTogglePlay: () => void;
  onChangeSpeed: (val: number) => void;
  onChangeSkimmerMix: (val: number) => void;
  onToggleDensity: () => void;
  onToggleLabels: () => void;
  onToggleUnits: () => void;
  onAddDebris: () => void;
  onCleanBasket: () => void;
  onRefillPool: () => void;
  onToggleAutoCycle: () => void;
  onReset: () => void;
}

export const ControlDeck: React.FC<ControlDeckProps> = ({
  telemetry,
  pumpOn,
  playing,
  pumpSpeed,
  skimmerMix,
  highDensity,
  showLabels,
  unitSystem,
  autoCycling,
  onTogglePump,
  onTogglePlay,
  onChangeSpeed,
  onChangeSkimmerMix,
  onToggleDensity,
  onToggleLabels,
  onToggleUnits,
  onAddDebris,
  onCleanBasket,
  onRefillPool,
  onToggleAutoCycle,
  onReset,
}) => {
  const pressureDisplay =
    unitSystem === 'psi'
      ? `${telemetry.psi.toFixed(1)}`
      : `${(telemetry.psi * 0.06895).toFixed(2)}`;
  const flowDisplay =
    unitSystem === 'psi'
      ? `${telemetry.gpm}`
      : `${Math.round(telemetry.gpm * 3.785)}`;
  const pressureUnit = unitSystem === 'psi' ? 'PSI' : 'bar';
  const flowUnit = unitSystem === 'psi' ? 'GPM' : 'L/min';

  const dirtBarColor =
    telemetry.dirtLoad >= 68
      ? 'bg-red-600'
      : telemetry.dirtLoad >= 42
      ? 'bg-amber-500'
      : 'bg-sky-600';

  return (
    <div className="space-y-5">
      {/* Live Hydraulic Readouts (clean unboxed metrics with hairline dividers) */}
      <section aria-label="Hydraulic Readouts" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Live Readings
          </h2>
          <button
            type="button"
            onClick={onToggleUnits}
            className="text-xs font-mono font-medium text-sky-700 hover:text-sky-900 underline-offset-2 hover:underline px-1.5 py-1 min-h-[32px] whitespace-nowrap"
          >
            {unitSystem === 'psi' ? 'PSI · GPM' : 'bar · L/min'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-x-4 gap-y-3 py-3 border-y border-slate-200/90">
          <div>
            <div className="text-[11px] font-medium text-slate-500">Tank Pressure</div>
            <div className="mt-0.5 flex items-baseline gap-1.5">
              <span
                className={`font-mono text-xl font-semibold tabular-nums ${
                  telemetry.deadHeadWarning
                    ? 'text-red-600'
                    : telemetry.psi >= 20
                    ? 'text-amber-700'
                    : 'text-slate-900'
                }`}
              >
                {pressureDisplay}
              </span>
              <span className="text-[11px] font-mono text-slate-500">{pressureUnit}</span>
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-slate-500">Flow Rate</div>
            <div className="mt-0.5 flex items-baseline gap-1.5">
              <span className="font-mono text-xl font-semibold tabular-nums text-slate-900">
                {flowDisplay}
              </span>
              <span className="text-[11px] font-mono text-slate-500">{flowUnit}</span>
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-slate-500">Filter Dirt Load</div>
            <div className="mt-1 flex items-center gap-2">
              <div className="flex-1 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${dirtBarColor}`}
                  style={{ width: `${telemetry.dirtLoad}%` }}
                />
              </div>
              <span className="font-mono text-xs font-medium tabular-nums text-slate-700 w-9 text-right">
                {telemetry.dirtLoad}%
              </span>
            </div>
          </div>

          <div>
            <div className="text-[11px] font-medium text-slate-500">Sight Glass Clarity</div>
            <div className="mt-1 flex items-center gap-2">
              <div className="flex-1 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full bg-teal-600 transition-all duration-300"
                  style={{ width: `${telemetry.sightGlassClarity}%` }}
                />
              </div>
              <span className="font-mono text-xs font-medium tabular-nums text-slate-700 w-9 text-right">
                {telemetry.sightGlassClarity}%
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-slate-600">
          <span>
            State:{' '}
            <strong
              className={`font-semibold ${
                telemetry.deadHeadWarning
                  ? 'text-red-700'
                  : telemetry.dirtLoad >= 68
                  ? 'text-amber-700'
                  : 'text-slate-900'
              }`}
            >
              {telemetry.statusLabel}
            </strong>
          </span>
          <span className="font-mono tabular-nums text-slate-500">
            Pool {telemetry.poolLevelPct}%
          </span>
        </div>
      </section>

      {/* Primary Pump & Playback Controls */}
      <section aria-label="Pump Controls" className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onTogglePump}
            className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap active:scale-[0.98] ${
              pumpOn
                ? 'bg-sky-600 border-sky-600 text-white hover:bg-sky-700'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Power className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{pumpOn ? 'Pump On' : 'Pump Off'}</span>
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap active:scale-[0.98]"
          >
            {playing ? (
              <>
                <Pause className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Resume</span>
              </>
            )}
          </button>
        </div>

        {/* Variable-Speed Pump Slider */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="pump-speed-slider" className="font-medium text-slate-700">
              Pump Speed
            </label>
            <span className="font-mono tabular-nums text-slate-600">
              {pumpSpeed}% · {telemetry.rpm} RPM
            </span>
          </div>
          <input
            id="pump-speed-slider"
            type="range"
            min={15}
            max={100}
            step={1}
            value={pumpSpeed}
            onChange={(e) => onChangeSpeed(Number(e.target.value))}
            className="hydraulic-slider"
          />
        </div>

        {/* Skimmer vs Main Drain Suction Mix Slider */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="suction-mix-slider" className="font-medium text-slate-700">
              Suction Balance
            </label>
            <span className="font-mono tabular-nums text-slate-600">
              {100 - skimmerMix}% Drain / {skimmerMix}% Skim
            </span>
          </div>
          <input
            id="suction-mix-slider"
            type="range"
            min={0}
            max={100}
            step={5}
            value={skimmerMix}
            onChange={(e) => onChangeSkimmerMix(Number(e.target.value))}
            className="hydraulic-slider"
          />
        </div>
      </section>

      {/* Interactive Scenario Actions */}
      <section aria-label="Simulation Actions" className="space-y-2.5 pt-3 border-t border-slate-200/90">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-slate-700">Test Scenarios</h3>
          <span className="text-[11px] font-mono tabular-nums text-slate-500">
            Basket {telemetry.basketLoad}%
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onAddDebris}
            className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-amber-50 hover:border-amber-200 text-slate-700 hover:text-amber-900 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Leaf className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Add Debris</span>
          </button>

          <button
            type="button"
            onClick={onCleanBasket}
            className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Clean Basket</span>
          </button>

          <button
            type="button"
            onClick={onRefillPool}
            className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-sky-50 hover:border-sky-200 text-slate-700 hover:text-sky-900 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Droplets className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Refill Pool</span>
          </button>

          <button
            type="button"
            onClick={onToggleAutoCycle}
            className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
              autoCycling
                ? 'bg-teal-600 border-teal-600 text-white hover:bg-teal-700'
                : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
            }`}
          >
            <Repeat className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{autoCycling ? 'Stop Cycle' : 'Auto-Cycle'}</span>
          </button>
        </div>

        {/* Display toggles & Reset */}
        <div className="flex items-center justify-between pt-2 text-xs">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onToggleLabels}
              className={`font-medium underline-offset-2 hover:underline min-h-[36px] whitespace-nowrap ${
                showLabels ? 'text-sky-700' : 'text-slate-500'
              }`}
            >
              Labels: {showLabels ? 'On' : 'Off'}
            </button>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onToggleDensity}
              className={`font-medium underline-offset-2 hover:underline min-h-[36px] whitespace-nowrap ${
                highDensity ? 'text-sky-700' : 'text-slate-500'
              }`}
            >
              Particles: {highDensity ? 'High' : 'Normal'}
            </button>
          </div>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 text-slate-500 hover:text-slate-900 font-medium min-h-[36px] whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </section>
    </div>
  );
};
