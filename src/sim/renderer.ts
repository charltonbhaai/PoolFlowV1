import {
  DEFAULT_SYSTEM_CONFIG,
  MEDIA_SPECS,
  PIPE_SPECS,
  PUMP_SPECS,
  TANK_SPECS,
} from './config';
import {
  SimState,
  SimulationControls,
  getRouteSample,
  getTankRouteSample,
} from './engine';
import { GEO, PATHS, Point, SCENE_H, SCENE_W, samplePolyline } from './geometry';
import { ComponentId, PHASES } from './phases';

export interface RenderOptions {
  showLabels: boolean;
  selectedComponent: ComponentId | null;
  hoveredComponent: ComponentId | null;
  unitSystem: 'psi' | 'bar';
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function lerpColorRgb(
  c1: [number, number, number],
  c2: [number, number, number],
  t: number
): string {
  const f = Math.max(0, Math.min(1, t));
  const r = Math.round(lerp(c1[0], c2[0], f));
  const g = Math.round(lerp(c1[1], c2[1], f));
  const b = Math.round(lerp(c1[2], c2[2], f));
  return `rgb(${r},${g},${b})`;
}

function strokePolyline(ctx: CanvasRenderingContext2D, pts: Point[]): void {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.stroke();
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function drawFlowChevrons(
  ctx: CanvasRenderingContext2D,
  pts: Point[],
  time: number,
  count: number,
  speedNorm: number,
  color: string
): void {
  if (speedNorm <= 0.02) return;
  for (let i = 0; i < count; i++) {
    const t = ((i / count + time * 0.24 * speedNorm) % 1 + 1) % 1;
    const s = samplePolyline(pts, t);
    const angle = Math.atan2(s.ty, s.tx);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(angle);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.9;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -4);
    ctx.lineTo(2, 0);
    ctx.lineTo(-4, 4);
    ctx.stroke();
    ctx.restore();
  }
}

function drawPipe(
  ctx: CanvasRenderingContext2D,
  pts: Point[],
  outerWidth: number,
  innerFill: string,
  active: boolean
): void {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Subtle ambient shadow
  ctx.save();
  ctx.translate(0, 2);
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.08)';
  ctx.lineWidth = outerWidth + 2;
  strokePolyline(ctx, pts);
  ctx.restore();

  // PVC outer wall casing
  ctx.strokeStyle = active ? '#64748B' : '#94A3B8';
  ctx.lineWidth = outerWidth;
  strokePolyline(ctx, pts);

  // Subtle outer bevel highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = outerWidth - 2;
  strokePolyline(ctx, pts);

  // Inner fluid channel
  ctx.strokeStyle = innerFill;
  ctx.lineWidth = outerWidth - 6;
  strokePolyline(ctx, pts);
}

