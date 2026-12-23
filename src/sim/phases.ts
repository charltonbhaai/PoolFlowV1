export type PhaseId =
  | 'filter'
  | 'backwash'
  | 'rinse'
  | 'waste'
  | 'recirculate'
  | 'closed'
  | 'winterize';

export type ComponentId =
  | 'pool'
  | 'pump'
  | 'valve'
  | 'tank'
  | 'sightglass';

export interface PhaseConfig {
  id: PhaseId;
  label: string;
  shortLabel: string;
  handleAngleDeg: number; // Rotary dial orientation
  summary: string;
  whenToUse: string;
  flowPath: string[];
  /** Relative flow resistance multiplier (lower = freer flow) */
  resistanceFactor: number;
  /** Whether the pump should normally be ON in this phase */
  pumpAllowed: boolean;
  /** Whether water flows into the sand tank */
  usesTank: boolean;
  /** Direction inside sand bed: 'down' | 'up' | 'none' */
  tankFlowDir: 'down' | 'up' | 'none';
  /** Whether water returns to the pool */
  returnsToPool: boolean;
  /** Whether water exits through the waste sight glass */
  dischargesToWaste: boolean;
  /** Whether tank traps fine debris from water */
  trapsDebris: boolean;
  /** Whether trapped debris is lifted and flushed out */
  flushesDebris: boolean;
  /** Accent color used with explicit text label */
  accentHex: string;
  badgeText: string;
  warningText?: string;
}

export const PHASE_ORDER: PhaseId[] = [
  'filter',
  'backwash',
  'rinse',
  'waste',
  'recirculate',
  'closed',
  'winterize',
];

