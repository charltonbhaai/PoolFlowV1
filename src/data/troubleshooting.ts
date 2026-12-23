import { PhaseId } from '../sim/phases';

export type TroubleCategoryId =
  | 'all'
  | 'pressure'
  | 'clarity'
  | 'valve'
  | 'care';

export interface TroubleArticle {
  id: string;
  category: Exclude<TroubleCategoryId, 'all'>;
  categoryLabel: string;
  question: string;
  quickSummary: string;
  likelyCauses: string[];
  steps: string[];
  severity: 'routine' | 'attention' | 'urgent';
  severityLabel: string;
  actionLabel?: string;
  actionPhase?: PhaseId;
  /** Optional action to jump to system config instead of changing phase */
  actionType?: 'phase' | 'config' | 'debris';
}

export const TROUBLE_CATEGORIES: { id: TroubleCategoryId; label: string }[] = [
  { id: 'all', label: 'All Topics' },
  { id: 'pressure', label: 'Pressure & Flow' },
  { id: 'clarity', label: 'Water Clarity' },
  { id: 'valve', label: 'Valve & Leaks' },
  { id: 'care', label: 'Noise & Care' },
];

export const TROUBLESHOOTING_ARTICLES: TroubleArticle[] = [
  {
    id: 'high-pressure',
    category: 'pressure',
    categoryLabel: 'Pressure & Flow',
    question: 'Why is my filter tank pressure higher than normal?',
    quickSummary:
      'A rise of 8–10 PSI above your clean baseline means debris is restricting water passing through the media bed.',
    likelyCauses: [
      'Trapped dirt, pollen, or algae coating the top of the sand, glass, or zeolite bed',
      'Return eyeball jets partially blocked or closed',
      'Valve accidentally positioned on Closed while the pump is running (rapid spike)',
    ],
    steps: [
      'Check that your multiport valve is on Filter and all return line valves are fully open.',
      'Power off the pump, rotate the handle to Backwash, and turn the pump back on for 2–3 minutes until the sight glass runs clear.',
      'Power off again, switch to Rinse for 30–60 seconds to resettle the media bed, then return to Filter.',
      'Verify pressure drops back near your clean starting reading.',
    ],
    severity: 'attention',
    severityLabel: 'Maintenance Due',
    actionLabel: 'Simulate Backwash',
    actionPhase: 'backwash',
    actionType: 'phase',
  },
  {
    id: 'low-pressure',
    category: 'pressure',
    categoryLabel: 'Pressure & Flow',
    question: 'Why is pressure stuck at 0 PSI or unusually low?',
    quickSummary:
      'Low pressure almost always points to a restriction or air leak on the suction side before water reaches the pump impeller.',
    likelyCauses: [
      'Full skimmer basket or pump strainer basket starving suction',
      'Air leak at the clear pump lid O-ring or intake union',
      'Low pool water level pulling air into the skimmer throat',
      'Debris lodged inside the impeller vanes or a faulty pressure gauge',
    ],
    steps: [
      'Check pool water level—it should sit midway up the skimmer opening.',
      'Power off the pump, close suction valves if equipped, and empty both skimmer and strainer baskets.',
      'Inspect and lubricate the strainer lid O-ring with silicone pool grease (never petroleum jelly).',
      'If pressure stays at zero while flow feels strong, tap the gauge lightly or replace it.',
    ],
    severity: 'attention',
    severityLabel: 'Inspect Suction',
    actionLabel: 'Add Debris Test',
    actionType: 'debris',
  },
  {
    id: 'losing-prime',
    category: 'pressure',
    categoryLabel: 'Pressure & Flow',
    question: 'Why are air bubbles collecting inside the pump strainer pot?',
    quickSummary:
      'Small air leaks on the suction side let air pull in whenever the pump runs, eventually causing loss of prime.',
    likelyCauses: [
      'Stuck skimmer weir door restricting surface water inflow',
      'Loose strainer pot drain plugs or worn lid gasket',
      'Hairline crack or loose threaded fitting on the suction pipe',
    ],
    steps: [
      'Make sure the skimmer weir flap swings freely and pool water covers half the opening.',
      'Turn off the pump, clean debris from the lid groove, lubricate the O-ring, and tighten hand-tight.',
      'With the pump running, slowly trickle water from a garden hose over suction joints—if bubbles stop momentarily, that joint is drawing air.',
    ],
    severity: 'routine',
    severityLabel: 'Air Leak Check',
    actionLabel: 'Simulate Filter Flow',
    actionPhase: 'filter',
    actionType: 'phase',
  },
  {
    id: 'cloudy-after-backwash',
    category: 'clarity',
    categoryLabel: 'Water Clarity',
    question: 'Why does cloudy water blow back into the pool after backwashing?',
    quickSummary:
      'Skipping the Rinse cycle leaves loosened silt suspended above the bottom laterals, which gets pushed straight to the return jets.',
    likelyCauses: [
      'Switching directly from Backwash to Filter without running Rinse',
      'Backwashing was stopped before the waste sight glass ran completely clear',
      'Channeled or calcified sand bed allowing dirty water to bypass filtration',
    ],
    steps: [
      'Power off the pump and run Backwash until sight glass water turns clear.',
      'Always follow immediately with 30–60 seconds of Rinse to compact the grains and flush residual haze to waste.',
      'If puffing continues, open the tank to inspect for compacted media or grease/oil buildup and perform a sand cleaner soak.',
    ],
    severity: 'routine',
    severityLabel: 'Common Mistake',
    actionLabel: 'Simulate Rinse',
    actionPhase: 'rinse',
    actionType: 'phase',
  },
  {
    id: 'sand-in-pool',
    category: 'clarity',
    categoryLabel: 'Water Clarity',
    question: 'Why is sand or filter media settling on the pool floor?',
    quickSummary:
      'Filter media should never enter the return line; visible grit near return jets signals a damaged internal component.',
    likelyCauses: [
      'Cracked bottom lateral arm or lateral hub inside the tank',
      'Damaged or misaligned center standpipe',
      'Too much media added above the recommended tank level',
      'Using coarse sand finer than #20 silica grade',
    ],
    steps: [
      'Confirm the grit is filter media (gritty, piles right beneath return jets) rather than dead algae or blown dust.',
      'Check if sand shoots out mainly when switching to Filter—if so, inspect the multiport diverter and spider gasket.',
      'Drain the tank, carefully scoop out media, and inspect every slotted lateral arm and the standpipe seal for cracks.',
      'Verify your tank is filled to roughly two-thirds capacity with the correct media grade.',
    ],
    severity: 'urgent',
    severityLabel: 'Internal Damage',
    actionLabel: 'Check Media Setup',
    actionType: 'config',
  },
  {
    id: 'pool-wont-clear',
    category: 'clarity',
    categoryLabel: 'Water Clarity',
    question: 'Why is my pool still hazy after running the pump all day?',
    quickSummary:
      'Circulation and chemistry work together—even clean filters need proper turnover rate and balanced sanitizer to clear fine haze.',
    likelyCauses: [
      'Low sanitizer (free chlorine) or high pH letting microscopic algae multiply',
      'Undersized filter tank or low pump speed unable to turn over pool volume daily',
      'Old, rounded sand grains that no longer catch fine silt efficiently',
    ],
    steps: [
      'Test and balance chlorine, pH (7.4–7.6), and stabilizer before troubleshooting hardware.',
      'Run the pump continuously at medium-high speed so full pool volume turns over at least once every 8–10 hours.',
      'Use Recirculate mode briefly when shocking or distributing clarifier chemicals, then return to Filter.',
      'If haze persists for days with balanced water, consider switching to higher-clarity Crushed Glass or Zeolite media.',
    ],
    severity: 'routine',
    severityLabel: 'Chemistry & Flow',
    actionLabel: 'Simulate Recirculate',
    actionPhase: 'recirculate',
    actionType: 'phase',
  },
  {
    id: 'waste-line-leak',
    category: 'valve',
    categoryLabel: 'Valve & Leaks',
    question: 'Why is water trickling out the waste pipe while on Filter?',
    quickSummary:
      'Water escaping through the sight glass during Filter mode indicates the multiport valve is not sealing its internal ports.',
    likelyCauses: [
      'Worn, stretched, twisted, or torn rubber spider gasket inside the valve',
      'Small pebble or debris wedged beneath the diverter rotor',
      'Weakened spring preventing the key handle from pressing firmly downward',
    ],
    steps: [
      'Power off the pump, depress the handle firmly, rotate once through a couple settings, and reseat cleanly into the Filter notch.',
      'If leaking continues, shut off the pump, remove the top bonnet screws, and inspect the spider gasket seating channels.',
      'Clean out any trapped grit or replace the spider gasket / entire key-cover assembly if the rubber is cracked or flat.',
    ],
    severity: 'attention',
    severityLabel: 'Seal Leak',
    actionLabel: 'Simulate Waste Bypass',
    actionPhase: 'waste',
    actionType: 'phase',
  },
  {
    id: 'turn-valve-pump-on',
    category: 'valve',
    categoryLabel: 'Valve & Leaks',
    question: 'What happens if I move the multiport handle with the pump running?',
    quickSummary:
      'Pressurized flow blasts across the rubber spider gasket as ports cross, peeling it out of its groove or dead-heading the pump.',
    likelyCauses: [
      'Forgetting to flip the pump breaker/switch off before changing valve phases',
      'Passing quickly across the Closed position under full pressure',
    ],
    steps: [
      'Always stop the pump first and wait 3–5 seconds for pressure on the gauge to fall to zero.',
      'Press the lever down completely and rotate in one smooth direction (usually clockwise) to avoid rolling the gasket.',
      'Confirm the handle clicks squarely into the target notch before restarting the pump.',
    ],
    severity: 'urgent',
    severityLabel: 'Safety Warning',
    actionLabel: 'See Closed Warning',
    actionPhase: 'closed',
    actionType: 'phase',
  },
  {
    id: 'backwash-duration',
    category: 'valve',
    categoryLabel: 'Valve & Leaks',
    question: 'How long should I run Backwash and Rinse cycles?',
    quickSummary:
      'Watch the clear waste sight glass rather than relying strictly on a timer—clean water tells you when the bed is flushed.',
    likelyCauses: [
      'Over-backwashing wastes thousands of gallons of treated pool water and chemicals',
      'Under-backwashing leaves trapped silt inside the bed so pressure rebounds fast',
    ],
    steps: [
      'Backwash for roughly 2–3 minutes until the sight glass shifts from murky brown/green to clear.',
      'Power off the pump, move to Rinse, and run 30–60 seconds to level and settle the grains.',
      'Power off, return to Filter, and record your new clean baseline PSI.',
      'Refill the pool afterward if water level dropped below the middle of the skimmer opening.',
    ],
    severity: 'routine',
    severityLabel: 'Best Practice',
    actionLabel: 'Simulate Backwash',
    actionPhase: 'backwash',
    actionType: 'phase',
  },
  {
    id: 'pump-noise',
    category: 'care',
    categoryLabel: 'Noise & Care',
    question: 'Why is my pump making a loud humming, grinding, or rattling noise?',
    quickSummary:
      'Noise character reveals the source: gravelly rattle points to suction cavitation, while high-pitched whine indicates worn motor bearings.',
    likelyCauses: [
      'Gravelly rattle: starved suction causing water vapor bubbles to collapse (cavitation)',
      'Low hum without spinning: jammed impeller or failed start capacitor',
      'High-pitched screech: corroded motor shaft bearings from a leaking mechanical seal',
    ],
    steps: [
      'Check skimmer baskets, strainer basket, and pool water level first to rule out cavitation.',
      'If humming without movement, cut power immediately to avoid burning out the windings, then check impeller rotation.',
      'Look underneath the pump between motor and wet end—a steady drip means the shaft seal needs replacement before bearing failure.',
    ],
    severity: 'urgent',
    severityLabel: 'Protect Motor',
    actionLabel: 'Inspect Pump Setup',
    actionType: 'config',
  },
  {
    id: 'media-lifespan',
    category: 'care',
    categoryLabel: 'Noise & Care',
    question: 'How often should filter media be replaced or deep cleaned?',
    quickSummary:
      'Mineral media lasts years, but body oils, sunscreen, and calcium gradually coat grains and reduce filtration performance.',
    likelyCauses: [
      'Silica sand rounds off and channels after roughly 5–7 swimming seasons',
      'Crushed glass resists biofilm and lasts 8–10+ years with proper care',
      'Zeolite loads tightly and typically benefits from replacement every 3–5 years',
    ],
    steps: [
      'Perform an annual deep clean with filter cleaner or a gentle garden-hose flush inside the tank.',
      'Monitor your baseline pressure—if pressure climbs within hours of backwashing, media may be fouled or channeled.',
      'Switch media type inside System Configuration to compare clarity and backwash water usage across Sand, Glass, and Zeolite.',
    ],
    severity: 'routine',
    severityLabel: 'Scheduled Care',
    actionLabel: 'Compare Media Types',
    actionType: 'config',
  },
  {
    id: 'winterize-steps',
    category: 'care',
    categoryLabel: 'Noise & Care',
    question: 'How should I prepare the pump and filter for winter storage?',
    quickSummary:
      'Expanding ice inside pipes, the tank, or the valve chamber can split housings and plumbing—draining completely is essential.',
    likelyCauses: [
      'Water left inside the filter tank bottom, pump volute, or pressure gauge tube',
      'Spider gasket flattened tightly under spring load during cold months',
    ],
    steps: [
      'Lower pool water below the skimmer opening (and return jets if using freeze plugs).',
      'Remove drain plugs from both the pump strainer/volute and bottom of the filter tank; unscrew the pressure gauge and store indoors.',
      'Blow out suction and return lines with a blower/shop vac and cap with winterizing plugs.',
      'Set the multiport valve lever to Winterize (neutral midpoint) so residual moisture vents and the spider gasket relaxes.',
    ],
    severity: 'routine',
    severityLabel: 'Seasonal Care',
    actionLabel: 'Simulate Winterize',
    actionPhase: 'winterize',
    actionType: 'phase',
  },
];
