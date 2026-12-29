/**
 * Authentic 16-step CB-216 sub-assembly graph for CalibreBench Build Mode.
 * Synchronized with docs/CALIBER_CB216.json layers, coordinates (1 unit = 1 mm),
 * and educational horology metadata (summary, materialSpec, whyItMatters, funFact).
 */

import { CB216_LAYOUT, EDUCATIONAL_COLORS } from '../components/gearGeometry'
import type { LearnableCaliberId } from './calibers'

export type AssemblyToolId =
  | 'tweezers'
  | 'screwdriver'
  | 'oiler_light'
  | 'oiler_heavy'
  | 'hand_press'
  | 'case_opener'

export type AssemblyBuildMode = 'guided' | 'bench' | 'expert'
export type AssemblyPresetId = 'full_caliber' | 'ten_min_service'
export type AssemblyLayer =
  | 'foundation'
  | 'power'
  | 'going_train'
  | 'winding_setting'
  | 'escapement'
  | 'oscillator'
  | 'automatic'
  | 'dial_hands'
  | 'casing'

export interface OilCheckpointDef {
  id: string
  stepId: string
  label: string
  recommendedOil: 'oiler_light' | 'oiler_heavy'
  coveredByStepId: string
  jewelPos: [number, number, number]
  jewelPos2D: [number, number]
  amplitudePenaltyDeg: number
  ratePenaltySecPerDay: number
  wrongOilAmplitudePenaltyDeg: number
  wrongOilRatePenaltySecPerDay: number
  dryConsequence: string
  wrongOilConsequence: string
}

export interface ScrewCheckpointDef {
  id: string
  stepId: string
  label: string
  coveredByStepId: string
  screwPos: [number, number, number]
  screwPos2D: [number, number]
  amplitudePenaltyDeg: number
  ratePenaltySecPerDay: number
  looseConsequence: string
}

export interface AssemblyStepDef {
  id: string
  order: number
  name: string
  shortName: string
  layer: AssemblyLayer
  side: 'movement' | 'dial'
  dependsOn: string[]
  requiredTool: AssemblyToolId
  allowTweezersInExpert?: boolean
  oilCheckpoint?: OilCheckpointDef
  screwCheckpoint?: ScrewCheckpointDef
  startOffset: [number, number, number]
  targetPos: [number, number, number]
  consequenceIfSkippedOrWrong: string
  shortTip: string
  summary: string
  materialSpec: string
  whyItMatters: string
  funFact: string
  colorHex: string
  visualKey?: string
}

export interface AssemblyToolMeta {
  id: AssemblyToolId
  label: string
  shortLabel: string
  hint: string
}

export const ASSEMBLY_TOOLS: AssemblyToolMeta[] = [
  {
    id: 'tweezers',
    label: 'Tweezers (Precision #3)',
    shortLabel: 'Tweezers',
    hint: 'Pick & seat gears, barrel, pallet fork, dial, and stems.',
  },
  {
    id: 'screwdriver',
    label: 'Screwdriver (1.20 mm)',
    shortLabel: 'Screwdriver',
    hint: 'Seat and tighten bridge, cock, ratchet, and rotor screws.',
  },
  {
    id: 'oiler_light',
    label: 'Oiler A · Synthetic Light',
    shortLabel: 'Oiler A (Light)',
    hint: 'Low-viscosity oil for high-speed train, pallet & balance jewels.',
  },
  {
    id: 'oiler_heavy',
    label: 'Oiler B · High-Pressure Heavy',
    shortLabel: 'Oiler B (Heavy)',
    hint: 'High-viscosity oil for barrel arbor, keyless clutch & twin-pawl lever.',
  },
  {
    id: 'hand_press',
    label: 'Hand Press',
    shortLabel: 'Hand Press',
    hint: 'Press hour, minute, and sweep seconds hands square onto pinions.',
  },
  {
    id: 'case_opener',
    label: 'Case Wrench / Opener',
    shortLabel: 'Case Opener',
    hint: 'Torque-seal case housing, gasket, and exhibition caseback.',
  },
]