export const PHASES: Record<PhaseId, PhaseConfig> = {
  filter: {
    id: 'filter',
    label: 'Filter',
    shortLabel: 'Filter',
    handleAngleDeg: 0,
    summary:
      'Water enters the top of the sand bed, percolates downward through silica sand and gravel to trap fine silt, then climbs the center standpipe back to the pool.',
    whenToUse: 'Everyday circulation and normal cleaning (8–12 hours daily).',
    flowPath: ['Pool', 'Pump Basket', 'Valve', 'Sand Bed ↓', 'Standpipe ↑', 'Return'],
    resistanceFactor: 1.0,
    pumpAllowed: true,
    usesTank: true,
    tankFlowDir: 'down',
    returnsToPool: true,
    dischargesToWaste: false,
    trapsDebris: true,
    flushesDebris: false,
    accentHex: '#0284C7',
    badgeText: 'Normal Filtration',
  },
  backwash: {
    id: 'backwash',
    label: 'Backwash',
    shortLabel: 'Backwash',
    handleAngleDeg: 180,
    summary:
      'Flow reverses down the center standpipe and pushes upward through the bottom laterals, lifting and churning the sand bed to flush trapped debris out the waste line.',
    whenToUse: 'When pressure rises 8–10 PSI above clean baseline (run 2–3 min until sight glass clears).',
    flowPath: ['Pool', 'Pump Basket', 'Valve', 'Standpipe ↓', 'Sand Bed ↑', 'Waste'],
    resistanceFactor: 0.92,
    pumpAllowed: true,
    usesTank: true,
    tankFlowDir: 'up',
    returnsToPool: false,
    dischargesToWaste: true,
    trapsDebris: false,
    flushesDebris: true,
    accentHex: '#B45309',
    badgeText: 'Reverse Cleaning',
  },
  rinse: {
    id: 'rinse',
    label: 'Rinse',
    shortLabel: 'Rinse',
    handleAngleDeg: 120,
    summary:
      'Water flows downward to re-pack and settle the fluidized sand grains, while sending residual cloudy water out the waste pipe instead of back into the pool.',
    whenToUse: 'Always run 30–60 seconds immediately after Backwash before returning to Filter.',
    flowPath: ['Pool', 'Pump Basket', 'Valve', 'Sand Bed ↓', 'Standpipe ↑', 'Waste'],
    resistanceFactor: 0.96,
    pumpAllowed: true,
    usesTank: true,
    tankFlowDir: 'down',
    returnsToPool: false,
    dischargesToWaste: true,
    trapsDebris: false,
    flushesDebris: false,
    accentHex: '#0D9488',
    badgeText: 'Settle & Flush',
  },
  waste: {
    id: 'waste',
    label: 'Waste',
    shortLabel: 'Waste',
    handleAngleDeg: 240,
    summary:
      'Bypasses the sand filter tank completely, pumping pool water directly out through the sight glass and drain line.',
    whenToUse: 'Vacuuming heavy algae/sludge or lowering high water levels after heavy rain.',
    flowPath: ['Pool', 'Pump Basket', 'Valve Bypass', 'Sight Glass', 'Waste Drain'],
    resistanceFactor: 0.72,
    pumpAllowed: true,
    usesTank: false,
    tankFlowDir: 'none',
    returnsToPool: false,
    dischargesToWaste: true,
    trapsDebris: false,
    flushesDebris: false,
    accentHex: '#D97706',
    badgeText: 'Filter Bypass · Drain',
  },
  recirculate: {
    id: 'recirculate',
    label: 'Recirculate',
    shortLabel: 'Recirc',
    handleAngleDeg: 60,
    summary:
      'Bypasses the filter media and loops water straight back to the pool return jets for maximum flow velocity without filtration.',
    whenToUse: 'Fast chemical mixing, shock treatments, or circulating when the filter needs repair.',
    flowPath: ['Pool', 'Pump Basket', 'Valve Bypass', 'Pool Return'],
    resistanceFactor: 0.70,
    pumpAllowed: true,
    usesTank: false,
    tankFlowDir: 'none',
    returnsToPool: true,
    dischargesToWaste: false,
    trapsDebris: false,
    flushesDebris: false,
    accentHex: '#0EA5E9',
    badgeText: 'Filter Bypass · Loop',
  },
  closed: {
    id: 'closed',
    label: 'Closed',
    shortLabel: 'Closed',
    handleAngleDeg: 300,
    summary:
      'Seals every port inside the multiport valve body so water cannot enter or leave the filter tank or return line.',
    whenToUse: 'Only with the pump OFF during pump basket cleaning or equipment maintenance.',
    flowPath: ['Pool', 'Pump Basket', 'Blocked at Valve'],
    resistanceFactor: 100,
    pumpAllowed: false,
    usesTank: false,
    tankFlowDir: 'none',
    returnsToPool: false,
    dischargesToWaste: false,
    trapsDebris: false,
    flushesDebris: false,
    accentHex: '#DC2626',
    badgeText: 'Ports Sealed',
    warningText: 'Never run the pump while Closed — dead-head pressure spikes rapidly and can damage seals or pipes.',
  },
  winterize: {
    id: 'winterize',
    label: 'Winterize',
    shortLabel: 'Winter',
    handleAngleDeg: 30,
    summary:
      'Lifts the internal diverter rotor slightly off the spider gasket to vent air, protect the seal from flattening, and let residual water drain.',
    whenToUse: 'Off-season storage after draining the tank and blowing out plumbing lines (pump OFF).',
    flowPath: ['Air Vented', 'Ports Open (Static)', 'Tank Drained'],
    resistanceFactor: 100,
    pumpAllowed: false,
    usesTank: false,
    tankFlowDir: 'none',
    returnsToPool: false,
    dischargesToWaste: false,
    trapsDebris: false,
    flushesDebris: false,
    accentHex: '#64748B',
    badgeText: 'Off-Season Neutral',
  },
};

export interface ComponentInfo {
  id: ComponentId;
  title: string;
  roleByPhase: Record<PhaseId, string>;
}

