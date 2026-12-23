import { ComponentId } from './phases';

/** Logical blueprint coordinate space: 1000 x 620 */
export const SCENE_W = 1000;
export const SCENE_H = 620;

export interface Point {
  x: number;
  y: number;
}

/** Shared architectural coordinates for pipes, vessels, and hit boxes */
export const GEO = {
  pool: {
    x: 28,
    y: 224,
    w: 204,
    h: 256,
    baseWaterY: 254,
    minWaterY: 312,
    skimmerPort: { x: 232, y: 274 },
    returnPort: { x: 232, y: 328 },
    mainDrain: { x: 148, y: 480 },
  },
  suction: {
    junctionX: 270,
    junctionY: 418,
    pumpInX: 322,
    drainBottomY: 506,
  },
  pump: {
    potX: 322,
    potY: 356,
    potW: 62,
    potH: 96,
    voluteCx: 420,
    voluteCy: 406,
    voluteR: 34,
    dischargeX: 420,
    dischargeTopY: 196,
  },
  valve: {
    cx: 656,
    cy: 174,
    w: 152,
    h: 64,
    pumpPort: { x: 580, y: 196 },
    returnPort: { x: 580, y: 152 },
    wastePort: { x: 732, y: 174 },
    tankTopLeftPort: { x: 618, y: 206 },
    tankTopRightPort: { x: 694, y: 206 },
    standpipeTop: { x: 656, y: 206 },
  },
  tank: {
    cx: 656,
    topY: 206,
    shoulderY: 294,
    bodyBottomY: 520,
    bottomY: 540,
    halfW: 112,
    sandBaseBottomY: 468,
    sandRestTopY: 356,
    sandMaxFluidTopY: 288,
    gravelBottomY: 512,
    standpipeW: 16,
    lateralY: 488,
  },
  gauge: {
    cx: 530,
    cy: 234,
    r: 28,
  },
  sightGlass: {
    x: 786,
    y: 158,
    w: 68,
    h: 32,
  },
  waste: {
    dropX: 904,
    dropBottomY: 492,
    outfallX: 966,
  },
} as const;

