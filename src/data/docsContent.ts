/**
 * Structured Beginner Interactive Docs for CalibreBench (`Guide` Tab).
 *
 * Strictly uses white-labeled CalibreBench / CB-Series horology terminology and UK `Calibre` spelling.
 * Covers:
 * - Track 1: Watchmaking Fundamentals (7 lessons)
 * - Track 2: Custom Watch Design & Fit Handbook (6 lessons)
 * - Honest Model Scope & Physics panel
 * - Quick-reference Cheat Sheets
 */

import type { LearnableCaliberId, FocusSubsystemId } from './calibers'
import type { DesignStepId } from '../engine/compatibility'
import type { AssemblyBuildMode } from './assemblySteps'
import type { TestSubTab } from '../engine/timegrapher'

export type DocTrack = 'watchmaking' | 'design'

export type DiagramType =
  | 'four_systems'
  | 'power_winding'
  | 'gear_ratio_explorer'
  | 'beat_rate_compare'
  | 'three_architectures'
  | 'jewels_oiling'
  | 'timegrapher_trace'
  | 'watch_anatomy'
  | 'fit_math'
  | 'vertical_stack'
  | 'dial_safe_zones'
  | 'wrist_proportions'
  | 'beginner_mistakes'

export interface DeepLinkTarget {
  label: string
  tab: 'learn' | 'build' | 'design' | 'test'
  caliberId?: LearnableCaliberId
  focusSubsystem?: FocusSubsystemId
  buildMode?: AssemblyBuildMode
  subTab?: TestSubTab
  designStep?: DesignStepId
  presetId?: string
  triggerCollisionDemo?: boolean
}

export interface DocQuiz {
  question: string
  options: string[]
  correctIndex: number
  explanation: string
}

export interface DocLesson {
  id: string
  track: DocTrack
  order: number
  title: string
  subtitle: string
  estMinutes: number
  analogy: string
  keyPoints: string[]
  diagramType: DiagramType
  deepLink?: DeepLinkTarget
  secondaryLinks?: DeepLinkTarget[]
  quiz?: DocQuiz
}

