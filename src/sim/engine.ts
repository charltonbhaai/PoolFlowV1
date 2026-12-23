import {
  DEFAULT_SYSTEM_CONFIG,
  MEDIA_SPECS,
  PIPE_SPECS,
  PUMP_SPECS,
  SystemConfig,
  TANK_SPECS,
} from './config';
import { GEO, PATHS, polylineLength, samplePolyline } from './geometry';
import { PHASES, PhaseId } from './phases';

export interface SimulationControls {
  phase: PhaseId;
  pumpOn: boolean;
  playing: boolean;
  pumpSpeed: number; // 0..100
  skimmerMix: number; // 0 (100% Main Drain) .. 100 (100% Skimmer)
  highDensity: boolean;
  config?: SystemConfig;
}

export interface TelemetrySnapshot {
  psi: number;
  gpm: number;
  rpm: number;
  dirtLoad: number; // 0..100 (%)
  basketLoad: number; // 0..100 (%)
  poolClarity: number; // 0..100 (%)
  sightGlassClarity: number; // 0..100 (%)
  poolLevelPct: number; // 0..100 (%)
  deadHeadWarning: boolean;
  statusLabel: string;
}

export interface SandGrain {
  /** Normalized horizontal position inside tank (-1..1) */
  nx: number;
  /** Normalized vertical position at rest (0=top of sand, 1=bottom of sand) */
  ny: number;
  /** Current animated position in logical coords */
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  tone: number; // 0..1 color variation
  phaseOffset: number;
}

export interface GravelPebble {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rot: number;
  tone: number;
}

export interface FlowParticle {
  route:
    | 'skimmer'
    | 'drain'
    | 'pumpToValve'
    | 'tankLeft'
    | 'tankRight'
    | 'return'
    | 'waste';
  t: number; // 0..1 along route
  offset: number; // perpendicular offset in px
  speedScale: number;
  size: number;
  kind: 'water' | 'bubble' | 'silt';
  alpha: number;
}

export interface PoolParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  kind: 'water' | 'leaf' | 'silt' | 'bubble';
  rot: number;
  vrot: number;
  hueShift: number;
}

export interface CaughtLeaf {
  rx: number; // relative inside basket 0..1
  ry: number;
  rot: number;
  size: number;
  tone: number;
}

export interface TrappedSilt {
  nx: number; // -0.92..0.92 inside tank
  ny: number; // 0..0.55 near top of sand bed
  size: number;
  tone: number;
  flushing: boolean;
  flushProgress: number;
}

export interface SplashDrop {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  life: number;
  maxLife: number;
  murky: number; // 0..1
}

export interface SimState {
  time: number;
  impellerAngle: number;
  valveDisplayAngle: number;
  sandExpansion: number; // 0..1 smoothed
  currentPsi: number;
  currentGpm: number;
  dirtLoad: number; // 0..1
  basketLoad: number; // 0..1
  poolTurbidity: number; // 0 (crystal clear) .. 1 (murky)
  sightGlassMurk: number; // 0 (clear) .. 1 (murky brown)
  poolWaterLevel: number; // 0 (min/low) .. 1 (normal full)
  sandGrains: SandGrain[];
  gravel: GravelPebble[];
  flowParticles: FlowParticle[];
  poolParticles: PoolParticle[];
  caughtLeaves: CaughtLeaf[];
  trappedSilt: TrappedSilt[];
  splashDrops: SplashDrop[];
  /** Accumulated telemetry push throttle */
  telemetryAccum: number;
}