function drawValveInternals(
  ctx: CanvasRenderingContext2D,
  phaseId: SimulationControls['phase'],
  pumpOn: boolean,
  time: number,
  displayAngleDeg: number
): void {
  const { cx, cy, w, h } = GEO.valve;
  const x = cx - w / 2;
  const y = cy - h / 2;

  // Valve housing shadow
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.1)';
  roundRectPath(ctx, x, y + 3, w, h, 14);
  ctx.fill();
  ctx.restore();

  // Outer fiberglass/ABS body
  const bodyGrad = ctx.createLinearGradient(x, y, x, y + h);
  bodyGrad.addColorStop(0, '#334155');
  bodyGrad.addColorStop(1, '#1E293B');
  ctx.fillStyle = bodyGrad;
  roundRectPath(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Inner cutaway chamber
  ctx.fillStyle = '#0F172A';
  roundRectPath(ctx, x + 7, y + 7, w - 14, h - 14, 10);
  ctx.fill();

  const phase = PHASES[phaseId];
  const isLive = pumpOn && phase.pumpAllowed;
  const activeCyan = isLive ? '#38BDF8' : '#1E3A5F';
  const activeAmber = isLive ? '#F59E0B' : '#452E0A';
  const activeTeal = isLive ? '#2DD4BF' : '#134E4A';

  // Animated internal channel dashed flow
  const drawChannel = (pts: Point[], color: string, dashed = true) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalAlpha = isLive ? 0.85 : 0.45;
    strokePolyline(ctx, pts);
    if (dashed && isLive) {
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 8]);
      ctx.lineDashOffset = -time * 42;
      strokePolyline(ctx, pts);
    }
    ctx.restore();
  };

  // Port anchor points inside chamber
  const pPump = { x: x + 4, y: GEO.valve.pumpPort.y };
  const pReturn = { x: x + 4, y: GEO.valve.returnPort.y };
  const pWaste = { x: x + w - 4, y: GEO.valve.wastePort.y };
  const pTankTopL = { x: GEO.valve.tankTopLeftPort.x, y: y + h - 4 };
  const pTankTopR = { x: GEO.valve.tankTopRightPort.x, y: y + h - 4 };
  const pStand = { x: GEO.valve.standpipeTop.x, y: y + h - 4 };

  if (phaseId === 'filter') {
    drawChannel([pPump, { x: pTankTopL.x, y: pPump.y }, pTankTopL], activeCyan);
    drawChannel([pStand, { x: pStand.x, y: pReturn.y }, pReturn], '#7DD3FC');
    // Block waste port
    ctx.fillStyle = '#475569';
    ctx.fillRect(pWaste.x - 10, pWaste.y - 9, 8, 18);
  } else if (phaseId === 'backwash') {
    drawChannel([pPump, { x: pStand.x, y: pPump.y }, pStand], activeCyan);
    drawChannel([pTankTopR, { x: pTankTopR.x, y: pWaste.y }, pWaste], activeAmber);
    drawChannel([pTankTopL, { x: pTankTopL.x, y: cy - 12 }, { x: pTankTopR.x, y: cy - 12 }, { x: pTankTopR.x, y: pWaste.y }], activeAmber);
    // Block return port
    ctx.fillStyle = '#475569';
    ctx.fillRect(pReturn.x + 2, pReturn.y - 9, 8, 18);
  } else if (phaseId === 'rinse') {
    drawChannel([pPump, { x: pTankTopL.x, y: pPump.y }, pTankTopL], activeCyan);
    drawChannel([pStand, { x: pStand.x, y: pWaste.y }, pWaste], activeTeal);
    ctx.fillStyle = '#475569';
    ctx.fillRect(pReturn.x + 2, pReturn.y - 9, 8, 18);
  } else if (phaseId === 'waste') {
    drawChannel([pPump, { x: 644, y: pPump.y }, { x: 676, y: pWaste.y }, pWaste], activeAmber);
    // Seal tank ports
    ctx.fillStyle = '#64748B';
    ctx.fillRect(pTankTopL.x - 10, y + h - 12, 92, 6);
  } else if (phaseId === 'recirculate') {
    drawChannel([pPump, { x: 616, y: pPump.y }, { x: 616, y: pReturn.y }, pReturn], activeCyan);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(pTankTopL.x - 10, y + h - 12, 92, 6);
    ctx.fillRect(pWaste.x - 10, pWaste.y - 9, 8, 18);
  } else if (phaseId === 'closed') {
    // Red sealing wall blocking pump inlet & all ports
    ctx.fillStyle = '#DC2626';
    roundRectPath(ctx, x + 22, y + 14, w - 44, h - 28, 6);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ALL PORTS SEALED', cx, cy);
  } else {
    // Winterize lifted diverter
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(x + 24, y + 18, w - 48, h - 36);
    ctx.setLineDash([]);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '500 10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('NEUTRAL · AIR VENTED', cx, cy);
  }

  // Top rotary lever pedestal & handle above the valve
  const dialCx = cx;
  const dialCy = y - 16;
  ctx.fillStyle = '#334155';
  ctx.fillRect(dialCx - 12, y - 18, 24, 18);

  // Outer dial collar
  ctx.beginPath();
  ctx.arc(dialCx, dialCy, 22, 0, Math.PI * 2);
  ctx.fillStyle = '#F8FAFC';
  ctx.fill();
  ctx.strokeStyle = phase.accentHex;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Animated rotary lever arm indicator
  ctx.save();
  ctx.translate(dialCx, dialCy);
  const rad = ((displayAngleDeg - 90) * Math.PI) / 180;
  // Subtle rotating compass pointer around the dial ring
  ctx.fillStyle = phase.accentHex;
  ctx.beginPath();
  ctx.arc(Math.cos(rad) * 16, Math.sin(rad) * 16, 4.2, 0, Math.PI * 2);
  ctx.fill();
  // Lever bar
  ctx.fillStyle = '#0F172A';
  roundRectPath(ctx, -34, -4.5, 68, 9, 4.5);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = '#E2E8F0';
  ctx.fill();
  ctx.restore();

  // Top label showing current valve position
  ctx.fillStyle = phase.accentHex;
  ctx.font = '600 11px "Outfit", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(phase.label.toUpperCase(), dialCx, dialCy - 29);
}

