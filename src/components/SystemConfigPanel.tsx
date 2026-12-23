import React from 'react';
import { RotateCcw } from 'lucide-react';
import {
  FilterMediaId,
  MEDIA_SPECS,
  PIPE_SPECS,
  POOL_VOLUMES,
  PUMP_SPECS,
  PipeDiameterId,
  PoolVolumeId,
  PumpHpId,
  SystemConfig,
  TANK_SPECS,
  TankSizeId,
} from '../sim/config';

interface SystemConfigPanelProps {
  config: SystemConfig;
  unitSystem: 'psi' | 'bar';
  onChange: (next: Partial<SystemConfig>) => void;
  onReset: () => void;
}

const MEDIA_ORDER: FilterMediaId[] = ['sand', 'glass', 'zeolite'];
const TANK_ORDER: TankSizeId[] = ['compact', 'standard', 'commercial'];
const PUMP_ORDER: PumpHpId[] = ['0.75', '1.5', '2.0', '3.0'];
const PIPE_ORDER: PipeDiameterId[] = ['1.5', '2.0'];

export const SystemConfigPanel: React.FC<SystemConfigPanelProps> = ({
  config,
  unitSystem,
  onChange,
  onReset,
}) => {
  const alertDisplay =
    unitSystem === 'psi'
      ? `+${config.backwashAlertPsi} PSI`
      : `+${(config.backwashAlertPsi * 0.06895).toFixed(2)} bar`;

  return (
    <section
      id="system-config"
      aria-label="System Configuration"
      className="space-y-5 scroll-mt-20"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h3 className="font-display text-base font-semibold text-slate-900">
            System Configuration
          </h3>
          <p className="text-sm text-slate-600">
            Adjust equipment specs to immediately update flow rates, pressure curves, backwash speed, and the cutaway diagram.
          </p>
        </div>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Reset Defaults</span>
        </button>
      </div>

      {/* System Name */}
      <div className="max-w-sm space-y-1.5">
        <label htmlFor="sys-name-input" className="block text-xs font-semibold text-slate-700">
          Profile Name
        </label>
        <input
          id="sys-name-input"
          type="text"
          maxLength={40}
          value={config.systemName}
          onChange={(e) => onChange({ systemName: e.target.value })}
          className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600/30 focus:border-sky-600"
        />
      </div>

      {/* Filter Media Selector */}
      <div className="space-y-2">
        <div className="text-xs font-semibold text-slate-700">Filter Media</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {MEDIA_ORDER.map((id) => {
            const spec = MEDIA_SPECS[id];
            const active = config.filterMedia === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onChange({ filterMedia: id })}
                aria-pressed={active}
                className={`text-left p-3.5 rounded-xl border transition-colors min-h-[44px] ${
                  active
                    ? 'border-sky-600 bg-sky-50/70'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-semibold text-slate-900">
                    {spec.label}
                  </span>
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-slate-300/80 shrink-0"
                    style={{ backgroundColor: spec.grainPalette[1] }}
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-0.5 text-[11px] font-mono text-slate-500">
                  {spec.micronRating}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {spec.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Equipment Sizing Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 pt-2">
        {/* Tank Size */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-700">Filter Tank Size</div>
          <div className="flex flex-col gap-1.5">
            {TANK_ORDER.map((id) => {
              const spec = TANK_SPECS[id];
              const active = config.tankSize === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChange({ tankSize: id })}
                  aria-pressed={active}
                  className={`min-h-[42px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                    active
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="text-xs font-semibold">{spec.label}</span>
                  <span
                    className={`text-[11px] font-mono whitespace-nowrap ${
                      active ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {spec.diameterLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Pump Motor Size */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-700">Pump Motor</div>
          <div className="grid grid-cols-2 gap-1.5">
            {PUMP_ORDER.map((id) => {
              const spec = PUMP_SPECS[id];
              const active = config.pumpHp === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChange({ pumpHp: id })}
                  aria-pressed={active}
                  className={`min-h-[42px] px-2.5 py-2 rounded-xl border text-center transition-colors ${
                    active
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-semibold">{spec.label}</div>
                  <div
                    className={`text-[10px] font-mono tabular-nums ${
                      active ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {unitSystem === 'psi'
                      ? `${spec.maxGpm} GPM`
                      : `${Math.round(spec.maxGpm * 3.785)} L/m`}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Plumbing Diameter */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-700">Plumbing Diameter</div>
          <div className="flex flex-col gap-1.5">
            {PIPE_ORDER.map((id) => {
              const spec = PIPE_SPECS[id];
              const active = config.pipeDiameter === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChange({ pipeDiameter: id })}
                  aria-pressed={active}
                  className={`min-h-[42px] px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                    active
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="text-xs font-semibold">{spec.label}</span>
                  <span
                    className={`text-[11px] font-mono ${
                      active ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {id === '2.0' ? 'Low Loss' : 'Standard'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Pool Volume & Alert Threshold */}
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-700">Pool Volume</div>
            <div className="flex flex-col gap-1.5">
              {POOL_VOLUMES.map((item) => {
                const active = config.poolVolumeGal === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChange({ poolVolumeGal: item.id as PoolVolumeId })}
                    aria-pressed={active}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-medium text-left transition-colors ${
                      active
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {unitSystem === 'psi' ? item.galLabel : item.lLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="bw-threshold-slider" className="font-semibold text-slate-700">
                Backwash Alert
              </label>
              <span className="font-mono tabular-nums text-slate-600">{alertDisplay}</span>
            </div>
            <input
              id="bw-threshold-slider"
              type="range"
              min={5}
              max={12}
              step={1}
              value={config.backwashAlertPsi}
              onChange={(e) => onChange({ backwashAlertPsi: Number(e.target.value) })}
              className="hydraulic-slider"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