export const ASSEMBLY_STEPS: AssemblyStepDef[] = [
  {
    id: 'mainplate',
    order: 1,
    name: 'Mainplate & Movement Holder Base',
    shortName: 'Mainplate',
    layer: 'foundation',
    side: 'movement',
    dependsOn: [],
    requiredTool: 'tweezers',
    startOffset: [0, 8, 0],
    targetPos: [0, 0, 0],
    consequenceIfSkippedOrWrong:
      'Without a seated mainplate and lower jewel bearings, no wheel arbor can register concentrically.',
    shortTip: 'Seat the Ø 27.4 mm machined mainplate squarely into the movement holder.',
    summary: 'Machined chassis anchoring every gear arbor, bridge standoff, and lower ruby jewel.',
    materialSpec: 'Nickel-plated brass · Ø 27.4 mm · Recessed train wells',
    whyItMatters: 'Even micron-level tilt or burrs on the mainplate seat misalign endshake across the whole train.',
    funFact: 'Watchmakers mount movements in a brass ring holder so fingers never touch lower pivots or dial seats.',
    colorHex: EDUCATIONAL_COLORS.mainplate,
  },
  {
    id: 'barrel',
    order: 2,
    name: 'Mainspring Barrel & Arbor',
    shortName: 'Barrel',
    layer: 'power',
    side: 'movement',
    dependsOn: ['mainplate'],
    requiredTool: 'tweezers',
    oilCheckpoint: {
      id: 'oil_barrel_arbor',
      stepId: 'barrel',
      label: 'Barrel Arbor Upper Bearing',
      recommendedOil: 'oiler_heavy',
      coveredByStepId: 'train_bridge',
      jewelPos: [CB216_LAYOUT.barrel[0], 1.48, CB216_LAYOUT.barrel[1]],
      jewelPos2D: [CB216_LAYOUT.barrel[0], CB216_LAYOUT.barrel[1]],
      amplitudePenaltyDeg: 32,
      ratePenaltySecPerDay: 12,
      wrongOilAmplitudePenaltyDeg: 14,
      wrongOilRatePenaltySecPerDay: 6,
      dryConsequence:
        'Dry barrel arbor bearing creates heavy torque loss, dropping balance amplitude by ~32° and starving power reserve.',
      wrongOilConsequence:
        'Thin Oiler A (Light) migrates off the high-torque barrel arbor, reducing lubrication persistence.',
    },
    startOffset: [0, 8, -2],
    targetPos: [CB216_LAYOUT.barrel[0], 0.95, CB216_LAYOUT.barrel[1]],
    consequenceIfSkippedOrWrong:
      'Mainspring torque cannot enter the going train; barrel teeth must mesh cleanly with the center pinion.',
    shortTip: 'Drop the 72T mainspring barrel into its mainplate recess; lubricate arbor with Oiler B (Heavy) in Expert mode.',
    summary: 'Houses the coiled mainspring and delivers ~41 hours of steady rotational torque to the train.',
    materialSpec: 'High-carbon alloy mainspring in 72T brass drum',
    whyItMatters: 'A dry barrel arbor wastes torque before it even reaches the center wheel, collapsing balance amplitude.',
    funFact: 'An automatic mainspring slips smoothly against a lubricated barrel wall once fully wound so overwinding cannot snap it.',
    colorHex: EDUCATIONAL_COLORS.barrel,
  },
  {
    id: 'gear_train',
    order: 3,
    name: 'Center, Third, Fourth & Escape Wheels',
    shortName: 'Gear Train',
    layer: 'going_train',
    side: 'movement',
    dependsOn: ['barrel'],
    requiredTool: 'tweezers',
    startOffset: [0, 9, 0],
    targetPos: [0, 1.85, 0],
    consequenceIfSkippedOrWrong:
      'Missing or misaligned train wheels break the 60:1 / 12:1 transmission chain before torque reaches the escapement.',
    shortTip: 'Seat center, third, fourth, and 15T escape wheels in ascending pivot planes.',
    summary: 'Four meshed wheel-and-pinion stages stepping barrel speed up to 12 RPM at the escape wheel.',
    materialSpec: 'Gilt brass wheels · Hardened steel pinions · 15T club escape',
    whyItMatters: 'If any pinion leaf fails to mesh cleanly under the bridge, tightening screws will snap delicate wheel pivots.',
    funFact: 'From center wheel (1 rev/hr) to fourth wheel (1 rev/min) takes an exact 60:1 speedup split across 8× and 7.5× stages.',
    colorHex: EDUCATIONAL_COLORS.centerWheel,
  },
  {
    id: 'train_bridge',
    order: 4,
    name: 'Train Wheel Bridge',
    shortName: 'Train Bridge',
    layer: 'going_train',
    side: 'movement',
    dependsOn: ['gear_train'],
    requiredTool: 'screwdriver',
    allowTweezersInExpert: true,
    oilCheckpoint: {
      id: 'oil_train_jewels',
      stepId: 'train_bridge',
      label: 'Upper Train Ruby Jewels',
      recommendedOil: 'oiler_light',
      coveredByStepId: 'rotor',
      jewelPos: [CB216_LAYOUT.third[0], 3.22, CB216_LAYOUT.third[1]],
      jewelPos2D: [CB216_LAYOUT.third[0], CB216_LAYOUT.third[1]],
      amplitudePenaltyDeg: 28,
      ratePenaltySecPerDay: 11,
      wrongOilAmplitudePenaltyDeg: 24,
      wrongOilRatePenaltySecPerDay: 13,
      dryConsequence:
        'Dry upper third/fourth/escape ruby jewels add pivot friction, cutting amplitude by ~28° and causing erratic rate drag.',
      wrongOilConsequence:
        'Heavy Oiler B grease on fast train pivots creates viscous drag (-24° amplitude, +13 s/day lag).',
    },
    screwCheckpoint: {
      id: 'screw_train_bridge',
      stepId: 'train_bridge',
      label: 'Train Bridge Securing Screw',
      coveredByStepId: 'rotor',
      screwPos: [6.4, 3.24, -2.5],
      screwPos2D: [6.4, -2.5],
      amplitudePenaltyDeg: 35,
      ratePenaltySecPerDay: 18,
      looseConsequence:
        'Unfastened train bridge lets gears lift out of jewel endshake, causing severe rate swings and train stoppage.',
    },
    startOffset: [0, 9.5, 0],
    targetPos: [0, 2.98, 0],
    consequenceIfSkippedOrWrong:
      'Seating the train bridge out of order or with tweezers slips pivots; confirm jewel alignment before tightening.',
    shortTip: 'Lower the bridge over center, third, fourth, and escape arbors; tighten screw & apply Oiler A (Light).',
    summary: 'Locks the upper gear-train pivots in synthetic ruby jewel cups with controlled endshake.',
    materialSpec: 'Rhodium-plated brass bridge · Synthetic corundum ruby (Al₂O₃)',
    whyItMatters: 'Dry or thick-oiled train jewels steal energy rapidly, while loose screws let arbors jump out of alignment.',
    funFact: 'Synthetic ruby jewels are harder than steel (Mohs 9) so polished steel pivots wear smoothly for decades.',
    colorHex: EDUCATIONAL_COLORS.bridge,
  },
  {
    id: 'ratchet_click',
    order: 5,
    name: 'Ratchet Wheel, Crown Wheel & Click Spring',
    shortName: 'Ratchet & Click',
    layer: 'power',
    side: 'movement',
    dependsOn: ['train_bridge'],
    requiredTool: 'screwdriver',
    allowTweezersInExpert: true,
    screwCheckpoint: {
      id: 'screw_ratchet',
      stepId: 'ratchet_click',
      label: 'Ratchet Arbor Screw',
      coveredByStepId: 'rotor',
      screwPos: [CB216_LAYOUT.barrel[0], 3.58, CB216_LAYOUT.barrel[1]],
      screwPos2D: [CB216_LAYOUT.barrel[0], CB216_LAYOUT.barrel[1]],
      amplitudePenaltyDeg: 20,
      ratePenaltySecPerDay: 8,
      looseConsequence:
        'Loose ratchet screw allows the mainspring arbor to slip under tension, losing stored reserve.',
    },
    startOffset: [0, 8.5, -1],
    targetPos: [0, 3.35, 0],
    consequenceIfSkippedOrWrong:
      'Without the click pawl engaged against the ratchet wheel, mainspring energy immediately unwinds backwards.',
    shortTip: 'Seat the 36T ratchet wheel on the barrel square, engage the click pawl, and secure with the screwdriver.',
    summary: 'Transmits winding torque into the barrel arbor while the click pawl prevents backspin.',
    materialSpec: 'Hardened steel 36T ratchet & crown wheel · Tempered click spring',
    whyItMatters: 'A weak click or loose ratchet screw drops stored reserve immediately after winding stops.',
    funFact: 'That crisp zipping sound when winding a mechanical watch is the click pawl snapping over each ratchet tooth.',
    colorHex: EDUCATIONAL_COLORS.ratchet,
  },
  {
    id: 'keyless_works',
    order: 6,
    name: 'Winding Pinion, Sliding Clutch, Setting Lever & Yoke',
    shortName: 'Keyless Works',
    layer: 'winding_setting',
    side: 'movement',
    dependsOn: ['barrel'],
    requiredTool: 'tweezers',
    oilCheckpoint: {
      id: 'oil_keyless_clutch',
      stepId: 'keyless_works',
      label: 'Sliding Clutch & Setting Lever Post',
      recommendedOil: 'oiler_heavy',
      coveredByStepId: 'dial',
      jewelPos: [-10.2, 0.95, 0],
      jewelPos2D: [-10.2, 0],
      amplitudePenaltyDeg: 8,
      ratePenaltySecPerDay: 2,
      wrongOilAmplitudePenaltyDeg: 4,
      wrongOilRatePenaltySecPerDay: 1,
      dryConsequence:
        'Unlubricated sliding clutch and yoke grooves cause stiff crown detents and accelerated metal wear when pulling to Pos 2.',
      wrongOilConsequence:
        'Light Oiler A squeezes out quickly under high-friction keyless lever sliding loads.',
    },
    startOffset: [-5, 6, 0],
    targetPos: [-10.6, 0.58, 0],
    consequenceIfSkippedOrWrong:
      'Crown winding and hacking lever engagement fail without the sliding clutch, yoke, and setting lever.',
    shortTip: 'Install the winding pinion, sliding clutch, yoke spring, and setting lever at 3 o’clock.',
    summary: 'Mechanical selector gearshift routing crown rotation to winding, quick-date, or hand-setting.',
    materialSpec: 'Hardened tool steel clutch, yoke & setting lever · Heavy oil grease',
    whyItMatters: 'Dry sliding surfaces chew metal shavings into the movement every time you pull the crown.',
    funFact: 'Before 1842, watches required a separate metal key—hence the name "keyless works" for crown mechanisms.',
    colorHex: EDUCATIONAL_COLORS.crownWheel,
  },
  {
    id: 'winding_stem',
    order: 7,
    name: 'Winding Stem & Crown',
    shortName: 'Crown & Stem',
    layer: 'winding_setting',
    side: 'movement',
    dependsOn: ['keyless_works'],
    requiredTool: 'tweezers',
    startOffset: [-8, 2, 0],
    targetPos: [-14.8, 0.58, 0],
    consequenceIfSkippedOrWrong:
      'Inserting the stem before keyless works misaligns the square clutch or jams the setting lever detent.',
    shortTip: 'Slide the trimmed stem straight through the sliding clutch square until the setting lever clicks.',
    summary: 'Links the external knurled crown through the case tube into the sliding clutch and hacking detent.',
    materialSpec: 'Stainless steel square-section stem · Knurled crown head',
    whyItMatters: 'Forcing a stem before the clutch aligns bends the yoke spring and breaks Position 2 hacking.',
    funFact: 'CB-216 stems activate a tiny hacking lever at Position 2 that softly brakes the balance rim for exact time setting.',
    colorHex: EDUCATIONAL_COLORS.pullHighlight,
  },
  {
    id: 'pallet_fork',
    order: 8,
    name: 'Swiss Lever Pallet Fork & Ruby Stones',
    shortName: 'Pallet Fork',
    layer: 'escapement',
    side: 'movement',
    dependsOn: ['train_bridge'],
    requiredTool: 'tweezers',
    oilCheckpoint: {
      id: 'oil_pallet_stone',
      stepId: 'pallet_fork',
      label: 'Exit Pallet Ruby Stone (Light Micro-Drop)',
      recommendedOil: 'oiler_light',
      coveredByStepId: 'pallet_cock',
      jewelPos: [0.95, 2.75, 6.2],
      jewelPos2D: [0.95, 6.2],
      amplitudePenaltyDeg: 38,
      ratePenaltySecPerDay: 16,
      wrongOilAmplitudePenaltyDeg: 32,
      wrongOilRatePenaltySecPerDay: 19,
      dryConsequence:
        'Dry pallet impulse faces starve energy transfer from the escape wheel, losing ~38° amplitude and drifting +16 s/day.',
      wrongOilConsequence:
        'Heavy Oiler B oil gums up the 15T escape wheel impulse faces (-32° amplitude, +19 s/day sticky beat error).',
    },
    startOffset: [0, 7.5, 2],
    targetPos: [CB216_LAYOUT.pallet[0], 2.58, CB216_LAYOUT.pallet[1]],
    consequenceIfSkippedOrWrong:
      'Without the pallet fork seated between banking pins, the escape wheel spins uncontrolled or locks the balance.',
    shortTip: 'Seat the pallet fork carefully so both ruby stones straddle the cyan 15T escape wheel.',
    summary: 'Rocks ±5.5° between banking pins, locking and releasing escape teeth to impulse the balance wheel.',
    materialSpec: 'Polished steel lever · Two synthetic ruby impulse stones',
    whyItMatters: 'Dry or over-thickly oiled pallet stones are the #1 cause of collapsed amplitude and choppy beat errors.',
    funFact: 'Every hour at 21,600 vph, the pallet fork stones intercept and release escape teeth 21,600 times without tearing metal.',
    colorHex: EDUCATIONAL_COLORS.palletFork,
  },
  {
    id: 'pallet_cock',
    order: 9,
    name: 'Pallet Fork Bridge & Screw',
    shortName: 'Pallet Cock',
    layer: 'escapement',
    side: 'movement',
    dependsOn: ['pallet_fork'],
    requiredTool: 'screwdriver',
    allowTweezersInExpert: true,
    screwCheckpoint: {
      id: 'screw_pallet_cock',
      stepId: 'pallet_cock',
      label: 'Pallet Bridge Screw',
      coveredByStepId: 'balance_assembly',
      screwPos: [1.45, 3.05, 8.25],
      screwPos2D: [1.45, 8.25],
      amplitudePenaltyDeg: 40,
      ratePenaltySecPerDay: 22,
      looseConsequence:
        'Loose pallet cock lets the fork tilt vertically, causing irregular escape locking and beat errors.',
    },
    startOffset: [0, 8, 2],
    targetPos: [0, 2.86, 7.4],
    consequenceIfSkippedOrWrong:
      'Installing the balance wheel before the pallet bridge is secured snaps pallet pivots.',
    shortTip: 'Place the compact pallet bridge over the upper pallet pivot and tighten with the screwdriver.',
    summary: 'Retains the upper pallet arbor vertically inside its jewel cup with micro-clearance over the fork.',
    materialSpec: 'Rhodium-plated brass cock · Slotted bridge screw',
    whyItMatters: 'An unsecured pallet cock lets the fork lift under impulse, causing missed locks and double-ticks.',
    funFact: 'Unlike train wheels, the pallet fork pivots are usually left dry—only the impulse faces receive specialized light oil.',
    colorHex: EDUCATIONAL_COLORS.bridge,
  },
  {
    id: 'balance_assembly',
    order: 10,
    name: 'Balance Wheel, Hairspring & Balance Cock',
    shortName: 'Balance Cock',
    layer: 'oscillator',
    side: 'movement',
    dependsOn: ['pallet_cock'],
    requiredTool: 'screwdriver',
    allowTweezersInExpert: true,
    oilCheckpoint: {
      id: 'oil_shock_cap',
      stepId: 'balance_assembly',
      label: 'Spring-Jewel Shock Mount Cap Jewel',
      recommendedOil: 'oiler_light',
      coveredByStepId: 'dial',
      jewelPos: [CB216_LAYOUT.balance[0], 3.92, CB216_LAYOUT.balance[1]],
      jewelPos2D: [CB216_LAYOUT.balance[0], CB216_LAYOUT.balance[1]],
      amplitudePenaltyDeg: 42,
      ratePenaltySecPerDay: 20,
      wrongOilAmplitudePenaltyDeg: 29,
      wrongOilRatePenaltySecPerDay: 15,
      dryConsequence:
        'Dry Spring-Jewel Shock Mount cap jewel creates heavy positional friction, collapsing amplitude by ~42° and causing +20 s/day rate error.',
      wrongOilConsequence:
        'Heavy Oiler B in the shock cap jewel dampens the 3 Hz hairspring oscillation (-29° amplitude).',
    },
    screwCheckpoint: {
      id: 'screw_balance_cock',
      stepId: 'balance_assembly',
      label: 'Balance Cock Securing Screw',
      coveredByStepId: 'case_caseback',
      screwPos: [-11.3, 3.92, 7.2],
      screwPos2D: [-11.3, 7.2],
      amplitudePenaltyDeg: 46,
      ratePenaltySecPerDay: 24,
      looseConsequence:
        'Unsecured balance cock shifts balance endshake, triggering severe beat error and stopping oscillation under tilt.',
    },
    startOffset: [-2, 10, 2],
    targetPos: [CB216_LAYOUT.balance[0], 3.22, CB216_LAYOUT.balance[1]],
    consequenceIfSkippedOrWrong:
      'CRITICAL COLLISION: Installing the balance assembly before the pallet fork & pallet cock jams the impulse roller pin and bends the balance staff!',
    shortTip: 'Engage the impulse jewel cleanly into the pallet horn, seat the balance cock, tighten, and oil the shock jewel with Oiler A (Light).',
    summary: 'Resonant 3 Hz timekeeping oscillator suspended on spring-mounted ruby cap jewels.',
    materialSpec: 'Gilt balance rim · Isochronous alloy hairspring · Spring-Jewel Shock Mount',
    whyItMatters: 'Must always go in AFTER the pallet fork & cock so the roller jewel slots safely into the fork horn.',
    funFact: 'Shock-absorber spring clips let the ruby endstone flex sideways during impacts, protecting hair-thin balance pivots.',
    colorHex: EDUCATIONAL_COLORS.balanceWheel,
  },
  {
    id: 'magic_lever',
    order: 11,
    name: 'Bi-Directional Pawl Winding & Twin-Pawl Lever',
    shortName: 'Twin-Pawl Lever',
    layer: 'automatic',
    side: 'movement',
    dependsOn: ['ratchet_click', 'balance_assembly'],
    requiredTool: 'tweezers',
    oilCheckpoint: {
      id: 'oil_twin_pawl',
      stepId: 'magic_lever',
      label: 'Twin-Pawl Eccentric Cam',
      recommendedOil: 'oiler_heavy',
      coveredByStepId: 'rotor',
      jewelPos: [-1.8, 3.88, -2.5],
      jewelPos2D: [-1.8, -2.5],
      amplitudePenaltyDeg: 10,
      ratePenaltySecPerDay: 3,
      wrongOilAmplitudePenaltyDeg: 6,
      wrongOilRatePenaltySecPerDay: 2,
      dryConsequence:
        'Dry twin-pawl eccentric cam wears pawl arms and reduces bidirectional automatic winding efficiency.',
      wrongOilConsequence:
        'Thin Oiler A flings off the high-load eccentric pawl cam under wrist shock.',
    },
    startOffset: [0, 9.5, -2],
    targetPos: [-1.6, 3.65, -2.4],
    consequenceIfSkippedOrWrong:
      'Manual winding via the crown works, but wrist movement fails to wind the mainspring via the Twin-Pawl Lever.',
    shortTip: 'Seat the Twin-Pawl Lever around the transmission wheel and oil the eccentric pin with Oiler B (Heavy).',
    summary: 'Converts bidirectional rotor swings into unidirectional ratchet winding via dual push-pull pawls.',
    materialSpec: 'Stamped hardened steel Y-pawl · Eccentric drive cam · Oiler B',
    whyItMatters: 'Dry twin-pawl cams wear quickly and fail to top up mainspring reserve from daily wrist motion.',
    funFact: 'A dual-pawl cam design winds the mainspring in both rotor spin directions using just one cam and two pawls.',
    colorHex: EDUCATIONAL_COLORS.fourthWheel,
  },
  {
    id: 'rotor',
    order: 12,
    name: 'Oscillating Weight / Rotor & Bearing Screw',
    shortName: 'Auto Rotor',
    layer: 'automatic',
    side: 'movement',
    dependsOn: ['magic_lever'],
    requiredTool: 'screwdriver',
    allowTweezersInExpert: true,
    screwCheckpoint: {
      id: 'screw_rotor_bearing',
      stepId: 'rotor',
      label: 'Rotor Center Bearing Screw',
      coveredByStepId: 'case_caseback',
      screwPos: [0, 4.65, 0],
      screwPos2D: [0, 0],
      amplitudePenaltyDeg: 12,
      ratePenaltySecPerDay: 4,
      looseConsequence:
        'Loose central rotor screw allows the heavy tungsten rim to scrape against the exhibition caseback.',
    },
    startOffset: [0, 11, 0],
    targetPos: [0, 4.25, 0],
    consequenceIfSkippedOrWrong:
      'Unfastened oscillating weight wobbles over the balance cock and fails to drive the twin-pawl lever.',
    shortTip: 'Align the semi-circular rotor hub over the central ball bearing and secure with the screwdriver.',
    summary: 'Off-center weighted pendulum driven by gravity and wrist motion to power bidirectional winding.',
    materialSpec: 'Brushed rhodium web · High-density outer mass · Ball bearing hub',
    whyItMatters: 'A loose bearing screw lets the heavy rim tilt into bridges or bind against the caseback glass.',
    funFact: 'Seven stainless micro-balls inside the central hub let the rotor spin effortlessly for years with minimal drag.',
    colorHex: EDUCATIONAL_COLORS.rotor,
  },
  {
    id: 'dial',
    order: 13,
    name: 'Watch Dial & Dial Feet Alignment',
    shortName: 'Dial',
    layer: 'dial_hands',
    side: 'dial',
    dependsOn: ['winding_stem', 'rotor'],
    requiredTool: 'tweezers',
    startOffset: [0, -9, 0],
    targetPos: [0, -0.58, 0],
    consequenceIfSkippedOrWrong:
      'Crooked dial feet bind the hour wheel post and misalign the 12 o’clock chapter index.',
    shortTip: 'Flip to dial side and seat the Ø 28.5 mm dial flat onto the movement spacer ring.',
    summary: 'Frames the watch face at Ø 28.5 mm with applied hour markers and a 3 o’clock date window.',
    materialSpec: '0.40 mm brass dial plate · Ø 28.5 mm · Applied gilt indices',
    whyItMatters: 'Any warp or unseated dial foot tilts the center hole and causes the hour hand to drag on indices.',
    funFact: 'Two tiny copper feet under the dial lock into mainplate slots so 12 o’clock stays centered to the crown.',
    colorHex: '#4B5563',
  },
  {
    id: 'hands_hm',
    order: 14,
    name: 'Hour & Minute Hands (1.50 / 0.89 mm)',
    shortName: 'Hour & Min Hands',
    layer: 'dial_hands',
    side: 'dial',
    dependsOn: ['dial'],
    requiredTool: 'hand_press',
    startOffset: [0, -10, 0],
    targetPos: [0, -0.95, 0],
    consequenceIfSkippedOrWrong:
      'Using tweezers instead of the Hand Press tilts the hand collet, causing hour/minute hands to rub or bend the cannon pinion.',
    shortTip: 'Use the Hand Press to press Hour (1.50 mm) and Minute (0.89 mm) hands parallel to the dial.',
    summary: 'Tapered time-telling hands friction-fitted at 12:00 alignment onto concentric hour and cannon pinions.',
    materialSpec: 'Rhodium/blued/gilt brass · 1.50 mm hour & 0.89 mm minute tubes',
    whyItMatters: 'Tilted pressing causes the minute hand to snag the hour hand at 12 o’clock and stall the whole train.',
    funFact: 'Watchmakers verify hand clearance from dead side-on with a loupe—less than 0.25 mm separates each layer.',
    colorHex: '#E6E8EC',
  },
  {
    id: 'hand_sec',
    order: 15,
    name: 'Sweep Seconds Hand (0.21 mm)',
    shortName: 'Seconds Hand',
    layer: 'dial_hands',
    side: 'dial',
    dependsOn: ['hands_hm'],
    requiredTool: 'hand_press',
    startOffset: [0, -11, 0],
    targetPos: [0, -1.25, 0],
    consequenceIfSkippedOrWrong:
      'Misaligned press force snaps the fragile 0.21 mm sweep seconds pivot or fouls the minute hand cap.',
    shortTip: 'Center the 0.21 mm seconds tube delicately with the Hand Press until flush without dragging.',
    summary: 'Ultra-light balanced sweep pointer showing live 6 bps / 8 bps escapement motion.',
    materialSpec: 'Champagne/coral pointer · 0.21 mm micro-collet · Counterpoise tail',
    whyItMatters: 'The 0.21 mm seconds post is thinner than a pencil lead—off-axis pressure bends it immediately.',
    funFact: 'The circular counterweight behind the pivot balances the long pointer so gravity won’t stall the seconds train.',
    colorHex: EDUCATIONAL_COLORS.barrel,
  },
  {
    id: 'case_caseback',
    order: 16,
    name: 'Case Housing, Spacer, Gasket & Exhibition Caseback',
    shortName: 'Case & Back',
    layer: 'casing',
    side: 'movement',
    dependsOn: ['hand_sec'],
    requiredTool: 'case_opener',
    startOffset: [0, 12, 0],
    targetPos: [0, 2.0, 0],
    consequenceIfSkippedOrWrong:
      'Uncased or unsealed movement exposes oiled ruby jewels to dust ingress and moisture.',
    shortTip: 'Seat the movement into the 316L case housing and torque down the exhibition caseback with the Case Opener.',
    summary: '316L stainless mid-case, rubber O-ring gasket, and sapphire exhibition crystal protecting the calibre.',
    materialSpec: '316L stainless steel · Synthetic O-ring · Sapphire exhibition glass',
    whyItMatters: 'A dry or pinched gasket compromises water resistance and admits microscopic lint into the hairspring.',
    funFact: 'Exhibition sapphire crystals rate 9 on the Mohs hardness scale—virtually scratch-proof except against diamond.',
    colorHex: '#94A3B8',
  },
]