export const COMPONENT_INFO: Record<ComponentId, ComponentInfo> = {
  pool: {
    id: 'pool',
    title: 'Pool Basin, Skimmer & Return',
    roleByPhase: {
      filter: 'Water exits via the surface skimmer and bottom main drain, then returns filtered through the wall jet.',
      backwash: 'Water is pulled from the pool to push upward through the sand bed and exits permanently to waste, lowering water level.',
      rinse: 'Draw pulls pool water downward through the sand to settle the bed, slowly lowering pool depth.',
      waste: 'Direct drain mode pulls water out through the skimmer/drain without sending anything back to the return jet.',
      recirculate: 'High-velocity loop pushes unfiltered water strongly back through the wall return jet for chemical mixing.',
      closed: 'No water enters or leaves the pool while the valve is sealed.',
      winterize: 'Water level sits below the skimmer line to prevent freeze expansion inside the plumbing.',
    },
  },
  pump: {
    id: 'pump',
    title: 'Strainer Basket & Impeller Pump',
    roleByPhase: {
      filter: 'Coarse leaves catch in the clear strainer basket while the impeller pressurizes water up into the multiport valve.',
      backwash: 'Pushes high-volume flow up into the valve so the reversed tank stream fluidizes the sand bed cleanly.',
      rinse: 'Drives downward settling pressure across the freshly stirred sand media.',
      waste: 'Delivers maximum bypass flow straight out the waste pipe with minimal head loss.',
      recirculate: 'Produces the highest flow rate (GPM) because the sand bed restriction is bypassed.',
      closed: 'WARNING: Impeller dead-heads against the sealed valve, churning water in place and spiking housing pressure.',
      winterize: 'Pump must remain powered off with drain plugs removed for freeze protection.',
    },
  },
  valve: {
    id: 'valve',
    title: '6-Way Multiport Valve',
    roleByPhase: {
      filter: 'Routes pump output into the top diffuser and directs clean standpipe water left to the pool return line.',
      backwash: 'Reverses internal chambers so pump flow goes straight down the center standpipe and out the waste port.',
      rinse: 'Directs water down over the sand bed just like Filter mode, but switches the standpipe exit to Waste.',
      waste: 'Connects the Pump inlet port directly to the Waste exit port, completely sealing off the filter tank.',
      recirculate: 'Connects the Pump inlet port straight across to the Return line, skipping the sand tank.',
      closed: 'Rotates the internal diverter block over all open ports to isolate the filter vessel.',
      winterize: 'Suspends the diverter rotor in neutral halfway between ports to protect the spider gasket.',
    },
  },
  tank: {
    id: 'tank',
    title: 'Silica Sand Filter Tank',
    roleByPhase: {
      filter: 'Traps fine dirt, pollen, and algae particles (20–40 microns) inside the top layer of silica sand, gradually raising PSI.',
      backwash: 'Upward water jets expand and fluidize the sand grains above the pea gravel, shaking trapped debris loose.',
      rinse: 'Compacts and levels the suspended sand grains tightly back over the gravel underbed before filtering resumes.',
      waste: 'Isolated from flow — tank water stays calm and pressurized debris remains untouched.',
      recirculate: 'Isolated from flow — water skips the media bed entirely.',
      closed: 'Tank ports are sealed; internal water remains static.',
      winterize: 'Tank is drained and vented through the neutral valve to prevent freeze damage.',
    },
  },
  sightglass: {
    id: 'sightglass',
    title: 'Waste Sight Glass & Drain',
    roleByPhase: {
      filter: 'Static and clear — closed off from the pressurized filtration loop.',
      backwash: 'Shows real-time backwash water clarity. Keep backwashing until murky brown water clears up.',
      rinse: 'Displays residual cloudy water flushing out before switching cleanly back to Filter.',
      waste: 'Shows full-speed bypassed pool water draining away.',
      recirculate: 'Static — waste port is blocked during recirculation.',
      closed: 'Static and sealed.',
      winterize: 'Open to air / drained dry for winter storage.',
    },
  },
};