/** Polyline paths along which water particles travel */
export const PATHS = {
  skimmerToPump: [
    { x: GEO.pool.skimmerPort.x, y: GEO.pool.skimmerPort.y },
    { x: GEO.suction.junctionX, y: GEO.pool.skimmerPort.y },
    { x: GEO.suction.junctionX, y: GEO.suction.junctionY },
    { x: GEO.suction.pumpInX, y: GEO.suction.junctionY },
  ] as Point[],

  drainToPump: [
    { x: GEO.pool.mainDrain.x, y: GEO.pool.mainDrain.y },
    { x: GEO.pool.mainDrain.x, y: GEO.suction.drainBottomY },
    { x: GEO.suction.junctionX, y: GEO.suction.drainBottomY },
    { x: GEO.suction.junctionX, y: GEO.suction.junctionY },
    { x: GEO.suction.pumpInX, y: GEO.suction.junctionY },
  ] as Point[],

  pumpToValve: [
    { x: GEO.pump.voluteCx, y: GEO.pump.voluteCy - GEO.pump.voluteR + 4 },
    { x: GEO.pump.dischargeX, y: GEO.pump.dischargeTopY },
    { x: GEO.valve.pumpPort.x, y: GEO.valve.pumpPort.y },
  ] as Point[],

  valveToReturn: [
    { x: GEO.valve.returnPort.x, y: GEO.valve.returnPort.y },
    { x: 300, y: GEO.valve.returnPort.y },
    { x: 300, y: GEO.pool.returnPort.y },
    { x: GEO.pool.returnPort.x, y: GEO.pool.returnPort.y },
  ] as Point[],

  valveToWaste: [
    { x: GEO.valve.wastePort.x, y: GEO.valve.wastePort.y },
    { x: GEO.waste.dropX, y: GEO.valve.wastePort.y },
    { x: GEO.waste.dropX, y: GEO.waste.dropBottomY },
    { x: GEO.waste.outfallX, y: GEO.waste.dropBottomY },
  ] as Point[],

  /** Downward pass inside tank (Filter & Rinse) */
  tankDownLeft: [
    { x: GEO.valve.tankTopLeftPort.x, y: GEO.valve.tankTopLeftPort.y },
    { x: GEO.valve.tankTopLeftPort.x, y: 244 },
    { x: 586, y: 294 },
    { x: 580, y: 368 },
    { x: 586, y: 454 },
    { x: 604, y: GEO.tank.lateralY },
    { x: GEO.tank.cx, y: GEO.tank.lateralY },
    { x: GEO.tank.cx, y: GEO.valve.standpipeTop.y },
  ] as Point[],

  tankDownRight: [
    { x: GEO.valve.tankTopRightPort.x, y: GEO.valve.tankTopRightPort.y },
    { x: GEO.valve.tankTopRightPort.x, y: 244 },
    { x: 726, y: 294 },
    { x: 732, y: 368 },
    { x: 726, y: 454 },
    { x: 708, y: GEO.tank.lateralY },
    { x: GEO.tank.cx, y: GEO.tank.lateralY },
    { x: GEO.tank.cx, y: GEO.valve.standpipeTop.y },
  ] as Point[],

  /** Upward pass inside tank (Backwash) */
  tankUpLeft: [
    { x: GEO.tank.cx, y: GEO.valve.standpipeTop.y },
    { x: GEO.tank.cx, y: GEO.tank.lateralY },
    { x: 598, y: GEO.tank.lateralY },
    { x: 582, y: 448 },
    { x: 576, y: 344 },
    { x: 592, y: 266 },
    { x: GEO.valve.tankTopLeftPort.x, y: GEO.valve.tankTopLeftPort.y },
  ] as Point[],

  tankUpRight: [
    { x: GEO.tank.cx, y: GEO.valve.standpipeTop.y },
    { x: GEO.tank.cx, y: GEO.tank.lateralY },
    { x: 714, y: GEO.tank.lateralY },
    { x: 730, y: 448 },
    { x: 736, y: 344 },
    { x: 720, y: 266 },
    { x: GEO.valve.tankTopRightPort.x, y: GEO.valve.tankTopRightPort.y },
  ] as Point[],
};

export function polylineLength(pts: Point[]): number {
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  }
  return len;
}

export function samplePolyline(
  pts: Point[],
  t: number
): { x: number; y: number; tx: number; ty: number } {
  const clamped = Math.max(0, Math.min(1, t));
  const total = polylineLength(pts);
  let target = clamped * total;

  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i].x - pts[i - 1].x;
    const dy = pts[i].y - pts[i - 1].y;
    const seg = Math.hypot(dx, dy);
    if (target <= seg || i === pts.length - 1) {
      const f = seg > 0 ? Math.min(1, Math.max(0, target / seg)) : 0;
      return {
        x: pts[i - 1].x + dx * f,
        y: pts[i - 1].y + dy * f,
        tx: seg > 0 ? dx / seg : 1,
        ty: seg > 0 ? dy / seg : 0,
      };
    }
    target -= seg;
  }
  return { x: pts[0].x, y: pts[0].y, tx: 1, ty: 0 };
}

/** Interactive hit-test regions in logical canvas coordinates */
export const HIT_BOXES: { id: ComponentId; x: number; y: number; w: number; h: number }[] = [
  { id: 'valve', x: 562, y: 98, w: 188, h: 112 },
  { id: 'sightglass', x: 768, y: 138, w: 106, h: 72 },
  { id: 'tank', x: 540, y: 206, w: 232, h: 338 },
  { id: 'pump', x: 312, y: 342, w: 152, h: 118 },
  { id: 'pool', x: 24, y: 214, w: 212, h: 274 },
];

export function hitTestComponent(lx: number, ly: number): ComponentId | null {
  for (const box of HIT_BOXES) {
    if (lx >= box.x && lx <= box.x + box.w && ly >= box.y && ly <= box.y + box.h) {
      return box.id;
    }
  }
  return null;
}