export const TEN_MIN_SERVICE_PREINSTALLED_IDS = [
  'mainplate',
  'barrel',
  'gear_train',
  'train_bridge',
  'ratchet_click',
]

export const TEN_MIN_SERVICE_PREOILED_IDS = [
  'oil_barrel_arbor',
  'oil_train_jewels',
]

export const TEN_MIN_SERVICE_PRESCREWED_IDS = [
  'screw_train_bridge',
  'screw_ratchet',
]

export function getTenMinServicePreinstalledIds(
  caliberId: LearnableCaliberId = 'cb_216',
): string[] {
  if (caliberId === 'cb_q10') {
    return ['mainplate', 'gear_train', 'train_bridge']
  }
  if (caliberId === 'cb_hc5') {
    return ['mainplate', 'quartz_train', 'pcb_battery']
  }
  if (caliberId === 'cb_eg72') {
    return ['mainplate', 'barrel', 'gear_train', 'reserve_diff']
  }
  return [...TEN_MIN_SERVICE_PREINSTALLED_IDS]
}

export function getStepById(
  stepId: string,
  caliberId: LearnableCaliberId = 'cb_216',
): AssemblyStepDef | undefined {
  return getAssemblyStepsForCaliber(caliberId).find((s) => s.id === stepId)
}

export function getNextValidSteps(
  installedIds: string[],
  caliberId: LearnableCaliberId = 'cb_216',
): AssemblyStepDef[] {
  const installed = new Set(installedIds)
  return getAssemblyStepsForCaliber(caliberId).filter(
    (step) =>
      !installed.has(step.id) &&
      step.dependsOn.every((dep) => installed.has(dep)),
  )
}

export function getToolLabel(tool: AssemblyToolId): string {
  return ASSEMBLY_TOOLS.find((t) => t.id === tool)?.shortLabel ?? tool
}

type StepOverrideMap = Partial<Record<string, Partial<AssemblyStepDef>>>

function applyOverrides(
  base: AssemblyStepDef[],
  overrides: StepOverrideMap,
  omitIds: string[] = [],
): AssemblyStepDef[] {
  const omit = new Set(omitIds)
  const filtered = base
    .filter((s) => !omit.has(s.id))
    .map((step, idx) => {
      const ov = overrides[step.id]
      const cleanDeps = step.dependsOn.filter((d) => !omit.has(d))
      return {
        ...step,
        ...(ov ?? {}),
        dependsOn: ov?.dependsOn ?? cleanDeps,
        order: idx + 1,
      }
    })
  return filtered
}

const CALIBER_STEP_CACHE = new Map<LearnableCaliberId, AssemblyStepDef[]>()