function drawSandTank(
  ctx: CanvasRenderingContext2D,
  state: SimState,
  controls: SimulationControls,
  time: number
): void {
  const { cx, topY, shoulderY, bodyBottomY, bottomY, halfW, gravelBottomY, lateralY, standpipeW } =
    GEO.tank;
  const left = cx - halfW;
  const right = cx + halfW;
  const phase = PHASES[controls.phase];

  // Floor stand pedestal
  ctx.fillStyle = '#334155';
  roundRectPath(ctx, cx - 88, bottomY - 10, 176, 16, 4);
  ctx.fill();
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(cx - 102, bottomY + 2, 204, 8);

  // Outer tank shadow
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, bottomY + 12, 108, 7, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.fill();
  ctx.restore();

  // Create fiberglass vessel clip shape
  const traceTankPath = () => {
    ctx.beginPath();
    ctx.moveTo(cx - 60, topY);
    ctx.bezierCurveTo(left - 6, topY + 16, left, shoulderY - 26, left, shoulderY);
    ctx.lineTo(left, bodyBottomY);
    ctx.quadraticCurveTo(left, bottomY, cx, bottomY);
    ctx.quadraticCurveTo(right, bottomY, right, bodyBottomY);
    ctx.lineTo(right, shoulderY);
    ctx.bezierCurveTo(right, shoulderY - 26, right + 6, topY + 16, cx + 60, topY);
    ctx.closePath();
  };

  // Tank interior clip
  ctx.save();
  traceTankPath();
  ctx.clip();

  // Interior background
  const isDrained = controls.phase === 'winterize';
  if (isDrained) {
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(left - 10, topY, halfW * 2 + 20, bottomY - topY);
    // Tiny puddle at bottom
    ctx.fillStyle = 'rgba(14, 165, 233, 0.25)';
    ctx.fillRect(left - 10, bottomY - 24, halfW * 2 + 20, 26);
  } else {
    // Water column inside tank changes slightly with backwash turbidity
    const tankMurk =
      controls.phase === 'backwash' && controls.pumpOn
        ? Math.min(0.85, state.dirtLoad * 1.15)
        : controls.phase === 'rinse' && controls.pumpOn
        ? Math.min(0.35, state.dirtLoad * 0.5)
        : state.poolTurbidity * 0.35;
    const topWaterColor = lerpColorRgb([186, 230, 253], [161, 128, 92], tankMurk);
    const botWaterColor = lerpColorRgb([14, 165, 233], [120, 88, 56], tankMurk);
    const waterGrad = ctx.createLinearGradient(0, topY, 0, bottomY);
    waterGrad.addColorStop(0, topWaterColor);
    waterGrad.addColorStop(1, botWaterColor);
    ctx.fillStyle = waterGrad;
    ctx.fillRect(left - 10, topY, halfW * 2 + 20, bottomY - topY);
  }

  const cfg = controls.config ?? DEFAULT_SYSTEM_CONFIG;
  const mediaSpec = MEDIA_SPECS[cfg.filterMedia];

  // Soft background media bed fill (gives visual volume behind individual grains)
  const sandTopY =
    GEO.tank.sandRestTopY -
    state.sandExpansion * (GEO.tank.sandRestTopY - GEO.tank.sandMaxFluidTopY);
  const sandGrad = ctx.createLinearGradient(0, sandTopY, 0, GEO.tank.sandBaseBottomY);
  const topDirtTint = lerpColorRgb([238, 214, 166], mediaSpec.dirtTintRgb, state.dirtLoad * 0.85);
  sandGrad.addColorStop(0, cfg.filterMedia === 'sand' ? topDirtTint : mediaSpec.bedGradient[0]);
  sandGrad.addColorStop(0.28, mediaSpec.bedGradient[0]);
  sandGrad.addColorStop(1, mediaSpec.bedGradient[1]);
  ctx.globalAlpha = state.sandExpansion > 0.15 ? 0.52 : 0.82;
  ctx.fillStyle = sandGrad;
  ctx.fillRect(left, sandTopY, halfW * 2, GEO.tank.sandBaseBottomY - sandTopY);
  ctx.globalAlpha = 1;

  // Gravel underbed background band
  const gravelGrad = ctx.createLinearGradient(0, GEO.tank.sandBaseBottomY, 0, gravelBottomY + 26);
  gravelGrad.addColorStop(0, '#94A3B8');
  gravelGrad.addColorStop(1, '#64748B');
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = gravelGrad;
  ctx.fillRect(left, GEO.tank.sandBaseBottomY, halfW * 2, gravelBottomY - GEO.tank.sandBaseBottomY + 30);
  ctx.globalAlpha = 1;

  // Pea gravel pebbles
  for (const p of state.gravel) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    const shade = Math.round(115 + p.tone * 58);
    ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 10})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.2)';
    ctx.lineWidth = 0.7;
    ctx.stroke();
    ctx.restore();
  }

  // Individual simulated media grains (silica sand / crushed glass / zeolite)
  const [gLight, gMid, gDark] = mediaSpec.grainPalette;
  for (const g of state.sandGrains) {
    ctx.fillStyle = g.tone < 0.35 ? gLight : g.tone < 0.7 ? gMid : gDark;
    ctx.beginPath();
    ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Trapped silt debris sitting in upper sand bed (or rising during Backwash!)
  for (const s of state.trappedSilt) {
    const baseX = cx + s.nx * (halfW - 14);
    const baseY =
      sandTopY +
      s.ny * (GEO.tank.sandBaseBottomY - sandTopY) * (1 - s.flushProgress);
    const x = s.flushing ? baseX + Math.sin(s.flushProgress * 12 + s.tone * 6) * 10 : baseX;
    const y = s.flushing ? lerp(baseY, topY + 8, s.flushProgress) : baseY;
    ctx.fillStyle = s.tone > 0.5 ? '#6B4226' : '#526A38'; // silt / algae tones
    ctx.globalAlpha = s.flushing ? 1 - s.flushProgress * 0.5 : 0.88;
    ctx.beginPath();
    ctx.arc(x, y, s.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Tank water flow arrows & particles
  if (controls.pumpOn && phase.usesTank && phase.tankFlowDir !== 'none') {
    const dir = phase.tankFlowDir;
    const tankSpeed = state.currentGpm / 60;
    const pColor =
      dir === 'up'
        ? lerpColorRgb([255, 255, 255], [217, 155, 78], state.dirtLoad)
        : '#E0F2FE';

    // Particles travelling along tank streamlines
    for (const p of state.flowParticles) {
      if (p.route !== 'tankLeft' && p.route !== 'tankRight') continue;
      const side = p.route === 'tankLeft' ? 'left' : 'right';
      const s = getTankRouteSample(side, dir, p.t);
      const nx = -s.ty;
      const ny = s.tx;
      const px = s.x + nx * p.offset * 1.4;
      const py = s.y + ny * p.offset * 1.4;
      ctx.fillStyle = p.kind === 'bubble' ? 'rgba(255,255,255,0.85)' : pColor;
      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.arc(px, py, p.size * 1.05, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Subtle directional chevrons inside tank streamlines
    drawFlowChevrons(
      ctx,
      dir === 'down' ? PATHS.tankDownLeft : PATHS.tankUpLeft,
      time,
      4,
      tankSpeed * 0.9,
      dir === 'up' ? 'rgba(255,251,235,0.85)' : 'rgba(255,255,255,0.78)'
    );
    drawFlowChevrons(
      ctx,
      dir === 'down' ? PATHS.tankDownRight : PATHS.tankUpRight,
      time,
      4,
      tankSpeed * 0.9,
      dir === 'up' ? 'rgba(255,251,235,0.85)' : 'rgba(255,255,255,0.78)'
    );
  }

  // Internal Center Standpipe
  ctx.fillStyle = '#E2E8F0';
  ctx.fillRect(cx - standpipeW / 2, topY, standpipeW, lateralY - topY);
  ctx.fillStyle = isDrained
    ? '#CBD5E1'
    : controls.pumpOn && phase.usesTank
    ? phase.tankFlowDir === 'up'
      ? '#38BDF8'
      : '#0EA5E9'
    : '#93C5FD';
  ctx.fillRect(cx - standpipeW / 2 + 3, topY, standpipeW - 6, lateralY - topY);
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(cx - standpipeW / 2, topY, standpipeW, lateralY - topY);

  // Slotted bottom laterals & central hub
  ctx.fillStyle = '#CBD5E1';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.1;
  roundRectPath(ctx, cx - 78, lateralY - 5, 156, 10, 5);
  ctx.fill();
  ctx.stroke();

  // Slotted vents along lateral arms
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.2;
  for (let lx = cx - 68; lx <= cx + 68; lx += 9) {
    if (Math.abs(lx - cx) < 12) continue;
    ctx.beginPath();
    ctx.moveTo(lx, lateralY - 3);
    ctx.lineTo(lx, lateralY + 3);
    ctx.stroke();
  }
  // Hub collar
  ctx.fillStyle = '#64748B';
  roundRectPath(ctx, cx - 14, lateralY - 9, 28, 18, 4);
  ctx.fill();

  // Top Diffuser Umbrella
  ctx.fillStyle = '#475569';
  roundRectPath(ctx, cx - 44, topY + 26, 88, 9, 4);
  ctx.fill();

  // Specular curved fiberglass reflection on left & right walls
  const shine = ctx.createLinearGradient(left, 0, left + 28, 0);
  shine.addColorStop(0, 'rgba(255,255,255,0.45)');
  shine.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = shine;
  ctx.fillRect(left, topY, 28, bottomY - topY);

  ctx.restore();

  // Outer tank rim stroke
  traceTankPath();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Quiet internal media bed captions inside cutaway
  if (controls.pumpOn && controls.phase === 'backwash') {
    ctx.fillStyle = cfg.filterMedia === 'glass' ? 'rgba(15, 23, 42, 0.88)' : 'rgba(255, 251, 235, 0.94)';
    ctx.font = '600 10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`FLUIDIZED ${mediaSpec.label.toUpperCase()} ↑`, cx, Math.max(sandTopY - 8, shoulderY - 6));
  }
}

function drawPoolBasin(
  ctx: CanvasRenderingContext2D,
  state: SimState,
  controls: SimulationControls,
  time: number
): void {
  const { x, y, w, h, baseWaterY, minWaterY, skimmerPort, returnPort, mainDrain } = GEO.pool;
  const waterY = lerp(minWaterY, baseWaterY, state.poolWaterLevel);
  const phase = PHASES[controls.phase];

  // Concrete / tile coping surround
  ctx.fillStyle = '#CBD5E1';
  roundRectPath(ctx, x - 8, y + 6, w + 16, h + 6, 8);
  ctx.fill();
  ctx.fillStyle = '#E2E8F0';
  roundRectPath(ctx, x - 12, y - 6, w + 18, 16, 4);
  ctx.fill();

  // Inner pool cavity (sky wall above waterline)
  ctx.save();
  roundRectPath(ctx, x, y, w, h, 4);
  ctx.clip();

  ctx.fillStyle = '#F1F5F9';
  ctx.fillRect(x, y, w, h);

  // Subtle ceramic tile grid on pool wall above & behind water
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 1;
  for (let ty = y + 18; ty < y + h; ty += 20) {
    ctx.beginPath();
    ctx.moveTo(x, ty);
    ctx.lineTo(x + w, ty);
    ctx.stroke();
  }
  for (let tx = x + 20; tx < x + w; tx += 20) {
    ctx.beginPath();
    ctx.moveTo(tx, y);
    ctx.lineTo(tx, y + h);
    ctx.stroke();
  }

  // Animated water body with live turbidity color shift
  const topClr = lerpColorRgb([125, 211, 252], [116, 152, 118], state.poolTurbidity * 0.72);
  const botClr = lerpColorRgb([2, 132, 199], [72, 108, 76], state.poolTurbidity * 0.72);
  const wg = ctx.createLinearGradient(0, waterY, 0, y + h);
  wg.addColorStop(0, topClr);
  wg.addColorStop(1, botClr);

  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, waterY);
  for (let wx = x; wx <= x + w; wx += 8) {
    const wave =
      Math.sin(wx * 0.065 + time * (controls.pumpOn && phase.returnsToPool ? 4.4 : 1.6)) *
      (controls.pumpOn && phase.returnsToPool ? 3.2 : 1.5);
    ctx.lineTo(wx, waterY + wave);
  }
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fillStyle = wg;
  ctx.fill();

  // Bright meniscus surface highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  for (let wx = x; wx <= x + w; wx += 8) {
    const wave =
      Math.sin(wx * 0.065 + time * (controls.pumpOn && phase.returnsToPool ? 4.4 : 1.6)) *
      (controls.pumpOn && phase.returnsToPool ? 3.2 : 1.5);
    if (wx === x) ctx.moveTo(wx, waterY + wave);
    else ctx.lineTo(wx, waterY + wave);
  }
  ctx.stroke();

  // Return Jet plume streamlines when water is returning to pool
  if (controls.pumpOn && phase.returnsToPool && state.currentGpm > 2) {
    const plumeAlpha = Math.min(0.65, state.currentGpm / 90);
    for (let i = -1; i <= 1; i++) {
      ctx.save();
      ctx.strokeStyle = `rgba(224, 242, 254, ${plumeAlpha})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 9]);
      ctx.lineDashOffset = time * 55;
      ctx.beginPath();
      ctx.moveTo(returnPort.x - 4, returnPort.y + i * 3);
      ctx.quadraticCurveTo(returnPort.x - 62, returnPort.y + i * 16, returnPort.x - 122, returnPort.y + i * 32);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Pool particles (water glints, bubbles, silt, leaves)
  for (const pt of state.poolParticles) {
    ctx.save();
    ctx.translate(pt.x, pt.y);
    if (pt.kind === 'leaf') {
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.hueShift > 0.5 ? '#65A30D' : '#CA8A04';
      ctx.beginPath();
      ctx.ellipse(0, 0, pt.size, pt.size * 0.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(20, 83, 45, 0.35)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-pt.size, 0);
      ctx.lineTo(pt.size, 0);
      ctx.stroke();
    } else if (pt.kind === 'silt') {
      ctx.fillStyle = 'rgba(120, 82, 38, 0.78)';
      ctx.beginPath();
      ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (pt.kind === 'bubble') {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(224, 242, 254, 0.45)';
      ctx.beginPath();
      ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();

  // Outer pool border
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 2.5;
  roundRectPath(ctx, x, y, w, h, 4);
  ctx.stroke();

  // Skimmer box housing on wall
  ctx.fillStyle = '#334155';
  roundRectPath(ctx, skimmerPort.x - 18, skimmerPort.y - 16, 22, 32, 3);
  ctx.fill();
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(skimmerPort.x - 14, skimmerPort.y - 11, 12, 22);

  // Return Jet nozzle fitting
  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(returnPort.x - 2, returnPort.y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = phase.returnsToPool && controls.pumpOn ? '#0EA5E9' : '#64748B';
  ctx.beginPath();
  ctx.arc(returnPort.x - 3, returnPort.y, 4, 0, Math.PI * 2);
  ctx.fill();

  // Main Drain grate at floor
  ctx.fillStyle = '#334155';
  roundRectPath(ctx, mainDrain.x - 20, mainDrain.y - 5, 40, 9, 3);
  ctx.fill();
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 1.2;
  for (let gx = mainDrain.x - 14; gx <= mainDrain.x + 14; gx += 7) {
    ctx.beginPath();
    ctx.moveTo(gx, mainDrain.y - 4);
    ctx.lineTo(gx, mainDrain.y + 3);
    ctx.stroke();
  }
}

function drawPump(
  ctx: CanvasRenderingContext2D,
  state: SimState,
  controls: SimulationControls
): void {
  const { potX, potY, potW, potH, voluteCx, voluteCy, voluteR } = GEO.pump;
  const deadHead = controls.pumpOn && controls.phase === 'closed';
  const shakeX = deadHead ? Math.sin(state.time * 55) * 1.4 : 0;
  const shakeY = deadHead ? Math.cos(state.time * 62) * 1.1 : 0;

  ctx.save();
  ctx.translate(shakeX, shakeY);

  // Concrete equipment pad base
  ctx.fillStyle = '#CBD5E1';
  roundRectPath(ctx, potX - 10, potY + potH - 4, 198, 16, 4);
  ctx.fill();

  // Motor housing on far right of volute
  const motorGrad = ctx.createLinearGradient(0, voluteCy - 26, 0, voluteCy + 26);
  motorGrad.addColorStop(0, '#475569');
  motorGrad.addColorStop(0.5, '#334155');
  motorGrad.addColorStop(1, '#1E293B');
  ctx.fillStyle = motorGrad;
  roundRectPath(ctx, voluteCx + 18, voluteCy - 26, 62, 52, 8);
  ctx.fill();
  // Cooling fins
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 2;
  for (let fy = voluteCy - 18; fy <= voluteCy + 18; fy += 7) {
    ctx.beginPath();
    ctx.moveTo(voluteCx + 24, fy);
    ctx.lineTo(voluteCx + 72, fy);
    ctx.stroke();
  }

  // Transparent Strainer Pot Body
  const isDrained = controls.phase === 'winterize';
  const potGrad = ctx.createLinearGradient(potX, 0, potX + potW, 0);
  potGrad.addColorStop(0, isDrained ? '#E2E8F0' : '#BAE6FD');
  potGrad.addColorStop(0.5, isDrained ? '#F8FAFC' : '#38BDF8');
  potGrad.addColorStop(1, isDrained ? '#CBD5E1' : '#0284C7');
  ctx.fillStyle = potGrad;
  roundRectPath(ctx, potX, potY, potW, potH, 8);
  ctx.fill();

  // Internal Perforated Strainer Basket
  const bx = potX + 8;
  const by = potY + 14;
  const bw = potW - 16;
  const bh = potH - 22;
  ctx.save();
  roundRectPath(ctx, bx, by, bw, bh, 5);
  ctx.strokeStyle = '#F8FAFC';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.clip();

  // Subtle mesh lines
  ctx.strokeStyle = 'rgba(255,255,255,0.42)';
  ctx.lineWidth = 1;
  for (let mx = bx + 7; mx < bx + bw; mx += 7) {
    ctx.beginPath();
    ctx.moveTo(mx, by);
    ctx.lineTo(mx, by + bh);
    ctx.stroke();
  }
  for (let my = by + 9; my < by + bh; my += 9) {
    ctx.beginPath();
    ctx.moveTo(bx, my);
    ctx.lineTo(bx + bw, my);
    ctx.stroke();
  }

  // Caught leaves & coarse debris inside basket
  for (const lf of state.caughtLeaves) {
    ctx.save();
    ctx.translate(bx + lf.rx * bw, by + lf.ry * bh);
    ctx.rotate(lf.rot);
    ctx.fillStyle = lf.tone > 0.5 ? '#65A30D' : '#A16207';
    ctx.beginPath();
    ctx.ellipse(0, 0, lf.size, lf.size * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Strainer pot clear acrylic lid & ring
  ctx.fillStyle = '#334155';
  roundRectPath(ctx, potX - 4, potY - 8, potW + 8, 12, 4);
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2.5;
  roundRectPath(ctx, potX, potY, potW, potH, 8);
  ctx.stroke();

  // Connector throat between strainer & volute
  ctx.fillStyle = isDrained ? '#CBD5E1' : '#0EA5E9';
  ctx.fillRect(potX + potW, voluteCy - 14, voluteCx - (potX + potW), 28);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.strokeRect(potX + potW, voluteCy - 14, voluteCx - (potX + potW), 28);

  // Impeller Volute Cutaway
  ctx.beginPath();
  ctx.arc(voluteCx, voluteCy, voluteR, 0, Math.PI * 2);
  ctx.fillStyle = isDrained ? '#E2E8F0' : deadHead ? '#FCA5A5' : '#0284C7';
  ctx.fill();
  ctx.strokeStyle = deadHead ? '#DC2626' : '#1E293B';
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Rotating curved impeller vanes
  ctx.save();
  ctx.translate(voluteCx, voluteCy);
  ctx.rotate(state.impellerAngle);
  for (let i = 0; i < 6; i++) {
    ctx.rotate((Math.PI * 2) / 6);
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.quadraticCurveTo(16, 8, voluteR - 7, 13);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fillStyle = '#0F172A';
  ctx.fill();
  ctx.restore();

  // Dead-head cavitation ring
  if (deadHead) {
    ctx.beginPath();
    ctx.arc(voluteCx, voluteCy, voluteR + 5 + Math.sin(state.time * 28) * 2, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(220, 38, 38, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  ctx.restore();
}

function drawPressureGauge(
  ctx: CanvasRenderingContext2D,
  state: SimState,
  unitSystem: 'psi' | 'bar'
): void {
  const { cx, cy, r } = GEO.gauge;

  // Brass stem connecting to valve/tank shoulder
  ctx.strokeStyle = '#B45309';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx + r - 3, cy);
  ctx.lineTo(GEO.valve.pumpPort.x + 8, cy);
  ctx.stroke();

  // Gauge housing
  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
  ctx.beginPath();
  ctx.arc(cx, cy + 2, r + 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Color-coded pressure arc zones (0..45 PSI range)
  const startAng = Math.PI * 0.75;
  const sweep = Math.PI * 1.5;
  const drawZone = (fromPsi: number, toPsi: number, color: string) => {
    ctx.beginPath();
    ctx.arc(
      cx,
      cy,
      r - 5,
      startAng + (fromPsi / 45) * sweep,
      startAng + (toPsi / 45) * sweep
    );
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.stroke();
  };
  drawZone(0, 18, '#0EA5E9');
  drawZone(18, 28, '#D97706');
  drawZone(28, 45, '#DC2626');

  // Needle
  const clampedPsi = Math.max(0, Math.min(45, state.currentPsi));
  const needleAng = startAng + (clampedPsi / 45) * sweep;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(needleAng);
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.lineTo(r - 7, 0);
  ctx.stroke();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = '#0F172A';
  ctx.fill();

  // Live crisp readout
  const val = unitSystem === 'psi' ? state.currentPsi.toFixed(0) : (state.currentPsi * 0.06895).toFixed(1);
  ctx.fillStyle = '#0F172A';
  ctx.font = '600 9.5px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${val}`, cx, cy + 16);
}

function drawSightGlass(
  ctx: CanvasRenderingContext2D,
  state: SimState,
  controls: SimulationControls
): void {
  const { x, y, w, h } = GEO.sightGlass;
  const phase = PHASES[controls.phase];
  const isFlowing = controls.pumpOn && phase.dischargesToWaste;

  // Fluid inside sight glass changes visibly from murky brown to crystal clear!
  const waterColor = isFlowing
    ? lerpColorRgb([125, 211, 252], [116, 76, 38], state.sightGlassMurk)
    : controls.phase === 'winterize'
    ? '#F1F5F9'
    : '#E0F2FE';

  ctx.save();
  roundRectPath(ctx, x, y, w, h, 8);
  ctx.fillStyle = waterColor;
  ctx.fill();
  ctx.clip();

  if (isFlowing) {
    // Streaking motion lines & murky specks
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) {
      const sx = x + ((state.time * 95 + i * 22) % (w + 16)) - 8;
      ctx.beginPath();
      ctx.moveTo(sx, y + 6 + i * 6);
      ctx.lineTo(sx + 10, y + 6 + i * 6);
      ctx.stroke();
    }
    const specks = Math.round(state.sightGlassMurk * 18);
    ctx.fillStyle = '#5C3A21';
    for (let i = 0; i < specks; i++) {
      const px = x + ((state.time * 88 + i * 19) % w);
      const py = y + 5 + ((i * 11) % (h - 10));
      ctx.beginPath();
      ctx.arc(px, py, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Cylindrical glass highlight
  const glassShine = ctx.createLinearGradient(0, y, 0, y + h);
  glassShine.addColorStop(0, 'rgba(255,255,255,0.65)');
  glassShine.addColorStop(0.35, 'rgba(255,255,255,0.12)');
  glassShine.addColorStop(1, 'rgba(15,23,42,0.12)');
  ctx.fillStyle = glassShine;
  ctx.fillRect(x, y, w, h);
  ctx.restore();

  // Glass border caps
  roundRectPath(ctx, x, y, w, h, 8);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2.2;
  ctx.stroke();
  ctx.fillStyle = '#475569';
  ctx.fillRect(x - 4, y - 2, 8, h + 4);
  ctx.fillRect(x + w - 4, y - 2, 8, h + 4);
}

function drawDrainOutfall(
  ctx: CanvasRenderingContext2D,
  state: SimState,
  controls: SimulationControls
): void {
  const { outfallX, dropBottomY } = GEO.waste;
  const phase = PHASES[controls.phase];

  // Drain trench basin at bottom right
  ctx.fillStyle = '#CBD5E1';
  roundRectPath(ctx, outfallX - 24, dropBottomY + 26, 56, 26, 4);
  ctx.fill();
  ctx.fillStyle = '#64748B';
  ctx.fillRect(outfallX - 18, dropBottomY + 30, 44, 6);

  // Falling effluent drops
  if (controls.pumpOn && phase.dischargesToWaste) {
    for (const d of state.splashDrops) {
      const alpha = Math.max(0, 1 - d.life / d.maxLife);
      ctx.fillStyle = lerpColorRgb([56, 189, 248], [130, 86, 44], d.murky);
      ctx.globalAlpha = alpha * 0.9;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawCalloutLabel(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  align: CanvasTextAlign = 'center'
): void {
  ctx.font = '600 10.5px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#334155';
  ctx.fillText(text, x, y);
}

function drawComponentHighlight(
  ctx: CanvasRenderingContext2D,
  comp: ComponentId,
  isSelected: boolean
): void {
  const map: Record<ComponentId, { x: number; y: number; w: number; h: number; r: number }> = {
    pool: { x: GEO.pool.x - 14, y: GEO.pool.y - 10, w: GEO.pool.w + 26, h: GEO.pool.h + 24, r: 10 },
    pump: { x: GEO.pump.potX - 12, y: GEO.pump.potY - 12, w: 202, h: 118, r: 12 },
    valve: { x: GEO.valve.cx - 84, y: GEO.valve.cy - 68, w: 168, h: 108, r: 14 },
    tank: { x: GEO.tank.cx - GEO.tank.halfW - 10, y: GEO.tank.topY, w: GEO.tank.halfW * 2 + 20, h: GEO.tank.bottomY - GEO.tank.topY + 18, r: 16 },
    sightglass: { x: GEO.sightGlass.x - 10, y: GEO.sightGlass.y - 10, w: GEO.sightGlass.w + 20, h: GEO.sightGlass.h + 20, r: 10 },
  };
  const b = map[comp];
  ctx.save();
  roundRectPath(ctx, b.x, b.y, b.w, b.h, b.r);
  ctx.strokeStyle = isSelected ? '#0284C7' : 'rgba(2, 132, 199, 0.45)';
  ctx.lineWidth = isSelected ? 2.5 : 1.6;
  ctx.setLineDash(isSelected ? [] : [5, 5]);
  ctx.stroke();
  ctx.restore();
}

export function renderScene(
  ctx: CanvasRenderingContext2D,
  state: SimState,
  controls: SimulationControls,
  options: RenderOptions
): void {
  const phase = PHASES[controls.phase];
  const activeFlow = controls.pumpOn && phase.pumpAllowed && state.currentGpm > 1;
  const speedNorm = activeFlow ? state.currentGpm / 60 : 0;

  // Clean architectural engineering blueprint backdrop
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, SCENE_W, SCENE_H);

  // Subtle precision grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 1;
  for (let gx = 40; gx < SCENE_W; gx += 40) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, SCENE_H);
    ctx.stroke();
  }
  for (let gy = 40; gy < SCENE_H; gy += 40) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(SCENE_W, gy);
    ctx.stroke();
  }

  // Subtle ground datum line
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(20, 548);
  ctx.lineTo(980, 548);
  ctx.stroke();

  const cfg = controls.config ?? DEFAULT_SYSTEM_CONFIG;
  const pipeWidth = PIPE_SPECS[cfg.pipeDiameter].outerWidthPx;
  const mediaLabel = MEDIA_SPECS[cfg.filterMedia].label.toUpperCase();
  const tankLabel = TANK_SPECS[cfg.tankSize].diameterLabel.split('·')[0].trim().toUpperCase();
  const pumpLabel = PUMP_SPECS[cfg.pumpHp].label.toUpperCase();

  // Compute active pipe inner fills
  const idleWater = controls.phase === 'winterize' ? '#E2E8F0' : '#CFE6F5';
  const activeWater = '#0EA5E9';
  const wasteWater = lerpColorRgb([14, 165, 233], [140, 92, 46], state.sightGlassMurk);

  // 1. Background pipes (Suction skimmer/drain, Pump riser, Waste line)
  drawPipe(ctx, PATHS.skimmerToPump, pipeWidth, activeFlow ? activeWater : idleWater, activeFlow);
  drawPipe(ctx, PATHS.drainToPump, pipeWidth, activeFlow ? activeWater : idleWater, activeFlow);
  drawPipe(ctx, PATHS.pumpToValve, pipeWidth, activeFlow ? activeWater : controls.pumpOn && controls.phase === 'closed' ? '#FCA5A5' : idleWater, activeFlow);
  drawPipe(ctx, PATHS.valveToWaste, pipeWidth, activeFlow && phase.dischargesToWaste ? wasteWater : idleWater, activeFlow && phase.dischargesToWaste);

  // 2. Return line with crisp overpass collar over skimmer drop
  drawPipe(ctx, PATHS.valveToReturn, pipeWidth, activeFlow && phase.returnsToPool ? '#0284C7' : idleWater, activeFlow && phase.returnsToPool);

  // Small overpass visual ring where Return line crosses above Skimmer line
  ctx.fillStyle = '#475569';
  ctx.fillRect(256, GEO.pool.returnPort.y - 11, 28, 2);
  ctx.fillRect(256, GEO.pool.returnPort.y + 9, 28, 2);

  // 3. Draw animated water/bubble/silt particles inside active pipes
  for (const p of state.flowParticles) {
    if (p.route === 'tankLeft' || p.route === 'tankRight') continue;

    let routeActive = false;
    let color = '#E0F2FE';
    if (p.route === 'skimmer' || p.route === 'drain' || p.route === 'pumpToValve') {
      routeActive = activeFlow;
      color = p.kind === 'silt' ? '#92623A' : p.kind === 'bubble' ? '#FFFFFF' : '#E0F2FE';
    } else if (p.route === 'return') {
      routeActive = activeFlow && phase.returnsToPool;
      color = p.kind === 'bubble' ? '#FFFFFF' : '#BAE6FD';
    } else if (p.route === 'waste') {
      routeActive = activeFlow && phase.dischargesToWaste;
      color = p.kind === 'silt' || state.sightGlassMurk > 0.35 ? '#FDE68A' : '#E0F2FE';
    }

    if (!routeActive) continue;
    const s = getRouteSample(p.route, p.t);
    const nx = -s.ty;
    const ny = s.tx;
    ctx.fillStyle = color;
    ctx.globalAlpha = p.alpha;
    ctx.beginPath();
    ctx.arc(s.x + nx * p.offset, s.y + ny * p.offset, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Directional chevrons on active pipes
  if (activeFlow) {
    drawFlowChevrons(ctx, PATHS.skimmerToPump, state.time, 2, speedNorm * (0.4 + (controls.skimmerMix / 100) * 0.8), 'rgba(255,255,255,0.82)');
    drawFlowChevrons(ctx, PATHS.drainToPump, state.time, 3, speedNorm * (0.4 + (1 - controls.skimmerMix / 100) * 0.8), 'rgba(255,255,255,0.82)');
    drawFlowChevrons(ctx, PATHS.pumpToValve, state.time, 3, speedNorm, 'rgba(255,255,255,0.85)');
    if (phase.returnsToPool) {
      drawFlowChevrons(ctx, PATHS.valveToReturn, state.time, 4, speedNorm, 'rgba(255,255,255,0.85)');
    }
    if (phase.dischargesToWaste) {
      drawFlowChevrons(ctx, PATHS.valveToWaste, state.time, 4, speedNorm, 'rgba(255,255,255,0.88)');
    }
  }

  // 4. Primary equipment assemblies
  drawPoolBasin(ctx, state, controls, state.time);
  drawPump(ctx, state, controls);
  drawSandTank(ctx, state, controls, state.time);
  drawValveInternals(ctx, controls.phase, controls.pumpOn, state.time, state.valveDisplayAngle);
  drawPressureGauge(ctx, state, options.unitSystem);
  drawSightGlass(ctx, state, controls);
  drawDrainOutfall(ctx, state, controls);

  // 5. Optional crisp component labels
  if (options.showLabels) {
    drawCalloutLabel(ctx, 'POOL BASIN', GEO.pool.x + GEO.pool.w / 2, GEO.pool.y - 22);
    drawCalloutLabel(ctx, `RETURN · ${cfg.pipeDiameter}"`, 436, 132);
    drawCalloutLabel(ctx, 'SKIMMER', GEO.pool.x + GEO.pool.w - 38, GEO.pool.skimmerPort.y - 20);
    drawCalloutLabel(ctx, 'MAIN DRAIN', GEO.pool.mainDrain.x, GEO.suction.drainBottomY + 20);
    drawCalloutLabel(ctx, 'STRAINER BASKET', GEO.pump.potX + GEO.pump.potW / 2, GEO.pump.potY + GEO.pump.potH + 26);
    drawCalloutLabel(ctx, `PUMP · ${pumpLabel}`, GEO.pump.voluteCx + 18, GEO.pump.voluteCy + 64);
    drawCalloutLabel(ctx, `${mediaLabel} · ${tankLabel}`, GEO.tank.cx, GEO.tank.bottomY + 24);
    drawCalloutLabel(ctx, 'SIGHT GLASS', GEO.sightGlass.x + GEO.sightGlass.w / 2, GEO.sightGlass.y - 16);
    drawCalloutLabel(ctx, 'WASTE DRAIN', GEO.waste.outfallX - 4, GEO.waste.dropBottomY + 66);
    drawCalloutLabel(ctx, options.unitSystem.toUpperCase(), GEO.gauge.cx, GEO.gauge.cy + 40);
  }

  // 6. Interactive hover / selected highlight outlines
  if (options.hoveredComponent && options.hoveredComponent !== options.selectedComponent) {
    drawComponentHighlight(ctx, options.hoveredComponent, false);
  }
  if (options.selectedComponent) {
    drawComponentHighlight(ctx, options.selectedComponent, true);
  }

  // 7. Closed valve dead-head banner directly on canvas when pump runs while Closed
  if (controls.pumpOn && controls.phase === 'closed') {
    ctx.save();
    roundRectPath(ctx, 290, 22, 420, 36, 8);
    ctx.fillStyle = '#FEF2F2';
    ctx.fill();
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = '#991B1B';
    ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Valve Closed — Turn Pump Off to Prevent Dead-Head Damage', 500, 40);
    ctx.restore();
  }
}
