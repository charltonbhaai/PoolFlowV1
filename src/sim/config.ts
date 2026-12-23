export type FilterMediaId = 'sand' | 'glass' | 'zeolite';
export type TankSizeId = 'compact' | 'standard' | 'commercial';
export type PumpHpId = '0.75' | '1.5' | '2.0' | '3.0';
export type PipeDiameterId = '1.5' | '2.0';
export type PoolVolumeId = 10000 | 18000 | 30000;
export type AndroidOrientation = 'portrait' | 'landscape' | 'any';

export interface SystemConfig {
  systemName: string;
  filterMedia: FilterMediaId;
  tankSize: TankSizeId;
  pumpHp: PumpHpId;
  pipeDiameter: PipeDiameterId;
  poolVolumeGal: PoolVolumeId;
  /** Backwash recommendation threshold in PSI above clean baseline */
  backwashAlertPsi: number;
  /** Android APK export settings */
  apkAppName: string;
  apkPackageId: string;
  apkVersion: string;
  apkOrientation: AndroidOrientation;
}

export const DEFAULT_SYSTEM_CONFIG: SystemConfig = {
  systemName: 'Backyard Sand System',
  filterMedia: 'sand',
  tankSize: 'standard',
  pumpHp: '1.5',
  pipeDiameter: '1.5',
  poolVolumeGal: 18000,
  backwashAlertPsi: 8,
  apkAppName: 'PoolFlow',
  apkPackageId: 'com.poolflow.simulator',
  apkVersion: '1.0.0',
  apkOrientation: 'any',
};

export interface MediaSpec {
  id: FilterMediaId;
  label: string;
  micronRating: string;
  description: string;
  resistanceFactor: number;
  clarityEfficiency: number;
  backwashFlushFactor: number;
  grainPalette: [string, string, string];
  bedGradient: [string, string];
  dirtTintRgb: [number, number, number];
}

export const MEDIA_SPECS: Record<FilterMediaId, MediaSpec> = {
  sand: {
    id: 'sand',
    label: 'Silica Sand',
    micronRating: '20–40 µm',
    description: 'Classic #20 pool-grade silica sand. Reliable everyday filtration and simple backwashing.',
    resistanceFactor: 1.0,
    clarityEfficiency: 1.0,
    backwashFlushFactor: 1.0,
    grainPalette: ['#F5E1B5', '#DEC080', '#BE9C5A'],
    bedGradient: ['#E6CA8E', '#C9A96A'],
    dirtTintRgb: [138, 102, 62],
  },
  glass: {
    id: 'glass',
    label: 'Crushed Glass',
    micronRating: '5–15 µm',
    description: 'Recycled glass media resists channeling and clears faster during backwash using less water.',
    resistanceFactor: 0.9,
    clarityEfficiency: 1.32,
    backwashFlushFactor: 1.35,
    grainPalette: ['#E0F2FE', '#BAE6FD', '#7DD3FC'],
    bedGradient: ['#BAE6FD', '#7DD3FC'],
    dirtTintRgb: [100, 116, 139],
  },
  zeolite: {
    id: 'zeolite',
    label: 'Zeolite Mineral',
    micronRating: '3–5 µm',
    description: 'Microporous volcanic mineral that captures ultra-fine silt and ammonia with higher bed resistance.',
    resistanceFactor: 1.12,
    clarityEfficiency: 1.48,
    backwashFlushFactor: 0.88,
    grainPalette: ['#E7E5E4', '#D6D3D1', '#A8A29E'],
    bedGradient: ['#D6D3D1', '#A8A29E'],
    dirtTintRgb: [113, 96, 72],
  },
};

export interface TankSpec {
  id: TankSizeId;
  label: string;
  diameterLabel: string;
  capacityFactor: number; // Higher = slower dirt % rise
  resistanceFactor: number;
  widthScale: number; // Visual width multiplier
}

export const TANK_SPECS: Record<TankSizeId, TankSpec> = {
  compact: {
    id: 'compact',
    label: 'Compact',
    diameterLabel: '16 in · 100 lb',
    capacityFactor: 0.68,
    resistanceFactor: 1.12,
    widthScale: 0.86,
  },
  standard: {
    id: 'standard',
    label: 'Standard',
    diameterLabel: '24 in · 300 lb',
    capacityFactor: 1.0,
    resistanceFactor: 1.0,
    widthScale: 1.0,
  },
  commercial: {
    id: 'commercial',
    label: 'Large',
    diameterLabel: '30 in · 600 lb',
    capacityFactor: 1.45,
    resistanceFactor: 0.9,
    widthScale: 1.08,
  },
};

export interface PumpSpec {
  id: PumpHpId;
  label: string;
  maxGpm: number;
  basePsiScale: number;
  maxRpm: number;
}

export const PUMP_SPECS: Record<PumpHpId, PumpSpec> = {
  '0.75': { id: '0.75', label: '0.75 HP', maxGpm: 58, basePsiScale: 0.82, maxRpm: 3000 },
  '1.5': { id: '1.5', label: '1.5 HP', maxGpm: 88, basePsiScale: 1.0, maxRpm: 3450 },
  '2.0': { id: '2.0', label: '2.0 HP', maxGpm: 112, basePsiScale: 1.16, maxRpm: 3450 },
  '3.0': { id: '3.0', label: '3.0 HP', maxGpm: 138, basePsiScale: 1.32, maxRpm: 3450 },
};

export interface PipeSpec {
  id: PipeDiameterId;
  label: string;
  frictionFactor: number; // Lower = freer flow
  outerWidthPx: number;
}

export const PIPE_SPECS: Record<PipeDiameterId, PipeSpec> = {
  '1.5': { id: '1.5', label: '1.5 in PVC', frictionFactor: 1.0, outerWidthPx: 18 },
  '2.0': { id: '2.0', label: '2.0 in PVC', frictionFactor: 0.84, outerWidthPx: 22 },
};

export const POOL_VOLUMES: { id: PoolVolumeId; galLabel: string; lLabel: string }[] = [
  { id: 10000, galLabel: '10,000 gal', lLabel: '37,850 L' },
  { id: 18000, galLabel: '18,000 gal', lLabel: '68,140 L' },
  { id: 30000, galLabel: '30,000 gal', lLabel: '113,560 L' },
];