function buildCBQ10Steps(): AssemblyStepDef[] {
  return [
    {
      id: 'mainplate',
      order: 1,
      name: 'Insulator Chassis & Stamped Mainplate',
      shortName: 'Insulator Plate',
      layer: 'foundation',
      side: 'movement',
      dependsOn: [],
      requiredTool: 'tweezers',
      startOffset: [0, 8, 0],
      targetPos: [0, 0, 0],
      consequenceIfSkippedOrWrong: 'Electronic coils and coin cell lack mounting registration.',
      shortTip: 'Seat the Ø 25.6 mm matte graphite carrier flat onto the holder ring.',
      summary: 'Lightweight insulator chassis isolating the PCB traces and coin battery.',
      materialSpec: 'Polyamide dielectric carrier + stamped nickel steel · Ø 25.6 mm',
      whyItMatters: 'Prevents shorting the silver-oxide + and - planes across steel pillars.',
      funFact: 'Calibre CB-Q10 achieves a slim 2.60 mm profile by embedding parts into molded pockets.',
      colorHex: '#334155',
    },
    {
      id: 'gear_train',
      order: 2,
      name: 'Low-Load Quartz Stepping Train',
      shortName: 'Stepping Train',
      layer: 'going_train',
      side: 'movement',
      dependsOn: ['mainplate'],
      requiredTool: 'tweezers',
      startOffset: [-4, 8, 2],
      targetPos: [0, 0.7, 0],
      consequenceIfSkippedOrWrong: 'Stepping motor torque cannot reach center cannon and hour pinions.',
      shortTip: 'Drop the lightweight polymer/brass reduction wheels into lower jewel holes (run dry!).',
      summary: 'Minimal 4-wheel train reducing 180°/s stepper rotor steps down to 1 rev/min.',
      materialSpec: 'Low-inertia brass & self-lubricating resin wheels · 1 Hz load',
      whyItMatters: 'Because stepper torque is tiny (~1 µN·m), heavy oil would stall the seconds hand.',
      funFact: 'Unlike a mechanical train holding massive mainspring force, CB-Q10 carries almost zero static tension.',
      colorHex: EDUCATIONAL_COLORS.centerWheel,
    },
    {
      id: 'train_bridge',
      order: 3,
      name: 'Nickel-Plated Plastic Train Bridge',
      shortName: 'Train Bridge',
      layer: 'going_train',
      side: 'movement',
      dependsOn: ['gear_train'],
      requiredTool: 'tweezers',
      startOffset: [2, 9, -2],
      targetPos: [0, 1.3, 0],
      consequenceIfSkippedOrWrong: 'Rotor and reduction wheels lift out of pivot seats.',
      shortTip: 'Seat the upper stepping bridge flush over the reduction train pivots.',
      summary: 'Retains the quartz train pivots cleanly with minimal height impact.',
      materialSpec: 'Stamped steel/resin composite · Micro-bridge',
      whyItMatters: 'Keeps endshake tight so 1 Hz gear impulses stay synchronized without chatter.',
      funFact: 'Zero jewels needed on low-speed intermediate wheels thanks to low-friction resin gears.',
      colorHex: '#7E7E7E',
    },
    {
      id: 'stepper_rotor',
      order: 4,
      name: '2-Pole Magnetic Stepper Rotor',
      shortName: 'Stepper Rotor',
      layer: 'escapement',
      side: 'movement',
      dependsOn: ['train_bridge'],
      requiredTool: 'tweezers',
      startOffset: [5, 8, 3],
      targetPos: [4.2, 0.9, 1.8],
      consequenceIfSkippedOrWrong: 'Electromagnetic coil pulses have no permanent magnet to flip.',
      shortTip: 'Lower the tiny magnetized N/S stepper rotor carefully with non-magnetic tweezers.',
      summary: 'Permanent magnet rotor that flips instantaneously 180° at every 1 Hz pulse.',
      materialSpec: 'Rare-earth micro-magnet + integrated 8T pinion',
      whyItMatters: 'Notched stator offsets create a rest detent so it always spins one consistent direction.',
      funFact: 'Notched single-phase stepper motor geometry lets one pulse produce reliable unidirectional stepping.',
      colorHex: EDUCATIONAL_COLORS.escapeWheel,
    },
    {
      id: 'u_stator',
      order: 5,
      name: 'U-Shaped Notched Soft-Iron Stator',
      shortName: 'U-Stator',
      layer: 'escapement',
      side: 'movement',
      dependsOn: ['stepper_rotor'],
      requiredTool: 'tweezers',
      startOffset: [6, 9, 0],
      targetPos: [4.2, 1.0, 0],
      consequenceIfSkippedOrWrong: 'Magnetic flux from coil dissipates instead of pulsing across the rotor gap.',
      shortTip: 'Frame the circular stepper rotor aperture cleanly inside the notched soft-iron yoke.',
      summary: 'Channels alternating magnetic flux cleanly across the 2-pole stepper rotor.',
      materialSpec: 'Permalloy high-permeability soft iron · Asymmetrical detent notches',
      whyItMatters: 'Asymmetric inner stator notches hold the magnet at rest when coil power is off.',
      funFact: 'Power only flows for ~4 milliseconds each second; notches lock the hand for the other 996 ms.',
      colorHex: '#94A3B8',
    },
    {
      id: 'copper_coil',
      order: 6,
      name: 'Exposed Wound Copper Coil Bobbin',
      shortName: 'Copper Coil',
      layer: 'power',
      side: 'movement',
      dependsOn: ['u_stator'],
      requiredTool: 'tweezers',
      startOffset: [7, 9, -4],
      targetPos: [4.8, 1.0, -4.6],
      consequenceIfSkippedOrWrong: 'CMOS divider pulses cannot energize the stator magnetic circuit.',
      shortTip: 'Use non-magnetic tweezers—never poke hair-thin exposed #B87333 copper windings!',
      summary: 'Thousands of hair-thin enameled copper turns generating alternating magnetic pulses.',
      materialSpec: 'Ultra-fine 0.014 mm enameled copper wire · ~2.1 kΩ DC resistance',
      whyItMatters: 'A single metal-tweezer slip cuts an open circuit in the coil windings permanently.',
      funFact: 'Unwound, the hair-thin copper wire inside one quartz watch spans over 60 meters!',
      colorHex: '#B87333',
    },
    {
      id: 'pcb_quartz',
      order: 7,
      name: 'Green PCB, CMOS IC & 32,768 Hz Quartz Canister',
      shortName: 'PCB & Crystal',
      layer: 'oscillator',
      side: 'movement',
      dependsOn: ['copper_coil'],
      requiredTool: 'tweezers',
      startOffset: [-5, 9, 4],
      targetPos: [-2.8, 1.2, 1.8],
      consequenceIfSkippedOrWrong: 'No 32,768 Hz timebase or 15-stage binary divider exists to pulse the coil.',
      shortTip: 'Seat the emerald PCB cleanly so gold pads align atop coil termination pins.',
      summary: 'Crystal tuning fork oscillates at 32,768 Hz; 15 flip-flops divide by 2¹⁵ down to 1 Hz.',
      materialSpec: 'FR4 emerald PCB · 15-stage CMOS IC · Vacuum-sealed quartz tuning fork',
      whyItMatters: 'Why 32,768? It is 2¹⁵ — dividing cleanly by 2 fifteen times hits exactly 1 beat/sec.',
      funFact: 'Inside that silver tube sits a microscopic laser-trimmed quartz crystal tuning fork.',
      colorHex: '#155E3A',
    },
    {
      id: 'battery_clamp',
      order: 8,
      name: 'SR920SW Coin Battery & Spring Retention Clamp',
      shortName: 'Battery & Clip',
      layer: 'power',
      side: 'movement',
      dependsOn: ['pcb_quartz'],
      requiredTool: 'tweezers',
      allowTweezersInExpert: true,
      screwCheckpoint: {
        id: 'screw_battery_clamp',
        stepId: 'battery_clamp',
        label: 'Battery Spring Retention Screw',
        coveredByStepId: 'case_caseback',
        screwPos: [-5.2, 1.9, -4.6],
        screwPos2D: [-5.2, -4.6],
        amplitudePenaltyDeg: 0,
        ratePenaltySecPerDay: 0,
        looseConsequence: 'Loose clamp causes intermittent battery brownouts and stopped 1 Hz pulses.',
      },
      startOffset: [-6, 10, -5],
      targetPos: [-4.8, 1.2, -4.2],
      consequenceIfSkippedOrWrong: 'IC and coil receive zero voltage — watch stays completely dead.',
      shortTip: 'Hold cell by edges with insulated tweezers (+ up) to avoid shorting cathode to anode!',
      summary: '1.55 V silver-oxide coin cell powering the 32,768 Hz crystal and coil for ~5 years.',
      materialSpec: '1.55 V Ag₂O coin battery · Spring stainless `+` retention strap',
      whyItMatters: 'Grabbing flat top & bottom faces with steel tweezers drains weeks of charge in seconds.',
      funFact: 'Total current draw averages well under 1 microamp—about 10,000× less than an LED.',
      colorHex: '#E2E8F0',
    },
    {
      id: 'dial_hands',
      order: 9,
      name: 'Dial & 1.20 / 0.70 / 0.17 mm Deadbeat Hands',
      shortName: 'Dial & Hands',
      layer: 'dial_hands',
      side: 'dial',
      dependsOn: ['battery_clamp'],
      requiredTool: 'hand_press',
      startOffset: [0, -10, 0],
      targetPos: [0, -0.8, 0],
      consequenceIfSkippedOrWrong: 'Quartz seconds hand drags or fails to step crisply onto hash indices.',
      shortTip: 'Use Hand Press carefully to align seconds hand dead-on the 12 o’clock index.',
      summary: 'Light aluminum/brass hands indexed sharply to hit each 6° 1 Hz tick mark.',
      materialSpec: '1.20 / 0.70 / 0.17 mm quartz tubes · Ultralight pointer profile',
      whyItMatters: 'Excessive hand mass bounces slightly after each 1 Hz step pulse.',
      funFact: 'Proper alignment lets every 1-second step land squarely onto the minute hash markers.',
      colorHex: '#E8EEF5',
    },
    {
      id: 'case_caseback',
      order: 10,
      name: '38 mm Slim Quartz Field Case & Snap/Screw Back',
      shortName: 'Case & Back',
      layer: 'casing',
      side: 'movement',
      dependsOn: ['dial_hands'],
      requiredTool: 'case_opener',
      startOffset: [0, 12, 0],
      targetPos: [0, 1.4, 0],
      consequenceIfSkippedOrWrong: 'Exposed PCB & silver-oxide cell corrode quickly in humidity.',
      shortTip: 'Seat into the ultra-thin 7.6 mm case and close the dustproof steel caseback.',
      summary: 'Slim 38 × 7.6 mm housing sealing the quartz electronics against moisture and dust.',
      materialSpec: '316L brushed case · O-ring gasket · Solid brushed back',
      whyItMatters: 'Humidity on gold PCB traces increases leakage current and slashes 5-year battery life.',
      funFact: 'At 2.60 mm movement thickness, slim quartz sits nearly 40% flatter on the wrist than CB-216.',
      colorHex: '#94A3B8',
    },
  ]
}