export const DOC_LESSONS: DocLesson[] = [
  // =========================================================================
  // TRACK 1: WATCHMAKING FUNDAMENTALS (7 LESSONS)
  // =========================================================================
  {
    id: 'wm_four_systems',
    track: 'watchmaking',
    order: 1,
    title: 'The Big Picture: Four Systems of Every Watch',
    subtitle: 'How stored energy becomes steady sweeping hands without winding down at once.',
    estMinutes: 2,
    analogy: 'Imagine a wind-up water reservoir connected to a tiny dripper valve: instead of dumping all its energy in one splash, every drop is released on a strict beat.',
    keyPoints: [
      '1. Energy Source: Either a coiled spring inside the Mainspring Barrel or a 1.55 V Silver-Oxide battery cell.',
      '2. Gear Train: Multiplies slow power rotation up thousands of times while branching off to drive time hands.',
      '3. Escapement & Regulator: The heartbeat valve (Balance Wheel + Pallet Fork, Quartz Crystal, or EM Brake) locking and releasing power on a metronome.',
      '4. Display System: Dial-side Motion Work stepping the minute pipe down 12:1 so the hour, minute, and seconds hands stay synchronized.',
    ],
    diagramType: 'four_systems',
    deepLink: {
      label: 'Explore Live 3D Overview →',
      tab: 'learn',
      caliberId: 'cb_216',
      focusSubsystem: 'overview',
    },
    quiz: {
      question: 'Which system stops a tightly wound mainspring from spinning empty in two seconds?',
      options: [
        'The Gear Train',
        'The Escapement & Regulator',
        'The Dial Motion Work',
      ],
      correctIndex: 1,
      explanation: 'The Escapement & Regulator acts as the metered gatekeeper, holding back barrel torque except during brief timed impulses.',
    },
  },
  {
    id: 'wm_power_winding',
    track: 'watchmaking',
    order: 2,
    title: 'Power & Winding: Mainspring, Crown & Rotor',
    subtitle: 'Manual crown turns, automatic wrist charging, and why barrels run 40 to 160+ hours.',
    estMinutes: 3,
    analogy: 'Winding a mechanical barrel coils a steel ribbon tighter inside a drum; wearing an automatic watch swings a tiny weighted half-moon that keeps topping up the coil.',
    keyPoints: [
      'Pull-and-Turn Keyless Works: Crown Pos 0 winds the mainspring ratchet wheel (or runs quartz); Pos 1 switches quick-set date; Pos 2 hacks the oscillator to set hands.',
      'Manual Winding: Turning the crown coils ~30–40 turns (typical) until full; a click spring keeps it from snapping backward.',
      'Automatic Winding: A swinging rotor drives either a Bi-Directional Twin-Pawl Lever (CB-216) or dual Crimson Reversing Wheels (CB-288).',
      'Long Reserves & Cells: Single barrels hold ~41–72 h, twin-barrel/atelier long springs stretch ~60–160 h, and quartz silver-oxide cells run ~3–5 years.',
    ],
    diagramType: 'power_winding',
    deepLink: {
      label: 'Inspect Barrel & Winding in 3D →',
      tab: 'learn',
      caliberId: 'cb_216',
      focusSubsystem: 'power',
    },
    quiz: {
      question: 'What happens when an automatic winding rotor swings backwards and forwards on your wrist?',
      options: [
        'It reverses the hands backwards',
        'A twin-pawl lever or reversing wheels convert both directions into forward barrel wind',
        'Only clockwise swings wind the barrel; the rotor locks counter-clockwise',
      ],
      correctIndex: 1,
      explanation: 'Bi-directional mechanisms like Twin-Pawl Levers or dual Reversing Wheels rectify either swing direction to tighten the mainspring.',
    },
  },
  {
    id: 'wm_gear_train',
    track: 'watchmaking',
    order: 3,
    title: 'The Gear Train & Motion Work',
    subtitle: 'How ~1:4,000 speed multiplication runs seconds, minutes, and hours off one barrel.',
    estMinutes: 3,
    analogy: 'Like a multi-gear bicycle where a giant front chainring drives tiny rear cogs—each wheel-to-pinion mesh multiplies speed upward while dividing torque.',
    keyPoints: [
      'Barrel → Center Wheel (6:1 rep.): The Center Wheel completes exactly 1 revolution per hour to carry the minute hand.',
      'Center → Third → Fourth Wheel (60:1 total): Steps 1 rev/hour up to 1 rev/minute (1 RPM) at the Fourth Wheel for the sweep seconds hand.',
      'Fourth Wheel → Escape Pinion (~12:1 at 3 Hz): Accelerates final energy up to ~12 RPM (~1:4,320 overall vs. the ~41 h barrel).',
      'Dial-Side Motion Work (12:1): Behind the dial, a 12-leaf Cannon Pinion drives the Minute Wheel (3:1) and Hour Wheel (4:1) cleanly in sync.',
    ],
    diagramType: 'gear_ratio_explorer',
    deepLink: {
      label: 'Focus 3D Going Train Gears →',
      tab: 'learn',
      caliberId: 'cb_216',
      focusSubsystem: 'gears',
    },
    quiz: {
      question: 'If a 72-tooth wheel drives a 12-leaf pinion, how fast does the pinion turn per wheel revolution?',
      options: ['6 times faster', '6 times slower', '12 times faster'],
      correctIndex: 0,
      explanation: '72 ÷ 12 = 6. Large driver wheels spinning small pinions step rotational speed UP while stepping torque down.',
    },
  },
  {
    id: 'wm_escapement_beats',
    track: 'watchmaking',
    order: 4,
    title: 'The Heartbeat: Escapement, Balance & Beat Rate',
    subtitle: 'Lock, unlock, impulse, and the simple math turning Hz into VPH.',
    estMinutes: 3,
    analogy: 'Think of pushing someone on a swing: you only nudge them briefly at the bottom of the arc while the rest of the swing glides smoothly on momentum.',
    keyPoints: [
      'Three-Step Cycle: Lock (ruby pallet holds escape tooth) → Unlock (returning balance strikes fork horn) → Impulse (escape tooth kicks pallet stone forward).',
      'Hairspring Resonance: The hairspring breathes radially inward and outward cleanly, making the balance wheel oscillate consistently.',
      'Simple Beat Math: 1 Hz = 1 full cycle (2 beats: Tick + Tock). So 3 Hz = 6 beats/sec = 21,600 vph; 4 Hz = 8 beats/sec = 28,800 vph.',
      'Why Beat Rate Matters: Higher frequencies (28,800 vph) give smoother 8-tick/sec sweeps; lower rates (21,600 vph) conserve power.',
    ],
    diagramType: 'beat_rate_compare',
    deepLink: {
      label: 'Watch Escapement Cycle in Slow-Mo →',
      tab: 'learn',
      caliberId: 'cb_216',
      focusSubsystem: 'escapement',
    },
    quiz: {
      question: 'How many individual Tick/Tock impulses per second occur in a 28,800 vph (4 Hz) watch?',
      options: ['4 ticks per second', '6 ticks per second', '8 ticks per second'],
      correctIndex: 2,
      explanation: '28,800 ÷ 3,600 seconds/hour = 8 beats per second (4 full back-and-forth Hz cycles).',
    },
  },
  {
    id: 'wm_three_architectures',
    track: 'watchmaking',
    order: 5,
    title: 'Mechanical vs. Quartz vs. Hybrid (3 Worlds Compared)',
    subtitle: 'Compare traditional balance springs, 32,768 Hz quartz steppers, and 0 dB EM-Glide.',
    estMinutes: 3,
    analogy: 'All three tell time cleanly, like a mechanical clockwork music box, a battery quartz metronome, and a frictionless magnetic-braked flywheel.',
    keyPoints: [
      'Mechanical (CB-216 / CB-252 / CB-288 / CB-33U): Pure spring power + escapement ticks; 21.6k–28.8k vph sweeps with ~41–160 h reserves.',
      'Stepper Quartz (CB-Q10): 1.55 V battery drives a 32,768 Hz crystal divided down 15 times (2¹⁵) to pulse a notched stepper motor cleanly once per second.',
      'Hybrid Chrono (CB-HC5): Dual electronic motors (1 Hz time + crisp 5 bps chrono sweep) driving mechanical heart-shaped cams for <0.02 s zero snap-reset.',
      'Silent EM-Glide (CB-EG72): Pure mechanical 72 h barrel spinning a one-way 8 rps Glide Wheel gently braked by ~25 nW electromagnetic waves locked to a quartz crystal—0 dB, zero ticks.',
    ],
    diagramType: 'three_architectures',
    secondaryLinks: [
      {
        label: 'Load CB-Q10 Quartz →',
        tab: 'learn',
        caliberId: 'cb_q10',
        focusSubsystem: 'overview',
      },
      {
        label: 'Load CB-HC5 Hybrid Chrono →',
        tab: 'learn',
        caliberId: 'cb_hc5',
        focusSubsystem: 'chrono_deck',
      },
      {
        label: 'Load CB-EG72 EM-Glide →',
        tab: 'learn',
        caliberId: 'cb_eg72',
        focusSubsystem: 'em_glide',
      },
    ],
  },
  {
    id: 'wm_jewels_oiling_finish',
    track: 'watchmaking',
    order: 6,
    title: 'Jewels, Lubrication, Finishing & Complications',
    subtitle: 'Why synthetic rubies stop pivot wear and why light oil vs. heavy grease matters.',
    estMinutes: 3,
    analogy: 'Putting heavy axle grease onto a watch balance wheel is like wading through honey—fast delicate pivots demand feather-light oil while heavy barrels need viscous grease.',
    keyPoints: [
      'Synthetic Rubies (Corundum Al₂O₃): Hard, smooth pivot bearings preventing steel shafts from grinding away brass bridges.',
      'Two Oil Viscosities: Oiler A (Light) stays inside fast escapement, pallet stones, and cap jewels; Oiler B (Heavy) clings under high-torque barrel & keyless parts.',
      'Functional Finishing: Perlage swirls catch stray microscopic specks; chamfered edges prevent metal burrs; blued screws resist rust.',
      'Classic Complications: Chronographs add stop-and-snap sub-counters; Flying Tourbillons spin the escapement 360° every minute.',
    ],
    diagramType: 'jewels_oiling',
    deepLink: {
      label: 'Try Expert Oiling in Assembly Bench →',
      tab: 'build',
      caliberId: 'cb_216',
      buildMode: 'expert',
    },
    quiz: {
      question: 'Which lubricant belongs on high-speed balance cap jewels and exit pallet stones?',
      options: [
        'Oiler B (Heavy viscous barrel grease)',
        'Oiler A (Light thin precision oil)',
        'Dry running with zero oil',
      ],
      correctIndex: 1,
      explanation: 'Fast, low-torque escapement pivots require light Oiler A oil—heavy grease increases drag and kills balance amplitude.',
    },
  },
  {
    id: 'wm_reading_timegrapher',
    track: 'watchmaking',
    order: 7,
    title: 'How to Read a Timegrapher',
    subtitle: 'Decode Rate (s/d), Amplitude (°), Beat Error (ms), and Lift Angle cleanly.',
    estMinutes: 3,
    analogy: 'A timegrapher is a watch’s stethoscope—plotting every Tick and Tock dot on a scrolling ECG paper strip.',
    keyPoints: [
      'Rate (s/d): Flat horizontal trace = ~0 s/d. Sloping up = running fast (+s/d); sloping down = running slow (-s/d).',
      'Amplitude (°): Balance swing height (~240°–300° flat horizontal). Vertical crown positions naturally lose ~25°–40° due to pivot gravity friction.',
      'Beat Error (ms): Single crisp line = ≤ 0.2 ms balanced symmetry. Two split parallel lines = uneven Tick/Tock timing needing stud carrier alignment.',
      'Golden Lift Angle Rule: Lift Angle (~50°–52°) ONLY scales how the Timegrapher calculates Amplitude (°)—changing it NEVER alters real Rate or Beat Error!',
    ],
    diagramType: 'timegrapher_trace',
    deepLink: {
      label: 'Regulate Live in Timegrapher →',
      tab: 'test',
      subTab: 'timegrapher',
    },
  },

  // =========================================================================
  // TRACK 2: CUSTOM WATCH DESIGN & FIT HANDBOOK (6 LESSONS)
  // =========================================================================
  {
    id: 'ds_anatomy',
    track: 'design',
    order: 1,
    title: 'Anatomy of a Custom Watch',
    subtitle: 'Click every external watch part to learn its name, job, and clearance boundary.',
    estMinutes: 2,
    analogy: 'Think of a custom watch like a precision layered sandwich sealed inside an armored ring—every ring, dial, and hand post stacks into fractions of a millimeter.',
    keyPoints: [
      'Click any part button below on the interactive cutaway to inspect Case, Bezel, Crystal, Rehaut/Chapter Ring, Dial, Hands, Crown/Stem, Spring Bars, Lugs, and Strap.',
      'Most custom mod parts center on shared CB-Series casing footprints (e.g., Ø 28.5 mm round dials & 20 mm lugs) for modular swapping.',
      'Rectangular Brancard dress watches swap circular bezels for stepped vertical side-rails and slim quartz cores.',
    ],
    diagramType: 'watch_anatomy',
    deepLink: {
      label: 'Open Custom Design Studio →',
      tab: 'design',
      designStep: 'case',
    },
  },
  {
    id: 'ds_fit_math',
    track: 'design',
    order: 2,
    title: 'The 5 Fit Rules That Decide What Actually Fits',
    subtitle: 'Why diameter, thickness, dial window, hand bores, and lug width must all agree.',
    estMinutes: 3,
    analogy: 'Designing a watch without checking all 5 numbers is like buying tires without checking rim size—even one mismatched millimeter locks the build.',
    keyPoints: [
      '1. Case Cavity vs. Calibre Size: Calibre outer diameter (+ ~0.6 mm spacer allowance) must fit cleanly inside the case cavity—round automatic calibres will not drop inside narrow Brancard cavities.',
      '2. Dial Shape & Diameter: Match Round dials (Ø 28.5 / 36.0 mm) to round windows, and Rectangular dials (e.g., 19.6 × 24.4 mm) to Brancard apertures.',
      '3. Exact Hand Pinion Bores: CB-Series mechanical/hybrid posts (~1.50 / 0.89 / 0.21 mm rep.) will split or slip on slim quartz posts (~1.20 / 0.70 mm rep.).',
      '4. Vertical Stack Height: Movement Height + Dial (~0.4 mm) + Hands (~0.9–1.5 mm) ≤ Inner Case Height.',
      '5. Lug Width = Strap Width: Match 19 mm, 20 mm, or 22 mm exactly so spring bars seat securely with zero gaps.',
    ],
    diagramType: 'fit_math',
    deepLink: {
      label: 'See a Live Collision →',
      tab: 'design',
      designStep: 'hands',
      triggerCollisionDemo: true,
    },
    quiz: {
      question: 'What happens if you press ~1.20 / 0.70 mm slim quartz hands onto ~1.50 / 0.89 mm CB-216 automatic posts?',
      options: [
        'They fit automatically tighter',
        'The smaller hand collet cracks or binds, causing a Hand Pinion Bore Mismatch',
        'Only the bezel needs swapping',
      ],
      correctIndex: 1,
      explanation: 'Even a 0.3 mm pinion bore mismatch prevents safe hand seating and immediately flags an error in Design Mode.',
    },
  },
  {
    id: 'ds_vertical_stack',
    track: 'design',
    order: 3,
    title: 'Understanding Case Thickness & Clearance',
    subtitle: 'Inspect your live vertical stack height from caseback crystal up to sapphire glass.',
    estMinutes: 2,
    analogy: 'Like parking a tall van inside an underground garage—the total roof height including racks must clear the lowest ceiling beam.',
    keyPoints: [
      'Stack Equation: Total Stack = Movement Height + Dial (~0.4 mm) + Hand Post Stack (~0.9 mm 2-hand quartz; ~1.5 mm 3-hand automatic).',
      'Why Slim Dress Cases Reject Automatics: An 8.2 mm ultra-thin case holds only ~4.8 mm inside—fitting a 3.30 mm CB-33U cleanly while crushing a 5.32 mm CB-216 seconds pinion.',
      'The live Stack Cross-Section diagram below updates in real time whenever you change parts in Design Mode!',
    ],
    diagramType: 'vertical_stack',
    deepLink: {
      label: 'Adjust Case & Calibre in Design →',
      tab: 'design',
      designStep: 'movement',
    },
  },
  {
    id: 'ds_dial_legibility',
    track: 'design',
    order: 4,
    title: 'Dial Design, Contrast & Logo Safe Zones',
    subtitle: 'Readable hands, clean typography arcs, and keeping custom PNG marks clear of indices.',
    estMinutes: 2,
    analogy: 'Think of a dial like a tiny poster behind spinning needles—high light/dark contrast makes checking the time effortless in half a glance.',
    keyPoints: [
      'Value Contrast First: Pair light/silver dials (Porcelain, Champagne, Frosted Drift) with heat-blued or dark hands; pair dark lacquer/wave dials with bright rhodium/gilt hands.',
      'Safe Logo Margins: Keep uploaded transparent PNG marks between ~18% and ~72% radius so they clear both the outer minute track and center hand boss.',
      '3 o’clock Date Clearance: Leave breathing room around the date window box, or toggle Date OFF for symmetrical Open-Heart and minimal dials.',
      'When to Drop the Seconds Hand: Rectangular 2-hand Brancard dress watches often omit seconds sweeps for serene minimalism.',
    ],
    diagramType: 'dial_safe_zones',
    deepLink: {
      label: 'Upload Custom Logo & Text →',
      tab: 'design',
      designStep: 'logo',
    },
  },
  {
    id: 'ds_wrist_fit',
    track: 'design',
    order: 5,
    title: 'Wrist Proportions & Choosing Case Size',
    subtitle: 'Lug-to-lug span vs. circumference, strap proportions, and flexible comfort guidelines.',
    estMinutes: 2,
    analogy: 'Diameter grabs headlines, but Lug-to-Lug decides comfort—like shoe length versus width on your foot.',
    keyPoints: [
      'Lug-to-Lug Matters Most: If lug-to-lug stays near ~75%–92% of flat wrist top width (~circumference × 0.345), the watch drapes naturally with zero lug overhang.',
      'Flexible Wrist Starting Ranges (never rigid rules!): Slender (< 165 mm) often favors 34–38 mm cases or 25.5 mm Brancard; Medium (165–190 mm) fits 38–41 mm smoothly; Broad (> 190 mm) wears 40–47 mm effortlessly.',
      'Strap Proportion Rule: Strap lug width is typically half the case diameter (~20 mm on 38–41 mm round cases; 19 mm on compact rectangular).',
      'Cuff Comfort: Under 11 mm thickness glides smoothly beneath tailored shirt cuffs; divers (~12.6–13.2 mm) embrace sporty presence.',
    ],
    diagramType: 'wrist_proportions',
    deepLink: {
      label: 'Measure 1:1 Wrist Fit Live →',
      tab: 'test',
      subTab: 'wrist_fit',
    },
  },
  {
    id: 'ds_beginner_mistakes',
    track: 'design',
    order: 6,
    title: '7 Common First-Build Mistakes (And Fixes)',
    subtitle: 'Checklist of classic beginner pitfalls in watchmaking and custom modding.',
    estMinutes: 3,
    analogy: 'Even experienced watchmakers rely on slow checklists—hurrying a 0.2 mm part takes ten times longer to fix than double-checking once.',
    keyPoints: [
      '1. Wrong Dial Diameter or Feet Mismatch — Verify dial profile matches case window before pressing hands.',
      '2. Pressing Tilted Hands — Look level across the dial so the hour hand never drags on the minute hand or indices.',
      '3. Trapped Dust or Fingerprints Under Crystal — Blow dial clean with an air bulb immediately before closing the case.',
      '4. Forgetting Spacer or Chapter Ring — Missing alignment collars let dials shift off-center at 3 o’clock.',
      '5. Trimming the Crown Stem Too Short — Sneak up on stem length in tiny half-thread trims; a short stem cannot engage Position 0.',
      '6. Skipping Strap Size Check Before Casing — Confirm lug width & spring-bar diameter match cleanly.',
      '7. Rushing the Balance & Hairspring Step — Always seat the Pallet Fork and secure bridges before lowering the delicate balance hairspring.',
    ],
    diagramType: 'beginner_mistakes',
    deepLink: {
      label: 'Practice Safe Steps in Guided Bench →',
      tab: 'build',
      caliberId: 'cb_216',
      buildMode: 'guided',
    },
  },
]