function rand(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/** Deterministic seeded-like jitter helper */
function buildSandGrains(count: number): SandGrain[] {
  const grains: SandGrain[] = [];
  for (let i = 0; i < count; i++) {
    const nx = rand(-0.94, 0.94);
    const ny = rand(0.02, 0.98);
    // Avoid occupying the exact center standpipe column
    const adjustedNx = Math.abs(nx) < 0.09 ? (nx < 0 ? -0.11 : 0.11) : nx;
    const x = GEO.tank.cx + adjustedNx * (GEO.tank.halfW - 8);
    const y =
      GEO.tank.sandRestTopY +
      ny * (GEO.tank.sandBaseBottomY - GEO.tank.sandRestTopY);
    grains.push({
      nx: adjustedNx,
      ny,
      x,
      y,
      vx: 0,
      vy: 0,
      r: rand(1.4, 2.8),
      tone: Math.random(),
      phaseOffset: rand(0, Math.PI * 2),
    });
  }
  return grains;
}

function buildGravel(count: number): GravelPebble[] {
  const list: GravelPebble[] = [];
  for (let i = 0; i < count; i++) {
    const nx = rand(-0.91, 0.91);
    const adjustedNx = Math.abs(nx) < 0.1 ? (nx < 0 ? -0.12 : 0.12) : nx;
    const x = GEO.tank.cx + adjustedNx * (GEO.tank.halfW - 10);
    const y = rand(GEO.tank.sandBaseBottomY + 4, GEO.tank.gravelBottomY - 4);
    list.push({
      x,
      y,
      rx: rand(4.5, 8.2),
      ry: rand(3.2, 5.2),
      rot: rand(-0.5, 0.5),
      tone: Math.random(),
    });
  }
  return list;
}

function buildFlowParticles(highDensity: boolean): FlowParticle[] {
  const scale = highDensity ? 1.55 : 1.0;
  const routes: { route: FlowParticle['route']; count: number }[] = [
    { route: 'skimmer', count: Math.round(18 * scale) },
    { route: 'drain', count: Math.round(18 * scale) },
    { route: 'pumpToValve', count: Math.round(30 * scale) },
    { route: 'tankLeft', count: Math.round(28 * scale) },
    { route: 'tankRight', count: Math.round(28 * scale) },
    { route: 'return', count: Math.round(36 * scale) },
    { route: 'waste', count: Math.round(42 * scale) },
  ];

  const particles: FlowParticle[] = [];
  for (const { route, count } of routes) {
    for (let i = 0; i < count; i++) {
      const r = Math.random();
      const kind: FlowParticle['kind'] =
        r < 0.16 ? 'bubble' : r < 0.34 ? 'silt' : 'water';
      particles.push({
        route,
        t: Math.random(),
        offset: rand(-5.2, 5.2),
        speedScale: rand(0.84, 1.18),
        size: kind === 'bubble' ? rand(1.9, 3.2) : kind === 'silt' ? rand(2.0, 3.4) : rand(2.2, 3.6),
        kind,
        alpha: rand(0.55, 0.96),
      });
    }
  }
  return particles;
}

function buildPoolParticles(highDensity: boolean): PoolParticle[] {
  const total = highDensity ? 78 : 52;
  const out: PoolParticle[] = [];
  for (let i = 0; i < total; i++) {
    const r = Math.random();
    const kind: PoolParticle['kind'] =
      r < 0.56 ? 'water' : r < 0.78 ? 'bubble' : r < 0.92 ? 'silt' : 'leaf';
    out.push({
      x: rand(GEO.pool.x + 12, GEO.pool.x + GEO.pool.w - 14),
      y: rand(GEO.pool.baseWaterY + 12, GEO.pool.y + GEO.pool.h - 14),
      vx: rand(-8, 8),
      vy: rand(-4, 4),
      size:
        kind === 'leaf'
          ? rand(4.5, 6.8)
          : kind === 'silt'
          ? rand(2.0, 3.2)
          : kind === 'bubble'
          ? rand(1.7, 3.0)
          : rand(2.0, 3.1),
      kind,
      rot: rand(0, Math.PI * 2),
      vrot: rand(-1.5, 1.5),
      hueShift: Math.random(),
    });
  }
  return out;
}

export function createInitialSimState(highDensity: boolean): SimState {
  // Start with a lightly used filter so the user immediately sees trapped debris when they try Backwash!
  const initialSilt: TrappedSilt[] = [];
  for (let i = 0; i < 36; i++) {
    const nx = rand(-0.9, 0.9);
    initialSilt.push({
      nx: Math.abs(nx) < 0.1 ? (nx < 0 ? -0.14 : 0.14) : nx,
      ny: rand(0.02, 0.42),
      size: rand(2.2, 4.0),
      tone: Math.random(),
      flushing: false,
      flushProgress: 0,
    });
  }

  const initialLeaves: CaughtLeaf[] = [];
  for (let i = 0; i < 6; i++) {
    initialLeaves.push({
      rx: rand(0.22, 0.78),
      ry: rand(0.32, 0.85),
      rot: rand(0, Math.PI * 2),
      size: rand(4.5, 6.6),
      tone: Math.random(),
    });
  }

  return {
    time: 0,
    impellerAngle: 0,
    valveDisplayAngle: PHASES.filter.handleAngleDeg,
    sandExpansion: 0,
    currentPsi: 12.2,
    currentGpm: 58,
    dirtLoad: 0.34,
    basketLoad: 0.22,
    poolTurbidity: 0.22,
    sightGlassMurk: 0.08,
    poolWaterLevel: 0.92,
    sandGrains: buildSandGrains(260),
    gravel: buildGravel(68),
    flowParticles: buildFlowParticles(highDensity),
    poolParticles: buildPoolParticles(highDensity),
    caughtLeaves: initialLeaves,
    trappedSilt: initialSilt,
    splashDrops: [],
    telemetryAccum: 0,
  };
}

export function rebuildFlowParticleDensity(state: SimState, highDensity: boolean): void {
  state.flowParticles = buildFlowParticles(highDensity);
  state.poolParticles = buildPoolParticles(highDensity);
}

/** Adds a visible burst of leaves & fine silt into the pool basin */
export function injectDebrisBurst(state: SimState): void {
  state.poolTurbidity = Math.min(1, state.poolTurbidity + 0.38);
  for (let i = 0; i < 24; i++) {
    const isLeaf = i < 9;
    state.poolParticles.push({
      x: rand(GEO.pool.x + 20, GEO.pool.x + GEO.pool.w - 32),
      y: rand(GEO.pool.baseWaterY + 8, GEO.pool.baseWaterY + 64),
      vx: rand(6, 20),
      vy: rand(4, 18),
      size: isLeaf ? rand(5.2, 7.6) : rand(2.2, 3.8),
      kind: isLeaf ? 'leaf' : 'silt',
      rot: rand(0, Math.PI * 2),
      vrot: rand(-2.5, 2.5),
      hueShift: Math.random(),
    });
  }
  // Cap pool particles for steady 60fps performance
  if (state.poolParticles.length > 130) {
    state.poolParticles.splice(0, state.poolParticles.length - 130);
  }
}

export function cleanPumpBasket(state: SimState): void {
  state.basketLoad = 0;
  state.caughtLeaves = [];
}

export function refillPool(state: SimState): void {
  state.poolWaterLevel = 1;
}

function shortestAngleDelta(fromDeg: number, toDeg: number): number {
  let diff = ((toDeg - fromDeg + 540) % 360) - 180;
  return diff;
}

const ROUTE_LENGTHS = {
  skimmer: polylineLength(PATHS.skimmerToPump),
  drain: polylineLength(PATHS.drainToPump),
  pumpToValve: polylineLength(PATHS.pumpToValve),
  tankLeft: polylineLength(PATHS.tankDownLeft),
  tankRight: polylineLength(PATHS.tankDownRight),
  return: polylineLength(PATHS.valveToReturn),
  waste: polylineLength(PATHS.valveToWaste),
};

export function stepSimulation(
  state: SimState,
  controls: SimulationControls,
  rawDt: number
): void {
  const dt = Math.min(rawDt, 0.05);
  state.time += dt;

  const phase = PHASES[controls.phase];
  const speedFrac = controls.pumpOn ? controls.pumpSpeed / 100 : 0;

  // Smooth rotary handle interpolation even when paused for responsive UI feedback
  const angleDiff = shortestAngleDelta(state.valveDisplayAngle, phase.handleAngleDeg);
  state.valveDisplayAngle = (state.valveDisplayAngle + angleDiff * Math.min(1, dt * 10) + 360) % 360;

  if (!controls.playing) return;

  const cfg = controls.config ?? DEFAULT_SYSTEM_CONFIG;
  const mediaSpec = MEDIA_SPECS[cfg.filterMedia];
  const tankSpec = TANK_SPECS[cfg.tankSize];
  const pumpSpec = PUMP_SPECS[cfg.pumpHp];
  const pipeSpec = PIPE_SPECS[cfg.pipeDiameter];
  const volFactor = 18000 / cfg.poolVolumeGal;

  // --- Hydraulic flow & pressure model ---
  const basketPenalty = 1 - state.basketLoad * 0.24;
  const tankResistance = phase.usesTank
    ? mediaSpec.resistanceFactor * tankSpec.resistanceFactor
    : 1;
  const dirtPenalty = phase.usesTank ? 1 - state.dirtLoad * 0.34 : 1;

  let targetGpm = 0;
  let targetPsi = 0;

  if (controls.phase === 'winterize') {
    targetGpm = 0;
    targetPsi = 0;
  } else if (controls.phase === 'closed') {
    targetGpm = 0;
    targetPsi = controls.pumpOn
      ? (18 + speedFrac * 30) * pumpSpec.basePsiScale + Math.sin(state.time * 24) * 1.4
      : 0;
  } else if (controls.pumpOn) {
    const totalRes = Math.max(0.55, phase.resistanceFactor * tankResistance * pipeSpec.frictionFactor);
    const baseMaxGpm = pumpSpec.maxGpm / totalRes;
    targetGpm = Math.max(4, baseMaxGpm * speedFrac * basketPenalty * dirtPenalty);

    // Base head pressure from pump HP, pipe friction, media resistance + dirt load
    const basePsi =
      (3.5 + speedFrac * 10.5 * phase.resistanceFactor * tankResistance) *
      pumpSpec.basePsiScale *
      pipeSpec.frictionFactor;
    const dirtPsi = phase.usesTank ? state.dirtLoad * 13.5 * speedFrac * pumpSpec.basePsiScale : 0;
    const basketDrop = -state.basketLoad * 2.2 * speedFrac;
    targetPsi = Math.max(1.5, basePsi + dirtPsi + basketDrop);
  } else {
    targetGpm = 0;
    targetPsi = phase.usesTank && state.poolWaterLevel > 0.2 ? 0.5 : 0;
  }

  state.currentGpm += (targetGpm - state.currentGpm) * Math.min(1, dt * 6);
  state.currentPsi += (targetPsi - state.currentPsi) * Math.min(1, dt * 6);

  // Spin impeller proportional to pump speed (slightly bogged if dead-headed)
  const spinRate = controls.pumpOn
    ? (controls.phase === 'closed' ? 9 : 4 + speedFrac * 24)
    : 0;
  state.impellerAngle += spinRate * dt;

  // --- Dynamic state evolution (dirt loading, backwash cleaning, draining) ---
  const flowRatio = Math.min(1.4, state.currentGpm / 60);

  if (controls.pumpOn && controls.phase === 'filter') {
    // Filter gradually traps turbidity into media bed
    if (state.poolTurbidity > 0.04) {
      const cleaned = Math.min(
        state.poolTurbidity - 0.04,
        dt * 0.028 * flowRatio * mediaSpec.clarityEfficiency * volFactor
      );
      state.poolTurbidity -= cleaned;
      state.dirtLoad = Math.min(
        1,
        state.dirtLoad + (cleaned * 0.72) / tankSpec.capacityFactor
      );
      if (Math.random() < cleaned * 110 && state.trappedSilt.length < 95) {
        const nx = rand(-0.9, 0.9);
        state.trappedSilt.push({
          nx: Math.abs(nx) < 0.1 ? (nx < 0 ? -0.14 : 0.14) : nx,
          ny: rand(0.02, 0.48),
          size: rand(2.1, 3.8),
          tone: Math.random(),
          flushing: false,
          flushProgress: 0,
        });
      }
    } else if (state.dirtLoad < 0.98) {
      // Very slow natural ambient buildup
      state.dirtLoad = Math.min(1, state.dirtLoad + (dt * 0.004 * flowRatio) / tankSpec.capacityFactor);
    }

    // Strainer basket slowly captures pool leaves
    if (state.poolParticles.some((p) => p.kind === 'leaf') && state.basketLoad < 1) {
      if (Math.random() < dt * 0.25 * flowRatio) {
        state.basketLoad = Math.min(1, state.basketLoad + 0.025);
        if (state.caughtLeaves.length < 24) {
          state.caughtLeaves.push({
            rx: rand(0.18, 0.82),
            ry: rand(0.25, 0.88),
            rot: rand(0, Math.PI * 2),
            size: rand(4.5, 6.5),
            tone: Math.random(),
          });
        }
      }
    }
    // Sight glass stays clear when inactive
    state.sightGlassMurk += (0.04 - state.sightGlassMurk) * Math.min(1, dt * 2.5);
  } else if (controls.pumpOn && controls.phase === 'backwash') {
    // Backwash fluidizes media and flushes trapped silt out sight glass!
    const flushRate = dt * 0.11 * Math.max(0.5, flowRatio) * mediaSpec.backwashFlushFactor;
    const prevDirt = state.dirtLoad;
    state.dirtLoad = Math.max(0, state.dirtLoad - flushRate);

    // Murky effluent peaks immediately when dirt is leaving the media bed
    const targetMurk = Math.min(1, prevDirt * 1.45 + 0.04);
    state.sightGlassMurk += (targetMurk - state.sightGlassMurk) * Math.min(1, dt * 3.8);

    // Gently remove trapped silt particles upward
    if (state.trappedSilt.length > 0 && Math.random() < dt * 10 * Math.max(0.5, flowRatio) * mediaSpec.backwashFlushFactor) {
      const target = state.trappedSilt.find((s) => !s.flushing);
      if (target) target.flushing = true;
    }

    // Pool water slowly drains out based on pool volume
    state.poolWaterLevel = Math.max(0.12, state.poolWaterLevel - dt * 0.014 * flowRatio * volFactor);
  } else if (controls.pumpOn && controls.phase === 'rinse') {
    // Rinse clears remaining cloudy water out the sight glass
    state.sightGlassMurk += (Math.min(0.22, state.dirtLoad * 0.5) + 0.03 - state.sightGlassMurk) * Math.min(1, dt * 2.4);
    state.poolWaterLevel = Math.max(0.12, state.poolWaterLevel - dt * 0.011 * flowRatio * volFactor);
    // Clear any remaining flushing silt
    state.trappedSilt.forEach((s) => {
      if (s.flushing) s.flushProgress += dt * 1.8;
    });
  } else if (controls.pumpOn && controls.phase === 'waste') {
    state.sightGlassMurk += (Math.min(0.85, state.poolTurbidity * 1.1) - state.sightGlassMurk) * Math.min(1, dt * 3);
    state.poolWaterLevel = Math.max(0.08, state.poolWaterLevel - dt * 0.022 * flowRatio * volFactor);
  } else {
    state.sightGlassMurk += (0.04 - state.sightGlassMurk) * Math.min(1, dt * 1.5);
  }

  // Update trapped silt positions during flush
  for (let i = state.trappedSilt.length - 1; i >= 0; i--) {
    const s = state.trappedSilt[i];
    if (s.flushing) {
      s.flushProgress += dt * (0.9 + flowRatio * 0.7);
      if (s.flushProgress >= 1) {
        state.trappedSilt.splice(i, 1);
      }
    }
  }

  // --- Sand bed fluidization physics ---
  const targetExpansion =
    controls.pumpOn && controls.phase === 'backwash'
      ? Math.min(1, 0.35 + speedFrac * 0.65)
      : controls.pumpOn && controls.phase === 'rinse'
      ? 0.14 * speedFrac
      : 0;
  state.sandExpansion += (targetExpansion - state.sandExpansion) * Math.min(1, dt * 2.8);

  const sandHeightRest = GEO.tank.sandBaseBottomY - GEO.tank.sandRestTopY;
  const currentTopY =
    GEO.tank.sandRestTopY -
    state.sandExpansion * (GEO.tank.sandRestTopY - GEO.tank.sandMaxFluidTopY);
  const currentSandHeight = GEO.tank.sandBaseBottomY - currentTopY;

  for (const g of state.sandGrains) {
    if (state.sandExpansion > 0.08 && controls.phase === 'backwash' && controls.pumpOn) {
      // Churning convection loop: grains lift rapidly along center & outer walls and tumble
      const swirl =
        Math.sin(state.time * 4.2 + g.phaseOffset) * 16 * state.sandExpansion;
      const verticalLift =
        Math.cos(state.time * 3.1 + g.phaseOffset * 1.3 + g.nx * 2.4) *
        18 *
        state.sandExpansion;
      const targetX = GEO.tank.cx + g.nx * (GEO.tank.halfW - 9) + swirl * 0.55;
      const targetY =
        currentTopY +
        g.ny * currentSandHeight +
        verticalLift * (1 - g.ny * 0.45);
      g.vx = (targetX - g.x) * 4.2;
      g.vy = (targetY - g.y) * 4.2;
      g.x += g.vx * dt;
      g.y += g.vy * dt;
    } else {
      // Smooth settling & compacting downward
      const compressOffset =
        controls.pumpOn && (controls.phase === 'filter' || controls.phase === 'rinse')
          ? 2.2 * speedFrac
          : 0;
      const targetX = GEO.tank.cx + g.nx * (GEO.tank.halfW - 8);
      const targetY =
        currentTopY +
        g.ny * Math.min(currentSandHeight, sandHeightRest + 60) +
        compressOffset * (1 - g.ny);
      g.x += (targetX - g.x) * Math.min(1, dt * 4.5);
      g.y += (targetY - g.y) * Math.min(1, dt * 4.5);
    }
    // Keep grains clear of central standpipe
    const distCenter = g.x - GEO.tank.cx;
    if (Math.abs(distCenter) < GEO.tank.standpipeW * 0.65) {
      g.x = GEO.tank.cx + (distCenter < 0 ? -1 : 1) * GEO.tank.standpipeW * 0.65;
    }
  }

  // --- Pipe flow particle advection ---
  const skimmerRatio = controls.skimmerMix / 100;
  const drainRatio = 1 - skimmerRatio;
  const activeSuction = controls.pumpOn && phase.pumpAllowed && state.currentGpm > 1;
  const basePxSpeed = 148 * (state.currentGpm / 60);

  for (const p of state.flowParticles) {
    let routeSpeed = 0;
    if (p.route === 'skimmer' && activeSuction) {
      routeSpeed = basePxSpeed * (0.25 + skimmerRatio * 0.95);
    } else if (p.route === 'drain' && activeSuction) {
      routeSpeed = basePxSpeed * (0.25 + drainRatio * 0.95);
    } else if (p.route === 'pumpToValve' && activeSuction) {
      routeSpeed = basePxSpeed * 1.15;
    } else if ((p.route === 'tankLeft' || p.route === 'tankRight') && activeSuction && phase.usesTank) {
      routeSpeed = basePxSpeed * 0.85;
    } else if (p.route === 'return' && activeSuction && phase.returnsToPool) {
      routeSpeed = basePxSpeed * 1.18;
    } else if (p.route === 'waste' && activeSuction && phase.dischargesToWaste) {
      routeSpeed = basePxSpeed * 1.25;
    }

    if (routeSpeed > 0) {
      const len = ROUTE_LENGTHS[p.route];
      p.t += (routeSpeed * p.speedScale * dt) / len;
      if (p.t >= 1) {
        p.t -= 1;
      }
    }
  }

  // --- Pool basin particle kinematics ---
  const poolWaterY =
    GEO.pool.baseWaterY +
    (1 - state.poolWaterLevel) * (GEO.pool.minWaterY - GEO.pool.baseWaterY);
  const poolBottomY = GEO.pool.y + GEO.pool.h - 10;
  const poolLeftX = GEO.pool.x + 10;
  const poolRightX = GEO.pool.x + GEO.pool.w - 10;

  for (const pt of state.poolParticles) {
    let fx = Math.sin(state.time * 0.9 + pt.y * 0.04) * 5;
    let fy = Math.cos(state.time * 0.7 + pt.x * 0.03) * 3;

    if (activeSuction) {
      // Return jet propulsion plume
      if (phase.returnsToPool) {
        const dyJet = pt.y - GEO.pool.returnPort.y;
        const dxJet = GEO.pool.returnPort.x - pt.x;
        if (dxJet > 0 && dxJet < 155 && Math.abs(dyJet) < 42) {
          const strength = (1 - Math.abs(dyJet) / 42) * (1 - dxJet / 155);
          fx -= strength * 78 * flowRatio;
          fy += (dyJet > 0 ? 1 : -1) * strength * 12 * flowRatio;
        }
      }

      // Skimmer surface suction pull
      const dSkim = Math.hypot(GEO.pool.skimmerPort.x - pt.x, GEO.pool.skimmerPort.y - pt.y);
      if (dSkim < 95 && dSkim > 4) {
        const pull = (1 - dSkim / 95) * (18 + 38 * skimmerRatio) * flowRatio;
        fx += ((GEO.pool.skimmerPort.x - pt.x) / dSkim) * pull;
        fy += ((GEO.pool.skimmerPort.y - pt.y) / dSkim) * pull;
      }

      // Main drain bottom suction pull
      const dDrain = Math.hypot(GEO.pool.mainDrain.x - pt.x, GEO.pool.mainDrain.y - pt.y);
      if (dDrain < 105 && dDrain > 4) {
        const pull = (1 - dDrain / 105) * (14 + 34 * drainRatio) * flowRatio;
        fx += ((GEO.pool.mainDrain.x - pt.x) / dDrain) * pull;
        fy += ((GEO.pool.mainDrain.y - pt.y) / dDrain) * pull;
      }
    }

    // Subtle buoyancy for leaves & bubbles
    if (pt.kind === 'bubble') fy -= 14;
    if (pt.kind === 'leaf') fy -= 5;
    if (pt.kind === 'silt') fy += 2.2;

    pt.vx += (fx - pt.vx) * Math.min(1, dt * 3.5);
    pt.vy += (fy - pt.vy) * Math.min(1, dt * 3.5);
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.rot += pt.vrot * dt;

    // Gentle wrap if sucked into skimmer/drain during active flow
    if (activeSuction) {
      const hitSkimmer = pt.x > poolRightX - 4 && Math.abs(pt.y - GEO.pool.skimmerPort.y) < 18;
      const hitDrain = pt.y > poolBottomY - 4 && Math.abs(pt.x - GEO.pool.mainDrain.x) < 18;
      if (hitSkimmer || hitDrain) {
        pt.x = rand(poolLeftX + 12, poolLeftX + 68);
        pt.y = rand(poolWaterY + 18, poolBottomY - 18);
      }
    }

    if (pt.x < poolLeftX) { pt.x = poolLeftX; pt.vx = Math.abs(pt.vx) * 0.6; }
    if (pt.x > poolRightX) { pt.x = poolRightX; pt.vx = -Math.abs(pt.vx) * 0.6; }
    if (pt.y < poolWaterY + 6) { pt.y = poolWaterY + 6; pt.vy = Math.abs(pt.vy) * 0.4; }
    if (pt.y > poolBottomY) { pt.y = poolBottomY; pt.vy = -Math.abs(pt.vy) * 0.4; }
  }

  // --- Waste outfall splash droplets ---
  if (activeSuction && phase.dischargesToWaste) {
    const emitCount = Math.ceil(flowRatio * 2.2);
    for (let i = 0; i < emitCount; i++) {
      if (state.splashDrops.length < 48) {
        state.splashDrops.push({
          x: GEO.waste.outfallX - 4,
          y: GEO.waste.dropBottomY + rand(-4, 4),
          vx: rand(22, 62) * Math.max(0.55, flowRatio),
          vy: rand(-24, 18),
          r: rand(1.8, 3.8),
          life: 0,
          maxLife: rand(0.55, 1.05),
          murky: state.sightGlassMurk,
        });
      }
    }
  }
  for (let i = state.splashDrops.length - 1; i >= 0; i--) {
    const d = state.splashDrops[i];
    d.life += dt;
    d.vy += 170 * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    if (d.life >= d.maxLife || d.y > 560) {
      state.splashDrops.splice(i, 1);
    }
  }
}

export function getTelemetry(state: SimState, controls: SimulationControls): TelemetrySnapshot {
  const cfg = controls.config ?? DEFAULT_SYSTEM_CONFIG;
  const pumpSpec = PUMP_SPECS[cfg.pumpHp];
  const dirtPct = Math.round(state.dirtLoad * 100);
  const backwashDirtThreshold = Math.min(90, Math.max(35, Math.round((cfg.backwashAlertPsi / 13.5) * 100)));
  const deadHeadWarning = controls.pumpOn && controls.phase === 'closed';
  let statusLabel = 'Optimal';
  if (controls.phase === 'winterize') {
    statusLabel = 'Drained / Neutral';
  } else if (deadHeadWarning) {
    statusLabel = 'Dead-Head Pressure';
  } else if (!controls.pumpOn) {
    statusLabel = 'Standby';
  } else if (controls.phase === 'backwash') {
    statusLabel = dirtPct > 15 ? 'Flushing Debris' : 'Clear — Switch to Rinse';
  } else if (controls.phase === 'rinse') {
    statusLabel = 'Settling Media Bed';
  } else if (controls.phase === 'waste') {
    statusLabel = 'Draining to Waste';
  } else if (controls.phase === 'recirculate') {
    statusLabel = 'Bypassing Filter';
  } else if (dirtPct >= backwashDirtThreshold) {
    statusLabel = 'Needs Backwash';
  } else if (dirtPct >= Math.round(backwashDirtThreshold * 0.6)) {
    statusLabel = 'Moderate Load';
  } else {
    statusLabel = 'Clean Flow';
  }

  return {
    psi: Math.round(state.currentPsi * 10) / 10,
    gpm: Math.round(state.currentGpm),
    rpm: controls.pumpOn
      ? Math.round(950 + (controls.pumpSpeed / 100) * (pumpSpec.maxRpm - 950))
      : 0,
    dirtLoad: dirtPct,
    basketLoad: Math.round(state.basketLoad * 100),
    poolClarity: Math.round((1 - state.poolTurbidity) * 100),
    sightGlassClarity: Math.round((1 - state.sightGlassMurk) * 100),
    poolLevelPct: Math.round(state.poolWaterLevel * 100),
    deadHeadWarning,
    statusLabel,
  };
}

/** Helper exported for renderer to draw flow route particles */
export function getRouteSample(route: FlowParticle['route'], t: number) {
  switch (route) {
    case 'skimmer':
      return samplePolyline(PATHS.skimmerToPump, t);
    case 'drain':
      return samplePolyline(PATHS.drainToPump, t);
    case 'pumpToValve':
      return samplePolyline(PATHS.pumpToValve, t);
    case 'tankLeft':
      return samplePolyline(PATHS.tankDownLeft, t);
    case 'tankRight':
      return samplePolyline(PATHS.tankDownRight, t);
    case 'return':
      return samplePolyline(PATHS.valveToReturn, t);
    case 'waste':
      return samplePolyline(PATHS.valveToWaste, t);
  }
}

export function getTankRouteSample(
  side: 'left' | 'right',
  dir: 'down' | 'up',
  t: number
) {
  if (dir === 'up') {
    return samplePolyline(side === 'left' ? PATHS.tankUpLeft : PATHS.tankUpRight, t);
  }
  return samplePolyline(side === 'left' ? PATHS.tankDownLeft : PATHS.tankDownRight, t);
}