function buildCBHC5Steps(): AssemblyStepDef[] {
  return [
    {
      id: 'mainplate',
      order: 1,
      name: 'Dual-Tier Hybrid Chassis & Stamped Mainplate',
      shortName: 'Hybrid Plate',
      layer: 'foundation',
      side: 'movement',
      dependsOn: [],
      requiredTool: 'tweezers',
      startOffset: [0, 8, 0],
      targetPos: [0, 0, 0],
      consequenceIfSkippedOrWrong: 'Quartz electronics and upper chronograph deck lose vertical datum.',
      shortTip: 'Seat the Ø 30.8 mm composite baseplate carrying recessed wells for twin coils.',
      summary: 'Two-level platform separating lower electronics from upper steel chrono levers.',
      materialSpec: 'Dielectric resin base + rigid brass pillars · Ø 30.8 × 5.1 mm',
      whyItMatters: 'Ensures crisp pusher travel and prevents PCB shorting against chrono steel levers.',
      funFact: 'CB-HC5 delivers grab-and-go quartz accuracy paired with a tactile mechanical snap-reset chrono.',
      colorHex: '#475569',
    },
    {
      id: 'quartz_train',
      order: 2,
      name: 'Dual-Stepper Timekeeping Train & Twin Copper Coils',
      shortName: '2 Coils & Train',
      layer: 'power',
      side: 'movement',
      dependsOn: ['mainplate'],
      requiredTool: 'tweezers',
      startOffset: [5, 8, -3],
      targetPos: [4.2, 0.7, -3.5],
      consequenceIfSkippedOrWrong: 'Watch has either dead timekeeping OR no 5 bps chronograph drive.',
      shortTip: 'Seat both copper coils: one drives 1 Hz small seconds, the other fires 5 bps chrono!',
      summary: 'Independent stepper motors run timekeeping (1 Hz) and mechanical chrono (5 bps).',
      materialSpec: 'Dual enameled copper coils + 2 stepper rotors + time train',
      whyItMatters: 'Isolating motors lets the chrono hand sweep 5 ticks/sec with zero drag on time.',
      funFact: 'The 5 Hz-stepped chrono motor delivers the crisp sweeping motion of a traditional mechanical chronograph.',
      colorHex: '#B87333',
    },
    {
      id: 'pcb_battery',
      order: 3,
      name: 'Crescent Green PCB, CMOS IC & SR936SW Battery',
      shortName: 'PCB & Battery',
      layer: 'oscillator',
      side: 'movement',
      dependsOn: ['quartz_train'],
      requiredTool: 'tweezers',
      startOffset: [-5, 8, 2],
      targetPos: [-4.5, 0.85, 2.0],
      consequenceIfSkippedOrWrong: 'No 32,768 Hz frequency divider or 1.55 V cell powers either stepper motor.',
      shortTip: 'Install crescent emerald PCB & SR936SW coin cell with non-magnetic tweezers.',
      summary: '32,768 Hz quartz crystal, dual-channel CMOS divider IC & 3-year SR936SW cell.',
      materialSpec: 'Green FR4 crescent PCB · Dual stepper driver IC · SR936SW cell',
      whyItMatters: 'Both timekeeping (1 Hz) and chronograph (5 Hz) timing derive from one crystal.',
      funFact: 'Average cell lifespan assumes ~60 minutes of daily chrono use over ~3 years.',
      colorHex: '#155E3A',
    },
    {
      id: 'chrono_cams',
      order: 4,
      name: 'Central Chrono Wheel & 3 Heart-Shaped Reset Cams',
      shortName: '3 Heart Cams',
      layer: 'going_train',
      side: 'movement',
      dependsOn: ['pcb_battery'],
      requiredTool: 'tweezers',
      startOffset: [0, 9, 0],
      targetPos: [0, 1.85, 0],
      consequenceIfSkippedOrWrong: 'Chrono hand cannot zero mechanically when hammer strikes.',
      shortTip: 'Seat the central chrono wheel and sub-register arbors topped with heart cams.',
      summary: 'Hardened asymmetrical heart-shaped cams translate linear hammer blow to exact 0° rotation.',
      materialSpec: 'CNC-profiled hardened steel heart cams · Center chrono + 60m + 24h',
      whyItMatters: 'Wherever a cam stops, pushing a flat hammer edge onto its lobe spins it straight home.',
      funFact: 'Heart-cam geometry lets mechanical chronographs snap back to zero in under 0.02 seconds.',
      colorHex: '#E2E8F0',
    },
    {
      id: 'start_stop_lever',
      order: 5,
      name: '2 o’clock Start/Stop Operating Lever & Coupling',
      shortName: 'Start/Stop Lever',
      layer: 'winding_setting',
      side: 'movement',
      dependsOn: ['chrono_cams'],
      requiredTool: 'tweezers',
      startOffset: [7, 8, -4],
      targetPos: [6.4, 2.05, -2.8],
      consequenceIfSkippedOrWrong: '2h chrono pusher cannot mechanically latch/signal chrono start or stop.',
      shortTip: 'Align the long pivoting steel Start/Stop lever along the 2 o’clock pusher pin.',
      summary: 'Crisp tactile mechanical lever conveying pusher detent click and switch engagement.',
      materialSpec: 'Blanked & satin-brushed spring steel lever · 2h pusher interface',
      whyItMatters: 'Provides the unmistakable mechanical click instead of a soft membrane switch.',
      funFact: 'Pressing Start/Stop physically actuates steel levers like a classic mechanical column-wheel chrono.',
      colorHex: '#CBD5E1',
    },
    {
      id: 'return_springs',
      order: 6,
      name: 'Wire Returning Springs & Lever Jumpers',
      shortName: 'Return Springs',
      layer: 'winding_setting',
      side: 'movement',
      dependsOn: ['start_stop_lever'],
      requiredTool: 'tweezers',
      startOffset: [3, 9, 4],
      targetPos: [2.2, 2.1, 3.8],
      consequenceIfSkippedOrWrong: 'Reset hammer fails to rebound after striking cams, jamming the chrono.',
      shortTip: 'Seat fine wire return springs into bridge slots so levers snap cleanly back.',
      summary: 'Pre-tensioned wire springs storing crisp detent crispness and hammer rebound force.',
      materialSpec: 'Spring-tempered steel micro-springs',
      whyItMatters: 'A missing jumper turns tactile 2h/4h chronograph actuation mushy or permanently stuck.',
      funFact: 'Spring tension gives a Hybrid Mechanical Chrono pusher ~4× firmer detent snap than digital quartz.',
      colorHex: '#94A3B8',
    },
    {
      id: 'reset_hammer',
      order: 7,
      name: 'Dual-Beak Mechanical Zero-Reset Hammer',
      shortName: 'Reset Hammer',
      layer: 'escapement',
      side: 'movement',
      dependsOn: ['return_springs'],
      requiredTool: 'tweezers',
      startOffset: [-4, 10, 5],
      targetPos: [-1.8, 2.25, 2.2],
      consequenceIfSkippedOrWrong: 'Pressing 4h Reset fails to snap chrono hands instantaneously to 12 o’clock.',
      shortTip: 'Drop the Y-shaped steel reset hammer cleanly facing all 3 heart-shaped cams.',
      summary: 'Broad Y-shaped steel hammer physically slamming onto the 3 heart cams on 4h Reset.',
      materialSpec: 'Machined multi-beak steel hammer · Instantaneous snap action',
      whyItMatters: 'Replaces slow electronic reverse-stepping with true mechanical instant snap-back!',
      funFact: 'Pure quartz chronos step backward slowly; CB-HC5 snaps to 00:00 in a single eye blink.',
      colorHex: '#F06449',
    },
    {
      id: 'chrono_bridge',
      order: 8,
      name: 'Upper Brushed-Steel Chrono Deck Bridge',
      shortName: 'Chrono Bridge',
      layer: 'automatic',
      side: 'movement',
      dependsOn: ['reset_hammer'],
      requiredTool: 'tweezers',
      screwCheckpoint: {
        id: 'screw_chrono_bridge',
        stepId: 'chrono_bridge',
        label: 'Chrono Deck Securing Screws',
        coveredByStepId: 'case_caseback',
        screwPos: [5.5, 2.75, 4.2],
        screwPos2D: [5.5, 4.2],
        amplitudePenaltyDeg: 0,
        ratePenaltySecPerDay: 0,
        looseConsequence: 'Loose chrono deck allows the reset hammer to lift off the heart-cam plane.',
      },
      startOffset: [0, 10, 0],
      targetPos: [0, 2.55, 0],
      consequenceIfSkippedOrWrong: 'Chrono levers & cams float free under pusher impact.',
      shortTip: 'Cap the entire mechanical chronograph deck and tighten the securing screw.',
      summary: 'Clamps the mechanical chronograph levers and heart cams tightly onto the quartz base.',
      materialSpec: 'Brushed German silver / nickel steel top plate',
      whyItMatters: 'Withstands repeated hammer impacts without flexing or binding central wheels.',
      funFact: 'Notice there is NO oscillating rotor over CB-HC5—just crisp mechanical steel on green PCB.',
      colorHex: '#CBD5E1',
    },
    {
      id: 'case_pushers',
      order: 9,
      name: 'Racing Chrono Case Middle & Twin 2h/4h Pushers',
      shortName: '2h/4h Pushers',
      layer: 'casing',
      side: 'movement',
      dependsOn: ['chrono_bridge'],
      requiredTool: 'tweezers',
      startOffset: [10, 8, 0],
      targetPos: [14.5, 1.5, 0],
      consequenceIfSkippedOrWrong: 'No external push-buttons transmit finger force to Start/Stop and Reset levers.',
      shortTip: 'Align the dual spring-loaded 2 o’clock (Start) & 4 o’clock (Reset) pump pushers.',
      summary: 'Twin O-ring sealed pump pushers actuating the Start/Stop and Hammer Reset pins.',
      materialSpec: '316L polished pump pushers · Twin waterproof Viton seals',
      whyItMatters: 'Chrono pushers must stroke straight along their bore so levers never scrape sideways.',
      funFact: '2 o’clock always controls Start/Stop; 4 o’clock always drives mechanical Zero Reset.',
      colorHex: '#94A3B8',
    },
    {
      id: 'dial',
      order: 10,
      name: 'Panda Chronograph Dial & 3 / 6 / 9 Subdials',
      shortName: 'Panda Dial',
      layer: 'dial_hands',
      side: 'dial',
      dependsOn: ['case_pushers'],
      requiredTool: 'tweezers',
      startOffset: [0, -9, 0],
      targetPos: [0, -0.58, 0],
      consequenceIfSkippedOrWrong: 'Tri-compax 3/6/9 subdial arbors rub unaligned beneath dial apertures.',
      shortTip: 'Flip to dial side and seat the Panda White dial cleanly over all 3 register posts.',
      summary: 'High-contrast white dial with matte-black 24h (3h), 1 Hz seconds (6h) & 60m chrono (9h) tracks.',
      materialSpec: 'Lacquer white dial plate · Contrast black recessed sub-registers',
      whyItMatters: 'Must seat dead flat so central and tri-subdial hands clear cleanly.',
      funFact: 'At 6 o’clock sits the continuous 1 Hz quartz sub-seconds, freeing center shaft for chrono!',
      colorHex: '#F3F4F6',
    },
    {
      id: 'hands_hm',
      order: 11,
      name: 'Hour, Minute & 3 / 6 / 9 Register Subdial Hands',
      shortName: 'Main & Sub Hands',
      layer: 'dial_hands',
      side: 'dial',
      dependsOn: ['dial'],
      requiredTool: 'hand_press',
      startOffset: [0, -10, 0],
      targetPos: [0, -0.95, 0],
      consequenceIfSkippedOrWrong: 'Misaligned subdial pointers misread chrono minutes on instant reset.',
      shortTip: 'Press Hour, Minute & all 3 subdial pointers pointing strictly at 12/00.',
      summary: 'Zeroes the 60m chrono minute counter & 24h pointer cleanly before mounting central sweep.',
      materialSpec: 'Architectural baton main hands + micro register needles',
      whyItMatters: 'When the heart cam snaps home, zeroed hands must hit straight vertically on 60/00.',
      funFact: 'Pressing tiny subdial hands straight requires gentle parallel die tips.',
      colorHex: '#E8EEF5',
    },
    {
      id: 'hand_sec',
      order: 12,
      name: 'Central 5-bps Mechanical Sweep Chrono Hand',
      shortName: 'Chrono Sweep',
      layer: 'dial_hands',
      side: 'dial',
      dependsOn: ['hands_hm'],
      requiredTool: 'hand_press',
      startOffset: [0, -11, 0],
      targetPos: [0, -1.25, 0],
      consequenceIfSkippedOrWrong: 'Hammer snap-back shock loosens a poorly seated chrono hand collet!',
      shortTip: 'Seat the coral-tipped central chrono sweep firmly using the Hand Press!',
      summary: 'Reinforced center chrono sweep hand built to survive rapid hammer zero-reset shocks.',
      materialSpec: 'Coral-tipped sweep needle · High-grip center tube',
      whyItMatters: 'Because mechanical reset stops angular velocity instantly, collet grip must be extra tight.',
      funFact: 'Unlike running seconds, this central needle stays parked at 12:00 until 2h is pressed!',
      colorHex: '#F06449',
    },
    {
      id: 'case_caseback',
      order: 13,
      name: 'Tachymeter Bezel & Caseback Seal',
      shortName: 'Tachy & Back',
      layer: 'casing',
      side: 'movement',
      dependsOn: ['hand_sec'],
      requiredTool: 'case_opener',
      startOffset: [0, 12, 0],
      targetPos: [0, 2.0, 0],
      consequenceIfSkippedOrWrong: 'Leaves ceramic tachymeter ring & rear quartz coil pack exposed.',
      shortTip: 'Torque down the steel caseback cleanly over the Hybrid Chrono assembly.',
      summary: 'Seals the 39 mm Racing Panda Chrono chassis with ceramic 400-UPH tachymeter scale.',
      materialSpec: 'Ceramic tachymeter ring · 316L screw-down back',
      whyItMatters: 'Protects both the lubricated chrono deck and sensitive CMOS coils from sweat.',
      funFact: 'Using the central sweep hand + tachymeter calculates speed over 1 measured kilometer or mile!',
      colorHex: '#94A3B8',
    },
  ]
}