export const MODEL_SCOPE_DATA = {
  faithfulPrinciples: [
    {
      title: 'Deterministic Gear-Train Ratio Math',
      detail: 'Every wheel and hand rotation derives mathematically from a single master `phase` clock and exact tooth-count ratios—never desyncing during pause, slow-motion, or scrubbing.',
    },
    {
      title: 'Frequency & Beat Kinematics (`vph ↔ Hz ↔ bps`)',
      detail: 'Supports 18,000, 21,600 (3 Hz / 6 bps), 25,200 (3.5 Hz / 7 bps), and 28,800 vph (4 Hz / 8 bps) sweeps, 1 Hz crystal stepping, 5 bps chrono sweep, and 8 rps silent EM-Glide.',
    },
    {
      title: 'Timegrapher Lift-Angle & Beat-Error Separation',
      detail: 'Adjusting Lift Angle scales only Amplitude (°), never Rate or Beat Error; Beat Error directly drives audible left/right Tick-Tock asymmetry.',
    },
    {
      title: 'Millimeter Fit-Validation Math',
      detail: 'Strict checks compare case cavity ID/width, inner vertical stack height, dial profile, hand pinion bores, and lug widths against physical limits.',
    },
    {
      title: 'Wrist Span & L2L Fit Proportions',
      detail: 'Models flat wrist top span (~0.345 × circumference) against calibrated ISO ID-1 screen PPI and case lug-to-lug length.',
    },
  ],
  representativeSimplifications: [
    {
      title: 'Original White-Label `CB-Series` Nomenclature',
      detail: 'All calibres, cases, dials, oils, and dimension presets are clean-room CalibreBench showcase models marked representative (`~`).',
    },
    {
      title: 'Approximated Tooth Counts & Positional Gravity Deltas',
      detail: 'Gear teeth and 6-position gravity rate/amplitude spreads are calibrated educational models rather than individual serialized lab logs.',
    },
    {
      title: 'Synthesized Audio & Simulated Oscilloscope',
      detail: 'Web Audio procedurally synthesizes Tick/Tock transients and oscilloscope traces mathematically without microphone hardware.',
    },
    {
      title: 'Calibrated Display Preview (No Physical Vision/Dexterity)',
      detail: '1:1 Wrist Fit relies on user card calibration (optional live camera overlay stays purely visual overlay without AR tracking) and simulated tool steps.',
    },
  ],
}

