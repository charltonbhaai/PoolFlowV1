import React, { useEffect, useRef, useState } from 'react';
import {
  SimState,
  SimulationControls,
  TelemetrySnapshot,
  getTelemetry,
  stepSimulation,
} from '../sim/engine';
import { SCENE_H, SCENE_W, hitTestComponent } from '../sim/geometry';
import { ComponentId } from '../sim/phases';
import { renderScene } from '../sim/renderer';

interface HydraulicCanvasProps {
  simRef: React.MutableRefObject<SimState>;
  controls: SimulationControls;
  showLabels: boolean;
  unitSystem: 'psi' | 'bar';
  selectedComponent: ComponentId | null;
  onSelectComponent: (id: ComponentId | null) => void;
  onTelemetry: (snapshot: TelemetrySnapshot) => void;
}

export const HydraulicCanvas: React.FC<HydraulicCanvasProps> = ({
  simRef,
  controls,
  showLabels,
  unitSystem,
  selectedComponent,
  onSelectComponent,
  onTelemetry,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controlsRef = useRef(controls);
  const optionsRef = useRef({ showLabels, unitSystem, selectedComponent });
  const hoveredRef = useRef<ComponentId | null>(null);
  const [hoveredCursor, setHoveredCursor] = useState(false);

  controlsRef.current = controls;
  optionsRef.current = { showLabels, unitSystem, selectedComponent };

  // Transform pointer event into logical 1000x620 scene coordinates
  const pointerToScene = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width / SCENE_W;
    const scaleY = rect.height / SCENE_H;
    const scale = Math.min(scaleX, scaleY);
    const drawW = SCENE_W * scale;
    const drawH = SCENE_H * scale;
    const offsetX = (rect.width - drawW) / 2;
    const offsetY = (rect.height - drawH) / 2;
    const lx = (e.clientX - rect.left - offsetX) / scale;
    const ly = (e.clientY - rect.top - offsetY) / scale;
    if (lx < 0 || lx > SCENE_W || ly < 0 || ly > SCENE_H) return null;
    return { x: lx, y: ly };
  };

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      const rawDt = (ts - lastTs) / 1000;
      lastTs = ts;
      const dt = prefersReduced ? Math.min(rawDt, 0.016) * 0.45 : rawDt;

      stepSimulation(simRef.current, controlsRef.current, dt);

      // Push throttled telemetry ~8x/sec to keep React renders light
      simRef.current.telemetryAccum += rawDt;
      if (simRef.current.telemetryAccum >= 0.12) {
        simRef.current.telemetryAccum = 0;
        onTelemetry(getTelemetry(simRef.current, controlsRef.current));
      }

      const cw = canvas.width;
      const ch = canvas.height;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, cw, ch);

      const scale = Math.min(cw / SCENE_W, ch / SCENE_H);
      const offsetX = (cw - SCENE_W * scale) / 2;
      const offsetY = (ch - SCENE_H * scale) / 2;
      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);

      renderScene(ctx, simRef.current, controlsRef.current, {
        showLabels: optionsRef.current.showLabels,
        unitSystem: optionsRef.current.unitSystem,
        selectedComponent: optionsRef.current.selectedComponent,
        hoveredComponent: hoveredRef.current,
      });

      ctx.restore();
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [simRef, onTelemetry]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = pointerToScene(e);
    const hit = pt ? hitTestComponent(pt.x, pt.y) : null;
    hoveredRef.current = hit;
    setHoveredCursor(Boolean(hit));
  };

  const handlePointerLeave = () => {
    hoveredRef.current = null;
    setHoveredCursor(false);
  };

  const handleClick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = pointerToScene(e);
    if (!pt) {
      onSelectComponent(null);
      return;
    }
    const hit = hitTestComponent(pt.x, pt.y);
    onSelectComponent(hit === selectedComponent ? null : hit);
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full aspect-[16/10] min-h-[260px] sm:min-h-[360px] lg:min-h-[460px] lg:aspect-auto lg:h-full bg-[#F8FAFC] rounded-2xl border border-slate-200 overflow-hidden select-none"
    >
      <canvas
        ref={canvasRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onClick={handleClick}
        className={`block w-full h-full touch-manipulation ${
          hoveredCursor ? 'cursor-pointer' : 'cursor-default'
        }`}
        aria-label="Interactive pool pump, sand filter, and multiport valve hydraulic simulation diagram"
      />
    </div>
  );
};