function buildCBEG72Steps(): AssemblyStepDef[] {
  return [
    {
      id: 'mainplate',
      order: 1,
      name: 'Linear-Frosted Rhodium Mainplate',
      shortName: 'Frosted Plate',
      layer: 'foundation',
      side: 'movement',
      dependsOn: [],
      requiredTool: 'tweezers',
      startOffset: [0, 8, 0],
      targetPos: [0, 0, 0],
      consequenceIfSkippedOrWrong: 'Zero datum reference for 72h barrel, Glide Wheel & Triple-Mode EM coil.',
      shortTip: 'Seat the Ø 30.0 mm linear-frosted rhodium mainplate into the assembly holder.',
      summary: 'Rigid frosted rhodium foundation machined with fine linear grain striping.',
      materialSpec: 'Rhodium brass · Linear Frosting stripes · Ø 30.0 × 5.8 mm',
      whyItMatters: 'Glide wheel magnetic air-gap tolerances require extreme axial rigidity.',
      funFact: 'Fine diagonal frosting scatters exhibition caseback light evenly across bridges.',
      colorHex: '#CFD6DF',
    },
    {
      id: 'barrel',
      order: 2,
      name: '72-Hour High-Torque EM-Glide Barrel',
      shortName: '72h Barrel',
      layer: 'power',
      side: 'movement',
      dependsOn: ['mainplate'],
      requiredTool: 'tweezers',
      oilCheckpoint: {
        id: 'oil_barrel_arbor',
        stepId: 'barrel',
        label: 'High-Torque Barrel Arbor',
        recommendedOil: 'oiler_heavy',
        coveredByStepId: 'train_bridge',
        jewelPos: [-5.05, 1.55, -5.05],
        jewelPos2D: [-5.05, -5.05],
        amplitudePenaltyDeg: 22,
        ratePenaltySecPerDay: 2,
        wrongOilAmplitudePenaltyDeg: 10,
        wrongOilRatePenaltySecPerDay: 1,
        dryConsequence: 'Dry 72h barrel arbor reduces reserve efficiency and causes irregular Glide Wheel current.',
        wrongOilConsequence: 'Light Oiler A oil migrates off high-torque barrel steel under 72h mainspring tension.',
      },
      startOffset: [-5, 8, -5],
      targetPos: [-5.05, 0.95, -5.05],
      consequenceIfSkippedOrWrong: 'Zero stored mechanical energy to spin the Glide Wheel generator.',
      shortTip: 'Lower the 72h high-elasticity alloy mainspring barrel into the power recess.',
      summary: '100% pure mechanical mainspring energy storing ~72 hours (3 full days) of power.',
      materialSpec: 'High-elasticity alloy mainspring · ~72 h reserve',
      whyItMatters: 'EM-Glide Drive needs ZERO battery because this mainspring provides 100% of drive energy!',
      funFact: 'Roughly 99% of EM-Glide energy still turns hands mechanically—tiny fractions make µW electricity.',
      colorHex: EDUCATIONAL_COLORS.barrel,
    },
    {
      id: 'gear_train',
      order: 3,
      name: 'Unidirectional High-Ratio Gear Train',
      shortName: 'Going Train',
      layer: 'going_train',
      side: 'movement',
      dependsOn: ['barrel'],
      requiredTool: 'tweezers',
      startOffset: [3, 8, 2],
      targetPos: [2.5, 1.5, 0],
      consequenceIfSkippedOrWrong: 'Barrel torque cannot step up cleanly to drive hands & 8 rps Glide Wheel.',
      shortTip: 'Mesh center, third & fourth wheels continuously—no ticking stop-and-go impacts!',
      summary: 'Gear train transforms slow barrel unwinding smoothly toward 8 revolutions/sec.',
      materialSpec: 'Multi-wheel smooth tooth profile · Zero escapement shock wear',
      whyItMatters: 'Because gears never stop and lock 21,600 times/hr, tooth wear drops dramatically.',
      funFact: 'Stepping up from 1/6 rev/hr at barrel to 8 rev/s at Glide Wheel spans a >170,000× ratio!',
      colorHex: EDUCATIONAL_COLORS.centerWheel,
    },
    {
      id: 'reserve_diff',
      order: 4,
      name: '72-Hour Power Reserve Differential Gear',
      shortName: 'Reserve Diff.',
      layer: 'winding_setting',
      side: 'movement',
      dependsOn: ['gear_train'],
      requiredTool: 'tweezers',
      startOffset: [-4, 8, 4],
      targetPos: [-6.8, 1.4, 3.2],
      consequenceIfSkippedOrWrong: 'Dial-side 7–8 o’clock power reserve fan needle cannot track mainspring wind.',
      shortTip: 'Install the planetary differential gear wheel linking barrel winding vs train discharge.',
      summary: 'Measures net mainspring wind continuously for the Frosted Drift dial indicator.',
      materialSpec: 'Planetary differential gear pair · 0–72h stroke',
      whyItMatters: 'Shows remaining hours accurately while manually or automatically winding.',
      funFact: 'On EM-Glide Drive, the reserve needle glides upward smoothly as the twin-pawl lever winds.',
      colorHex: '#D3A832',
    },
    {
      id: 'glide_wheel',
      order: 5,
      name: 'Unidirectional 3-Arm 8 rps Glide Wheel',
      shortName: 'Glide Wheel',
      layer: 'escapement',
      side: 'movement',
      dependsOn: ['reserve_diff'],
      requiredTool: 'tweezers',
      startOffset: [2, 9, 6],
      targetPos: [2.5, 2.2, 6.2],
      consequenceIfSkippedOrWrong: 'No electromagnetic braking rotor exists — mainspring would run wild!',
      shortTip: 'Mount the sleek 3-arm rotor glide wheel cleanly at the end of the high-speed train.',
      summary: 'Replaces the entire balance wheel, hairspring & pallet fork: spins one way at 8 rps!',
      materialSpec: 'Neodymium magnetic rotor + 3-arm low-inertia wheel · 480 RPM (8 rev/s)',
      whyItMatters: 'Spins one direction only, acting simultaneously as electric generator AND eddy-current brake.',
      funFact: 'If unbraked by the regulator IC, the Glide Wheel would unwind a 72h barrel in minutes!',
      colorHex: '#38BDF8',
    },
    {
      id: 'train_bridge',
      order: 6,
      name: 'Linear-Frosted Main Train Bridge',
      shortName: 'Frosted Bridge',
      layer: 'going_train',
      side: 'movement',
      dependsOn: ['glide_wheel'],
      requiredTool: 'tweezers',
      oilCheckpoint: {
        id: 'oil_train_jewels',
        stepId: 'train_bridge',
        label: 'Upper Ruby Pivots & Glide Cap',
        recommendedOil: 'oiler_light',
        coveredByStepId: 'rotor',
        jewelPos: [2.5, 3.05, 6.2],
        jewelPos2D: [2.5, 6.2],
        amplitudePenaltyDeg: 18,
        ratePenaltySecPerDay: 2,
        wrongOilAmplitudePenaltyDeg: 10,
        wrongOilRatePenaltySecPerDay: 1,
        dryConsequence: 'Dry 480 RPM Glide Wheel ruby pivot increases friction drag on brake control.',
        wrongOilConsequence: 'Thick Oiler B grease slows high-speed 8 rps Glide Wheel rotation cleanly.',
      },
      screwCheckpoint: {
        id: 'screw_train_bridge',
        stepId: 'train_bridge',
        label: 'Train Bridge Blued Screws',
        coveredByStepId: 'rotor',
        screwPos: [6.4, 3.1, -2.5],
        screwPos2D: [6.4, -2.5],
        amplitudePenaltyDeg: 15,
        ratePenaltySecPerDay: 1,
        looseConsequence: 'Loose bridge widens Glide Wheel endshake and induces uneven magnetic braking.',
      },
      startOffset: [0, 9, 0],
      targetPos: [0, 2.75, 0],
      consequenceIfSkippedOrWrong: 'Leaves barrel, differential & 8 rps Glide Wheel unretained.',
      shortTip: 'Cap the train cleanly with the linear-frosted bridge and oil upper ruby pivots.',
      summary: 'High-rigidity bridge anchoring the high-torque barrel through the 8 rps Glide Wheel.',
      materialSpec: 'Linear-frosted rhodium bridge · Synthetic ruby pivots',
      whyItMatters: 'Keeps the magnetic Glide Wheel perfectly parallel inside the EM regulator stator gap.',
      funFact: 'Linear Frosting finishes bridge perimeters with fine beveled chamfers that catch exhibition light.',
      colorHex: '#DCE2EA',
    },
    {
      id: 'magic_lever',
      order: 7,
      name: 'Bi-Directional Twin-Pawl Winding Cam',
      shortName: 'Twin-Pawl Lever',
      layer: 'automatic',
      side: 'movement',
      dependsOn: ['train_bridge'],
      requiredTool: 'tweezers',
      startOffset: [-3, 9, -2],
      targetPos: [-2.2, 3.3, -2.0],
      consequenceIfSkippedOrWrong: 'Automatic rotor spins without transferring wrist energy to the 72h barrel.',
      shortTip: 'Seat the V-shaped twin-pawl lever onto the automatic winding hub.',
      summary: 'Compact cam & twin pawls converting bidirectional rotor swing into winding.',
      materialSpec: 'High-durability alloy V-lever · Zero reversing gear stack',
      whyItMatters: 'Delivers fast automatic top-up efficiency for the 72-hour alloy barrel.',
      funFact: 'Bi-directional twin pawls wind up to 30% faster than traditional reversing wheels.',
      colorHex: EDUCATIONAL_COLORS.fourthWheel,
    },
    {
      id: 'rotor',
      order: 8,
      name: 'Openworked EM-Glide Oscillating Rotor',
      shortName: 'Glide Rotor',
      layer: 'automatic',
      side: 'movement',
      dependsOn: ['magic_lever'],
      requiredTool: 'tweezers',
      screwCheckpoint: {
        id: 'screw_rotor',
        stepId: 'rotor',
        label: 'Rotor Center Bearing Screw',
        coveredByStepId: 'case_caseback',
        screwPos: [0, 4.45, 0],
        screwPos2D: [0, 0],
        amplitudePenaltyDeg: 10,
        ratePenaltySecPerDay: 0,
        looseConsequence: 'Loose rotor center screw allows oscillating weight to graze bridge stripes.',
      },
      startOffset: [6, 10, 6],
      targetPos: [0, 4.05, 0],
      consequenceIfSkippedOrWrong: 'Movement operates strictly manual-wind unless rotor is seated.',
      shortTip: 'Mount the cutaway oscillating rotor cleanly onto the central bearing.',
      summary: 'Weighted rotor swinging gently with daily motion to wind the 72-hour barrel.',
      materialSpec: 'Openworked tungsten-rim rotor · Linear-frosted satin finish',
      whyItMatters: 'Cutaway windows showcase the EM regulator stator and spinning Glide Wheel below.',
      funFact: 'Watch closely from the caseback to see the Glide Wheel spin smoothly under the glass!',
      colorHex: '#C5CCD6',
    },
    {
      id: 'em_brake_coil',
      order: 9,
      name: 'Crescent Triple-Mode EM Copper Stator Coil & Yoke',
      shortName: 'EM Stator Coil',
      layer: 'oscillator',
      side: 'movement',
      dependsOn: ['glide_wheel', 'train_bridge'],
      requiredTool: 'tweezers',
      startOffset: [6, 9, 6],
      targetPos: [3.2, 2.35, 6.4],
      consequenceIfSkippedOrWrong: 'No electromagnetic brake regulates Glide Wheel speed — precision fails completely.',
      shortTip: 'Wrap the crescent copper coil snug around the spinning Glide Wheel perimeter.',
      summary: 'Generates ~25 nW current from spinning Glide Wheel and applies silent magnetic brake.',
      materialSpec: 'Multi-layered copper stator bobbin + laminated soft-iron crescent yoke',
      whyItMatters: 'Combines 3 energies: mechanical torque -> electrical induction -> magnetic braking.',
      funFact: 'Braking modulates every rotation cleanly without metal-on-metal pallet contact (0 dB silent!).',
      colorHex: '#B87333',
    },
    {
      id: 'quartz_flex_ic',
      order: 10,
      name: 'Sealed 32,768 Hz Quartz Capsule & Flex IC Bridge',
      shortName: 'Quartz & IC',
      layer: 'oscillator',
      side: 'movement',
      dependsOn: ['em_brake_coil'],
      requiredTool: 'tweezers',
      startOffset: [-5, 10, 6],
      targetPos: [-1.5, 2.85, 6.8],
      consequenceIfSkippedOrWrong: 'Coil lacks 32,768 Hz crystal timing reference (~±1 s/d accuracy lost).',
      shortTip: 'Seat the compact golden flex IC bridge cleanly beside the Glide Wheel—ZERO battery!',
      summary: 'Reference 32,768 Hz oscillator compares Glide Wheel speed vs crystal & fires brake pulses.',
      materialSpec: 'Zero-battery SOIC ultra-low-power (~25 nW) IC · Vacuum quartz capsule · Flex foil',
      whyItMatters: 'Because current induces directly from the mainspring-driven Glide Wheel, NO battery exists!',
      funFact: 'EM-Glide accuracy (~±1 s/d) rivals high-precision quartz without needing a coin cell.',
      colorHex: '#E2BE72',
    },
    {
      id: 'dial',
      order: 11,
      name: 'Frosted Drift White Dial & 72h Gauge',
      shortName: 'Frosted Dial',
      layer: 'dial_hands',
      side: 'dial',
      dependsOn: ['rotor', 'quartz_flex_ic'],
      requiredTool: 'tweezers',
      startOffset: [0, -9, 0],
      targetPos: [0, -0.58, 0],
      consequenceIfSkippedOrWrong: 'No dial face or 7–8 o’clock power reserve scale sits under the Mirror-Bevel hands.',
      shortTip: 'Flip to dial side and seat the textured white Frosted Drift dial over center & 7:30 pinions.',
      summary: 'Linear-frosted winter silver-white surface with 3h date & 7–8h power reserve sector.',
      materialSpec: 'Silver-plated micro-embossed dial plate · 72h reserve fan arc',
      whyItMatters: 'Diamond-cut applied indices demand flush alignment around both pinions.',
      funFact: 'Frosted Drift dials achieve crisp depth via silver-plated surface micro-graining.',
      colorHex: '#F5F7FA',
    },
    {
      id: 'hands_hm',
      order: 12,
      name: 'Mirror-Bevel Dauphine Hands & Reserve Fan Needle',
      shortName: 'Mirror Hands',
      layer: 'dial_hands',
      side: 'dial',
      dependsOn: ['dial'],
      requiredTool: 'hand_press',
      startOffset: [0, -10, 0],
      targetPos: [0, -0.95, 0],
      consequenceIfSkippedOrWrong: 'Multi-faceted dauphine blades scuff against high bevels or reserve pointer.',
      shortTip: 'Press Mirror-Bevel Dauphine Hour, Minute & 7:30 Power Reserve hands parallel.',
      summary: '5-facet diamond-beveled Mirror-Bevel blades catching razor-sharp highlights across the dial.',
      materialSpec: 'Diamond-cut Mirror-Bevel rhodium dauphine hands + 72h reserve indicator',
      whyItMatters: 'Mirror chamfers allow dark-room readability even without luminous strips.',
      funFact: 'Each Dauphine hand exhibits distortion-free facets finished by hand lapping.',
      colorHex: '#E8EEF5',
    },
    {
      id: 'hand_sec',
      order: 13,
      name: 'Heat-Blued Continuous Glide Sweep Hand',
      shortName: 'Blued Glide Sec',
      layer: 'dial_hands',
      side: 'dial',
      dependsOn: ['hands_hm'],
      requiredTool: 'hand_press',
      startOffset: [0, -11, 0],
      targetPos: [0, -1.25, 0],
      consequenceIfSkippedOrWrong: 'Off-axis seconds collet obscures the signature continuous silent glide sweep.',
      shortTip: 'Center the vibrant heat-blued steel seconds needle delicately with the Hand Press.',
      summary: 'Tempered blue steel sweep drifting seamlessly with ZERO discrete tick steps.',
      materialSpec: 'Heat-blued carbon steel pointer · 0.21 mm tube · Counterpoise balance',
      whyItMatters: 'Because it is driven continuously without pallet stops, the blue needle never shudders!',
      funFact: 'Watch closely: unlike 6 bps (CB-216) or 8 bps (CB-288), CB-EG72 has ZERO step increments.',
      colorHex: '#2563EB',
    },
    {
      id: 'case_caseback',
      order: 14,
      name: 'Heritage Drift 40.5 mm Case & Sapphire Exhibition Back',
      shortName: 'Heritage Case',
      layer: 'casing',
      side: 'movement',
      dependsOn: ['hand_sec'],
      requiredTool: 'case_opener',
      startOffset: [0, 12, 0],
      targetPos: [0, 2.0, 0],
      consequenceIfSkippedOrWrong: 'Leaves magnetic Triple-Mode EM stator and frosted bridges exposed to dust.',
      shortTip: 'Seat into the Mirror-Bevel polished case and lock the exhibition crystal back.',
      summary: 'Distortion-free mirror bezel planes paired with rear sapphire revealing the Glide Wheel.',
      materialSpec: 'Mirror-Bevel finished steel case · Anti-reflective sapphire front & back',
      whyItMatters: 'Preserves spotless 0 dB electromagnetic speed stability for decades between services.',
      funFact: 'Even in silent slow motion, you can watch the Glide Wheel revolve smoothly under the glass.',
      colorHex: '#CBD5E1',
    },
  ]
}