export const CHEAT_SHEETS_DATA = {
  energyFlowMap: [
    {
      step: '01 · Store',
      mech: 'Mainspring Barrel (~41–160 h)',
      quartz: '1.55 V Ag₂O Cell (~3–5 yr)',
      emGlide: '72 h Barrel Torque',
    },
    {
      step: '02 · Transmit',
      mech: 'Center -> Third -> Fourth (1 RPM)',
      quartz: 'CMOS Divider IC (÷ 2¹⁵)',
      emGlide: 'Center -> Third -> Fourth -> 8 rps Glide',
    },
    {
      step: '03 · Regulate',
      mech: 'Escape Wheel + Fork + Balance',
      quartz: 'Notched Stepper + 32,768 Hz Crystal',
      emGlide: 'EM Stator Coil (~25 nW) + 32,768 Hz IC',
    },
    {
      step: '04 · Display',
      mech: '6–8 ticks/sec Sweep Hands',
      quartz: '1 Hz Step (or 5 bps Chrono)',
      emGlide: '0 dB Continuous Glide Hands',
    },
  ],
  fiveRuleFitMath: [
    { rule: '1. Cavity Fit', formula: 'Calibre Ø + ~0.6 mm ≤ Case Cavity Ø (Round) or W × L (Rect)' },
    { rule: '2. Vertical Stack', formula: 'Calibre H + ~0.4 mm Dial + ~0.9–1.5 mm Hands ≤ Case Inner H' },
    { rule: '3. Dial Aperture', formula: 'Dial Shape === Case Shape & Profile Fits Window' },
    { rule: '4. Hand Bores', formula: 'Auto ~1.50/0.89/0.21 mm vs Slim Quartz ~1.20/0.70 mm' },
    { rule: '5. Lug & Strap', formula: 'Strap Width (19 / 20 / 22 mm) === Case Lug Width' },
  ],
  symptomsQuickDiagnosis: [
    {
      symptom: 'Watch runs fine dial-up, loses ~45°+ amplitude vertical',
      cause: 'Dry or contaminated balance/train pivots (or loose bridge screw).',
      fix: 'Clean & apply light Oiler A oil on Balance & Train jewels in Build.',
    },
    {
      symptom: 'Double parallel lines on Timegrapher trace (limping sound)',
      cause: 'High Beat Error (> 0.6 ms) between alternating swings.',
      fix: 'Slide the Beat Error Stud Carrier toward 0.0 ms in Test → Timegrapher.',
    },
    {
      symptom: 'Seconds hand binds or rubs against crystal underside',
      cause: 'Vertical stack height exceeds case inner cavity (or tilted seconds cap).',
      fix: 'Check Design → Stack Diagram & pair a deeper case or 3.30 mm ultra-thin core.',
    },
    {
      symptom: 'Hour/minute hands spin freely or fail to turn with crown',
      cause: 'Hand bore larger than post (~1.50 vs ~1.20 mm) or unengaged keyless lever.',
      fix: 'Match Hand Pinion Bore family in Design → Hands.',
    },
    {
      symptom: 'Watch stops cleanly after ~38 hours on desk days',
      cause: 'Minimal wrist swing fails to replenish normal automatic drain (~2.4%/h).',
      fix: 'Verify routine in Test → Wear & Reserve or select longer ~70–160 h calibre.',
    },
  ],
}

export function findDocLesson(id: string): DocLesson {
  return DOC_LESSONS.find((l) => l.id === id) ?? DOC_LESSONS[0]
}