export function getAssemblyStepsForCaliber(
  caliberId: LearnableCaliberId = 'cb_216',
): AssemblyStepDef[] {
  if (caliberId === 'cb_216') return ASSEMBLY_STEPS
  const cached = CALIBER_STEP_CACHE.get(caliberId)
  if (cached) return cached

  let steps: AssemblyStepDef[] = ASSEMBLY_STEPS

  if (caliberId === 'cb_q10') {
    steps = buildCBQ10Steps()
    CALIBER_STEP_CACHE.set(caliberId, steps)
    return steps
  }
  if (caliberId === 'cb_hc5') {
    steps = buildCBHC5Steps()
    CALIBER_STEP_CACHE.set(caliberId, steps)
    return steps
  }
  if (caliberId === 'cb_eg72') {
    steps = buildCBEG72Steps()
    CALIBER_STEP_CACHE.set(caliberId, steps)
    return steps
  }

  if (caliberId === 'cb_252') {
    steps = applyOverrides(ASSEMBLY_STEPS, {
      mainplate: {
        name: 'CB-252 Arabesque Rhodium Mainplate',
        shortName: 'Mainplate',
        materialSpec: 'Rhodium-plated brass · Ø 30.0 mm · Anti-magnetic dual-barrel wells',
        summary: 'Oversized 30.0 mm Precision Dual-Barrel chassis engineered for twin series barrels.',
      },
      barrel: {
        name: 'Twin Series-Coupled Mainspring Barrels (Barrels 1 & 2)',
        shortName: 'Twin Barrels',
        materialSpec: 'Dual DLC-coated barrels · Series-linked ~60 h power reserve',
        shortTip: 'Seat primary and secondary series barrels side-by-side to equalize 60 h torque.',
        summary: 'Twin barrels mounted in series stabilize torque delivery across 60 hours at 25,200 vph.',
        funFact: 'Because both barrels discharge in sequence, isochronism stays flat for Precision Dual-Barrel Spec (0/+5 s/d).',
      },
      train_bridge: {
        name: 'Arabesque Striped Train Wheel Bridge',
        shortName: 'Arabesque Bridge',
        materialSpec: 'Rhodium brass · Radiant sweeping Geneva stripes',
        summary: 'Radiating striped bridge retaining the 25,200 vph Dual-Impulse gear train.',
      },
      pallet_fork: {
        name: 'Dual-Impulse 3-Tier Escape Wheel & 3-Stone Lever',
        shortName: 'Dual-Impulse Esc.',
        materialSpec: '3-level radial LIGA nickel-phosphorus escape + 3 ruby impulse stones',
        shortTip: 'Mesh the 3-level Dual-Impulse escape wheel with the 3-stone lever before capping.',
        summary: 'Dual-Impulse 3-Tier escapement transfers radial impulse rather than sliding friction.',
        whyItMatters: 'Radial impulse drastically cuts sliding wear and extends service intervals.',
        funFact: 'CB-252 beats at 25,200 vph (3.5 Hz / 7 bps), tuned specifically for silicon hairspring resilience.',
      },
      balance_assembly: {
        name: 'Blackened Balance Bridge & Silicon Hairspring Balance',
        shortName: 'Silicon Balance',
        materialSpec: 'Non-magnetic black silicon hairspring · Blackened traversing bridge',
        summary: 'Non-magnetic silicon hairspring resilient past 15,000 gauss under a blackened full bridge.',
        funFact: 'Two gold rim inertia weights replace a conventional regulator arm for shockproof precision.',
      },
      rotor: {
        name: 'Arabesque Full-Bridge Tungsten Rotor',
        shortName: 'Arabesque Rotor',
        materialSpec: 'Swirling-wave rhodium rotor · Ceramic ball-bearing hub',
        summary: 'Bidirectional ceramic-bearing rotor winding both twin barrels cleanly.',
      },
    })
  } else if (caliberId === 'cb_288') {
    steps = applyOverrides(ASSEMBLY_STEPS, {
      mainplate: {
        name: 'CB-288 Chronometer Lab Mainplate',
        shortName: 'Mainplate',
        materialSpec: 'Perlage rhodium chassis · Ø 28.5 mm · 31 synthetic rubies',
        summary: 'Rigid Ø 28.5 mm mainplate engineered for thin-wall barrel and Hollow-Lattice efficiency.',
      },
      barrel: {
        name: 'High-Capacity Thin-Wall Mainspring Barrel (70h)',
        shortName: '70h Barrel',
        materialSpec: 'Micro-thinned alloy barrel drum (+50% spring capacity · 70 h)',
        summary: 'Precision-thinned barrel wall enlarges internal space for a 70-hour mainspring.',
        funFact: 'Machining the barrel wall thinner added 10+ hours of extra reserve inside a Ø 28.5 mm footprint.',
      },
      pallet_fork: {
        name: 'Hollow-Lattice Nickel-Phosphorus Escapement',
        shortName: 'Hollow-Lattice',
        materialSpec: 'Openworked paramagnetic LiGA escape wheel & skeleton lever (~+15% efficiency)',
        shortTip: 'Seat the lightweight Hollow-Lattice escape wheel cleanly beneath the pallet cock.',
        summary: 'Openworked Hollow-Lattice geometry raises escapement efficiency by ~15% at 28,800 vph.',
      },
      balance_assembly: {
        name: 'Traversing Bridge, Rim Inertia Nuts & Blue Alloy Overcoil',
        shortName: 'Blue Overcoil',
        materialSpec: 'Nb-Zr blue alloy overcoil hairspring · Shock mount · 4 gold Rim Inertia Nuts',
        shortTip: 'Lower the full traversing bridge and align the electric-blue overcoil balance cleanly.',
        summary: 'Blue niobium-zirconium alloy overcoil beats at 4 Hz with high thermal and shock stability.',
        funFact: 'The oxide blue hue signals paramagnetic alloy stability paired with concentric +Y overcoil breathing.',
      },
      magic_lever: {
        name: 'Crimson Anodized Bidirectional Reversing Wheels',
        shortName: 'Red Reversers',
        materialSpec: 'Twin anodized red (#E11D48) bidirectional clutching reversers',
        shortTip: 'Install both iconic crimson anodized reversing wheels to rectify bidirectional rotor swing.',
        summary: 'Dual crimson low-friction reversing wheels transfer both clockwise and counter-clockwise rotor torque.',
      },
      rotor: {
        name: 'Openworked Ball-Bearing Oscillating Rotor',
        shortName: 'Openworked Rotor',
        materialSpec: 'Cutaway rhodium monobloc rotor · Heavy tungsten rim',
        summary: 'Openworked rotor spins cleanly over the blue overcoil and crimson reversing wheel train.',
      },
    })
  } else if (caliberId === 'cb_33u') {
    steps = applyOverrides(ASSEMBLY_STEPS, {
      mainplate: {
        name: 'Ultra-Thin 3.30 mm CB-33U CNC Mainplate',
        shortName: '3.3mm Mainplate',
        materialSpec: 'Ultra-slim Ø 26.0 × 3.30 mm rhodium brass · Chamfered jewel sinks',
        summary: 'Razor-slim Ø 26.0 mm chassis compressed into just 3.30 mm total calibre height.',
      },
      gear_train: {
        name: 'Ultra-Thin Compressed 28,800 vph Train',
        shortName: 'Ultra-Thin Train',
        materialSpec: 'Zero-clearance slim brass gears · Ceramic central bearings',
        summary: 'Micron-tolerance flat gear planes fit into an 8.2 mm ultra-thin dress case envelope.',
      },
      balance_assembly: {
        name: 'Free-Sprung 4 Hz Balance & Fine Rhodium Cock',
        shortName: 'Free-Sprung Bal.',
        materialSpec: 'Multi-Day Lab Control regulated balance · Slim full cock',
        summary: 'Adjusted across 6 positions and temperatures under Multi-Day Lab Control standards.',
      },
      magic_lever: {
        name: 'Ceramic Ball-Bearing Automatic Winding Bridge',
        shortName: 'Ceramic Bridge',
        materialSpec: 'Lubrication-free zirconium oxide ceramic ball track',
        summary: 'Oil-free ceramic bearings carry perimeter weight forces cleanly without adding thickness.',
      },
      rotor: {
        name: '22k Rose-Gold Skeletonized Peripheral Rotor',
        shortName: '22k Gold Rotor',
        materialSpec: 'Solid 22k rose-gold outer inertial ring · Skeleton spokes',
        summary: 'Concentrates winding mass along the 22k rose-gold outer ring so the movement shines unobstructed.',
        funFact: 'Moving mass to a 22k gold outer ring lowers total movement height while preserving high winding inertia.',
      },
    })
  } else if (caliberId === 'cb_160r') {
    steps = applyOverrides(ASSEMBLY_STEPS, {
      mainplate: {
        name: '18k Solid Rose Gold Five-Day Mainplate',
        shortName: '18k Gold Plate',
        materialSpec: 'Solid 18k rose gold (#DDA08E) · Circular graining · Ø 30.8 mm',
        summary: 'Warm 18k solid rose gold mainplate unique to the CB-160R Five-Day atelier calibre.',
      },
      barrel: {
        name: '1-Meter Long 160-Hour Five-Day Mainspring Barrel',
        shortName: '160h Barrel',
        materialSpec: 'Extra-long ~1 m alloy mainspring delivering ~160 h (5+ days) at 3 Hz',
        summary: 'Oversized single mainspring stores ~160 hours of energy (~5+ days) inside a 5.8 mm profile.',
        funFact: 'Its power-reserve differential continuously tracks winding reserve across 5+ days cleanly.',
      },
      train_bridge: {
        name: '18k Rose Gold Circular-Grained Train Bridges',
        shortName: '18k Gold Bridges',
        materialSpec: 'Solid 18k rose gold · Circular brushed striping',
        summary: 'Warm rose gold bridges bevel-chamfered by hand over blued and polished screw heads.',
      },
      balance_assembly: {
        name: 'Atelier Balance & 18k Rose Gold Cock',
        shortName: 'Atelier Balance',
        materialSpec: '21,600 vph free-sprung balance · Flat low-expansion balance spring',
        summary: 'High-inertia free-sprung balance tuned strictly for long-duration chronometric amplitude.',
      },
      magic_lever: {
        name: 'Unidirectional Ceramic Ball-Bearing Reduction Gear',
        shortName: 'Ceramic Gear',
        materialSpec: 'Low-friction unidirectional self-winding pinion system',
        summary: 'Winds the oversized 1-meter mainspring even from gentle sedentary wrist movements.',
      },
      rotor: {
        name: 'Off-Center 22k Gold Guilloché Rotor',
        shortName: 'Off-Center Rotor',
        materialSpec: 'Solid 22k gold barleycorn-guilloché rotor mounted asymmetrically',
        shortTip: 'Seat the off-center 22k guilloché rotor cleanly so the large 160h barrel stays visible.',
        summary: 'Asymmetric 22k gold guilloché rotor swings freely without obscuring the rose-gold barrel.',
      },
      hands_hm: {
        name: 'Blued Steel Hour & Minute Dress Hands',
        shortName: 'Hour & Min Hands',
        materialSpec: 'Open-eye dress hands (no central seconds stack)',
        summary: 'Press Hour & Minute hands parallel onto center pinions while small seconds uses the 6h sub-dial.',
      },
      hand_sec: {
        name: '6 o’clock Small Seconds Sub-Dial Pointer',
        shortName: 'Small Seconds',
        materialSpec: 'Sub-register counter hand seated cleanly over the fourth-wheel extension',
        summary: 'Compact sub-seconds hand sweeping the 6 o’clock engine-turned guilloché register.',
      },
    })
  } else if (caliberId === 'cb_ot4') {
    steps = applyOverrides(
      ASSEMBLY_STEPS,
      {
        mainplate: {
          name: 'Blued-Titanium Celestial Star Baseplate',
          shortName: 'Star Baseplate',
          materialSpec: 'Grade 5 anodized midnight-blue titanium · Gold celestial indices · Ø 36 mm',
          summary: 'Midnight blued titanium baseplate forming the celestial backdrop beneath the orbital satellites.',
        },
        barrel: {
          name: 'Twin Baseplate Manual-Wind Mainspring Barrels',
          shortName: 'Dual Manual Barrels',
          materialSpec: 'Parallel series-driven ~60 h manual barrels · ~13.5 mm tall stack',
          summary: 'High-torque manual barrels supply massive lift force required to drive a 4-arm vertical carousel.',
        },
        gear_train: {
          name: 'Central Planetary Ring & Elevation Gear Train',
          shortName: 'Planetary Ring',
          materialSpec: 'Precision brass perimeter track + planetary pinion stage',
          summary: 'Transfers vertical torque up the central column to revolve the 4-arm orbital satellite carrier.',
        },
        train_bridge: {
          name: 'Openworked Concentric Spider Bridge',
          shortName: 'Spider Bridge',
          materialSpec: 'Skeletonized gold-plated central support spider',
          summary: 'Anchors the planetary gear ring and dual manual barrels beneath the celestial floor.',
        },
        winding_stem: {
          name: 'Rear Lift-Out Bow Winding & Time-Setting Key',
          shortName: 'Rear Winding Bow',
          materialSpec: 'Caseback dual folding titanium bows for winding & differential setting',
          summary: 'Discrete caseback bows wind both barrels and set the rotating sub-dial hands cleanly.',
        },
        pallet_fork: {
          name: 'Tourbillon Escape Wheel & Carrier Pinion',
          shortName: 'Tourb. Escape',
          materialSpec: 'High-efficiency tourbillon escape pinion meshing with cage',
          summary: 'Provides the crisp 3 Hz escapement impulse feeding the rotating flying tourbillon.',
        },
        pallet_cock: {
          name: '4-Arm Vertical Orbital Satellite Carrier',
          shortName: 'Orbital Carrier',
          requiredTool: 'tweezers',
          screwCheckpoint: {
            id: 'screw_pallet_cock',
            stepId: 'pallet_cock',
            label: 'Carrier Column Bearing Lock Screw',
            coveredByStepId: 'balance_assembly',
            screwPos: [0, 3.05, 0],
            screwPos2D: [0, 0],
            amplitudePenaltyDeg: 40,
            ratePenaltySecPerDay: 22,
            looseConsequence: 'Loose orbital column lets the 4-arm satellite carriage wobble and foul the sapphire dome.',
          },
          summary: 'Central titanium spider rotating continuously in XZ, carrying all four celestial satellites.',
          shortTip: 'Mount the 4-arm vertical orbital carrier onto the central column and lock the center bearing screw.',
        },
        balance_assembly: {
          name: 'Arm 1: 60-Second Flying Tourbillon Cage & Balance',
          shortName: 'Flying Tourbillon',
          materialSpec: 'Ultra-light titanium cage · 1 rev/min spin · Oscillating 3 Hz balance',
          shortTip: 'Seat the 60s flying tourbillon cage onto Arm 1 after locking the orbital carrier.',
          summary: 'Arm 1 spins a complete 360° tourbillon revolution every 60 seconds to average gravity errors.',
          consequenceIfSkippedOrWrong:
            'Installing the Flying Tourbillon before the 4-Arm Orbital Carrier drops it straight into the baseplate!',
        },
        magic_lever: {
          name: 'Arms 2 & 3: Hand-Lacquered Earth Globe & Faceted Diamond Moon',
          shortName: 'Earth & Diamond',
          materialSpec: 'Lacquered magnesium globe + crystal-cut diamond sphere · Counterbalanced mass',
          shortTip: 'Balance Arms 2 & 3 opposite each other with the Earth globe and faceted diamond moon.',
          summary: 'Rotating Earth globe (Arm 2) and multi-faceted diamond moon (Arm 3) spin smoothly as they orbit.',
        },
        rotor: {
          name: 'Arm 4: Differential Counter-Rotating Time Sub-Dial',
          shortName: 'Diff. Sub-Dial',
          materialSpec: 'Planetary differential gear train keeping 12 o’clock upright throughout orbit',
          shortTip: 'Engage the differential gears on Arm 4 so the mini time sub-dial stays upright at every angle.',
          summary: 'Counter-rotates identically opposite carrier speed (`-orbitalCarrierAngle`) so 12 stays straight up.',
        },
        dial: {
          name: 'Blued Celestial Perimeter Chapter Track',
          shortName: 'Sky Chapter',
          dependsOn: ['winding_stem', 'rotor'],
          summary: 'Stepped starry perimeter chapter track framing the 36 mm open celestial floor.',
        },
        hands_hm: {
          name: 'Differential Satellite Hour & Minute Hands',
          shortName: 'Satellite Hands',
          summary: 'Delicate blued/gilt hands mounted cleanly onto Arm 4’s self-leveling time sub-dial.',
        },
        case_caseback: {
          name: '47 mm High-Domed Sapphire Observatory Case',
          shortName: 'Sapphire Dome',
          dependsOn: ['hands_hm'],
          summary: 'High-arched panoramic sapphire observatory dome enclosing the 4-arm vertical carousel.',
        },
      },
      ['hand_sec'],
    )
  }

  CALIBER_STEP_CACHE.set(caliberId, steps)
  return steps
}
