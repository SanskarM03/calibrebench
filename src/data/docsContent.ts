/**
 * Structured Beginner Interactive Docs for CalibreBench (`Guide` Tab).
 *
 * Strictly uses white-labeled CalibreBench / `CB-Series` horology terminology and UK `Calibre` spelling.
 * Covers:
 * - Track 1: Watchmaking Fundamentals (8 rich lessons)
 * - Track 2: Custom Watch Design & Fit Handbook (7 rich lessons + live CaseCrossSectionSVG)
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
  | 'six_position_spread'
  | 'watch_anatomy'
  | 'fit_math'
  | 'vertical_stack'
  | 'dial_safe_zones'
  | 'wrist_proportions'
  | 'beginner_mistakes'
  | 'water_resistance_seals'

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
  overview: string
  howItWorks: string[]
  keyPoints: string[]
  typicalNumbers: Array<{ label: string; value: string }>
  watchmakerTip: string
  commonMisconception: {
    myth: string
    reality: string
  }
  diagramType: DiagramType
  deepLink?: DeepLinkTarget
  secondaryLinks?: DeepLinkTarget[]
  quizzes: DocQuiz[]
}

export const DOC_LESSONS: DocLesson[] = [
  // =========================================================================
  // TRACK 1: WATCHMAKING FUNDAMENTALS (8 LESSONS)
  // =========================================================================
  {
    id: 'wm_four_systems',
    track: 'watchmaking',
    order: 1,
    title: 'The Big Picture: Four Systems of Every Watch',
    subtitle: 'How stored energy becomes steady sweeping hands without winding down at once.',
    estMinutes: 3,
    analogy: 'Imagine a wind-up water reservoir connected to a tiny dripper valve: instead of dumping all its energy in one splash, every drop is released on a strict beat.',
    overview:
      'Whether a timepiece costs very little or takes months of atelier handwork, every watch solves the same physics challenge: store safe compact energy, multiply speed cleanly, slice time into steady beats, and display hours, minutes, and seconds reliably for years.',
    howItWorks: [
      'Energy enters through a wound coiled spring inside the Mainspring Barrel (or a tiny ~1.55 V silver-oxide battery cell).',
      'Because a spring drum turns slowly (~0.17 rev/hr), a Going Train steps that rotation up ~4,000+ times.',
      'At the top of the train, the Escapement and Balance Wheel (or a 32,768 Hz quartz crystal) release one tiny beat per fraction of a second.',
      'Along the middle of the train, shafts poke upward behind the dial to drive the Motion Work and sweeping hands.',
    ],
    keyPoints: [
      'Energy Source: Coiled mainspring drum (~41–160 h) or 1.55 V silver-oxide coin battery (~3–5 yr).',
      'Going Train: Alternating brass wheels driving small steel pinions upward in speed.',
      'Regulator Gatekeeper: Balance wheel + pallet fork, notched 1 Hz quartz stepper, or 0 dB electromagnetic brake.',
      'Dial Motion Work: 12:1 gear cluster keeping the hour hand marching one slot per hour.',
    ],
    typicalNumbers: [
      { label: 'Barrel Turns (Full)', value: '~6.8 turns (~41 h std)' },
      { label: 'Train Step-Up', value: '~1 : 4,320 overall' },
      { label: 'Standard Cadence', value: '21,600–28,800 vph' },
      { label: 'Motion Work Ratio', value: '12 : 1 (Min → Hour)' },
    ],
    watchmakerTip:
      'When inspecting an unfamiliar movement, trace torque starting from the largest toothed drum (barrel) straight toward the fastest oscillating part (balance wheel or coil).',
    commonMisconception: {
      myth: 'A watch battery or mainspring pushes the hands directly at ticking speed.',
      reality: 'Mainsprings push with steady continuous force—the escapement or CMOS quartz chip is what slices continuous energy into metered ticks.',
    },
    diagramType: 'four_systems',
    deepLink: {
      label: 'Explore Live 3D Overview →',
      tab: 'learn',
      caliberId: 'cb_216',
      focusSubsystem: 'overview',
    },
    quizzes: [
      {
        question: 'Which system stops a tightly wound mainspring from spinning empty in two seconds?',
        options: [
          'The Gear Train',
          'The Escapement & Regulator',
          'The Dial Motion Work',
        ],
        correctIndex: 1,
        explanation: 'The Escapement & Regulator acts as the metered gatekeeper, holding back barrel torque except during brief timed impulses.',
      },
      {
        question: 'Which pair forms the display gearbox behind the dial turning the minute rotation into hour movement?',
        options: [
          'Ratchet Wheel & Click Spring',
          'Cannon Pinion, Minute Wheel & Hour Wheel (12:1)',
          'Balance Staff & Cap Jewel',
        ],
        correctIndex: 1,
        explanation: 'The dial-side Motion Work reduces the 1 rev/hr Centre Wheel / Cannon Pinion cleanly 12:1 to rotate the Hour Wheel once every 12 hours.',
      },
    ],
  },
  {
    id: 'wm_power_winding',
    track: 'watchmaking',
    order: 2,
    title: 'Power & Winding: Mainspring, Crown & Rotor',
    subtitle: 'Manual crown turns, automatic wrist charging, and why barrels run 40 to 160+ hours.',
    estMinutes: 4,
    analogy: 'Winding a mechanical barrel coils a steel ribbon tighter inside a drum; wearing an automatic watch swings a tiny weighted half-moon that keeps topping up the coil.',
    overview:
      'Every mechanical watch runs on spring tension coiled tightly inside a sealed cylinder called a mainspring barrel. You tighten the spring core either by turning the 3 o’clock crown yourself or letting an automatic rotor harvest every flick of your wrist.',
    howItWorks: [
      'Manual Winding (Crown Pos 0): Turning the crown rotates the sliding pinion, crown wheel, and ratchet wheel on top of the barrel arbor.',
      'Click Pawl Safety: A spring-loaded click drops behind each ratchet tooth so the tight barrel arbor never whips backwards between finger turns.',
      'Automatic Rectification: On automatic calibres, rotating weights spin either a Twin-Pawl Lever (CB-216) or dual Crimson Reversing Wheels (CB-288) so left and right swings both tighten the drum.',
      'Slipping Bridle Protection: Unlike manual-only watches that hit a firm stop when full, automatics let the outer spring coil slip gently inside greased barrel walls so continuous wrist motion never snaps the spring.',
    ],
    keyPoints: [
      'Keyless Clutch Positions: Pos 0 winds/runs; Pos 1 steps quick-set calendar date; Pos 2 hacks the oscillator to sync seconds.',
      'Single vs. Twin Barrels: Single drums hold ~41–72 h; dual barrels wired in series (CB-252) or long atelier barrels (CB-160R) smooth torque up to ~160 h.',
      'Quartz Cells: Non-mechanical calibres replace barrels with a ~1.55 V silver-oxide coin cell lasting ~3–5 years.',
      'Hacking Lever: Pulling out to Pos 2 gently touches the balance rim (or mutes CMOS stepper pulses) to align time to the exact second.',
    ],
    typicalNumbers: [
      { label: 'Manual Full Wind', value: '~30–40 crown turns' },
      { label: 'CB-216 Standard Reserve', value: '~41 hours' },
      { label: 'CB-288 / CB-EG72 Reserve', value: '~70–72 hours' },
      { label: 'CB-160R Long Reserve', value: '~160 hours (5+ days)' },
    ],
    watchmakerTip:
      'Always unwind a barrel safely before loosening the train wheel bridge in real service—releasing locked energy slowly via the click avoids bent wheel pivots.',
    commonMisconception: {
      myth: 'Shaking an automatic watch for five seconds winds it for the whole weekend.',
      reality: 'Full reserve requires several hundred gentle rotor swings or ~35 smooth manual crown turns; quick shakes only give enough reserve for initial startup.',
    },
    diagramType: 'power_winding',
    deepLink: {
      label: 'Inspect Barrel & Winding in 3D →',
      tab: 'learn',
      caliberId: 'cb_216',
      focusSubsystem: 'power',
    },
    quizzes: [
      {
        question: 'What happens when an automatic winding rotor swings backwards and forwards on your wrist?',
        options: [
          'It reverses the hands backwards',
          'A twin-pawl lever or reversing wheels convert both directions into forward barrel wind',
          'Only clockwise swings wind the barrel; the rotor locks counter-clockwise',
        ],
        correctIndex: 1,
        explanation: 'Bi-directional mechanisms like Twin-Pawl Levers or dual Reversing Wheels rectify either swing direction to tighten the mainspring.',
      },
      {
        question: 'Which crown position pauses the sweeping seconds hand so you can synchronize a watch cleanly to a clock signal?',
        options: [
          'Position 0 (Flush)',
          'Position 1 (First click)',
          'Position 2 (Outer Hack & Set)',
        ],
        correctIndex: 2,
        explanation: 'Pulling the crown out to Position 2 engages the hacking brake lever and meshes the hand-setting gear.',
      },
    ],
  },
  {
    id: 'wm_gear_train',
    track: 'watchmaking',
    order: 3,
    title: 'The Gear Train & Motion Work',
    subtitle: 'How ~1:4,000 speed multiplication runs seconds, minutes, and hours off one barrel.',
    estMinutes: 4,
    analogy: 'Like a multi-gear bicycle where a giant front chainring drives tiny rear cogs—each wheel-to-pinion mesh multiplies speed upward while dividing torque.',
    overview:
      'Watch gear trains work in reverse compared to heavy car transmissions: instead of gearing down to gain muscle, watches step rotation sharply UPWARD so a drum turning once every six hours drives an escape wheel humming dozens of turns per minute.',
    howItWorks: [
      'Barrel → Centre Pinion (6:1 rep.): The 72-tooth barrel drives a 12-leaf Centre Pinion, forcing the Centre Wheel to turn exactly 1 revolution per hour.',
      'Centre → Third → Fourth Wheel (60:1): A 64T Centre Wheel drives an 8L Third Pinion (8×), whose 60T Third Wheel drives an 8L Fourth Pinion (7.5×). Because 8 × 7.5 = 60, the Fourth Wheel rotates precisely once per minute (1 RPM) for the seconds hand!',
      'Fourth → Escape Pinion (~12:1 at 3 Hz): Finally, an 84T Fourth Wheel accelerates a 7L Escape Pinion straight up to 12 RPM.',
      'Cannon Pinion Friction Fit: Behind the dial, the hollow Cannon Pinion rides snugly over the Centre shaft so setting the hands in Pos 2 lets you turn hands freely without stripping train teeth.',
    ],
    keyPoints: [
      'Epicycloidal Tooth Profiles: Watch gear teeth use rounded ogive tips to roll smoothly with minimal sliding friction.',
      'Tapping Exact Time Units: Every stage ratio isn’t random—their product is chosen carefully so Centre = 1 rev/hr and Fourth = 1 rev/min.',
      'Motion Work Reduction (12:1): Dial-side 12L Cannon Pinion → 36T Minute Wheel (3:1) + 10L Minute Pinion → 40T Hour Wheel (4:1) = 12:1.',
      'Tradeoff: Multiplying speed ~4,320× means torque reaching the escape teeth is tiny (~1/4,320th of barrel force), which is why tiny dust specks can stall a dry watch.',
    ],
    typicalNumbers: [
      { label: 'Centre Wheel Speed', value: '1 rev / hour' },
      { label: 'Fourth (Seconds) Speed', value: '1 RPM (60 sec/rev)' },
      { label: 'Escape Speed (3 Hz)', value: '12 RPM (~12° / beat)' },
      { label: 'Torque Attenuation', value: '~4,300× lighter at escape' },
    ],
    watchmakerTip:
      'Because torque shrinks dramatically toward the escapement end of the train, a microscopic hair near the escape wheel causes far more amplitude loss than dust near the barrel.',
    commonMisconception: {
      myth: 'Higher jewel counts make a gear train spin faster.',
      reality: 'Only exact tooth ratios between wheels and pinions set gear speeds; extra jewels simply reduce pivot friction where shafts meet bridges.',
    },
    diagramType: 'gear_ratio_explorer',
    deepLink: {
      label: 'Focus 3D Going Train Gears →',
      tab: 'learn',
      caliberId: 'cb_216',
      focusSubsystem: 'gears',
    },
    quizzes: [
      {
        question: 'If a 72-tooth wheel drives a 12-leaf pinion, how fast does the pinion turn per wheel revolution?',
        options: ['6 times faster', '6 times slower', '12 times faster'],
        correctIndex: 0,
        explanation: '72 ÷ 12 = 6. Large driver wheels spinning small pinions step rotational speed UP while dividing torque down.',
      },
      {
        question: 'Why can the Fourth Wheel directly carry a sweep seconds hand in standard calibres?',
        options: [
          'Its gear ratio against the Centre Wheel is 60:1, giving exactly 1 revolution per minute',
          'It connects straight to the automatic rotor shaft',
          'It turns once every 12 hours just like the Hour Wheel',
        ],
        correctIndex: 0,
        explanation: 'Centre (1 rev/hr) multiplied through Third & Fourth wheels by 8 × 7.5 = 60 yields 60 rev/hr = 1 RPM on the Fourth Wheel.',
      },
    ],
  },
  {
    id: 'wm_escapement_beats',
    track: 'watchmaking',
    order: 4,
    title: 'The Heartbeat: Escapement, Balance & Beat Rate',
    subtitle: 'Lock, unlock, impulse, and the simple math turning Hz into VPH.',
    estMinutes: 4,
    analogy: 'Think of pushing someone on a swing: you only nudge them briefly at the bottom of the arc while the rest of the swing glides smoothly on momentum.',
    overview:
      'The escapement and balance wheel form a watch’s mechanical metronome. While the heavy balance swings under hairspring tension, the Y-shaped pallet fork intercepts each escape tooth cleanly, unlocking and imparting a microscopic kick right at dead centre.',
    howItWorks: [
      'Lock: An escape wheel tooth rests stationary against either the entry or exit ruby stone of the pallet fork, holding the entire gear train still.',
      'Unlock: Swinging back through centre, the balance’s ruby impulse roller pin enters the fork slot and knocks the fork sideways (~11°), sliding the stone clear of the escape tooth.',
      'Impulse: Freed under mainspring pressure, the escape tooth slides rapidly across the angled impulse plane of the ruby pallet, kicking the fork—and therefore the balance wheel—forward.',
      'Draw & Re-Lock: The next tooth slams gently against the opposite pallet stone (giving the audible "tick" or "tock"), resting until the balance swings back from the other direction.',
    ],
    keyPoints: [
      'Frequency Formula: 1 Hz = 1 full cycle = 2 beats (Tick + Tock). So `vph = Hz × 2 × 3,600` (e.g. 3 Hz = 6 bps = 21,600 vph).',
      'Lift Angle (~50°–52°): The brief centre window where the roller pin engages the pallet fork; outside those ~52°, the balance swings completely free.',
      'Smoothness vs. Power: 28,800 vph (4 Hz / 8 bps) looks notably smoother than 21,600 vph (3 Hz / 6 bps) while consuming slightly more mainspring energy.',
      'Banking Safety: Tiny vertical pins beside the fork neck stop the pallet lever from swinging too far out of reach.',
    ],
    typicalNumbers: [
      { label: 'Classic Vintage Beat', value: '18,000 vph (2.5 Hz · 5 bps)' },
      { label: 'CB-216 Standard', value: '21,600 vph (3.0 Hz · 6 bps)' },
      { label: 'CB-252 Dual-Impulse', value: '25,200 vph (3.5 Hz · 7 bps)' },
      { label: 'CB-288 / CB-33U', value: '28,800 vph (4.0 Hz · 8 bps)' },
    ],
    watchmakerTip:
      'In Slow-Mo inside the `Learn` tab, drop speed down to `0.1×` and click Escapement—you will clearly see the pallet fork rock ONLY as the balance crosses dead centre!',
    commonMisconception: {
      myth: 'The audible "tick" comes from gear teeth clashing together in the middle of the watch.',
      reality: 'Every tick sound is specifically the escape wheel tooth dropping onto and impulse-sliding across the synthetic ruby pallet stones.',
    },
    diagramType: 'beat_rate_compare',
    deepLink: {
      label: 'Watch Escapement Cycle in Slow-Mo →',
      tab: 'learn',
      caliberId: 'cb_216',
      focusSubsystem: 'escapement',
    },
    quizzes: [
      {
        question: 'How many individual Tick/Tock impulses per second occur in a 28,800 vph (4 Hz) watch?',
        options: ['4 ticks per second', '6 ticks per second', '8 ticks per second'],
        correctIndex: 2,
        explanation: '28,800 ÷ 3,600 seconds/hour = 8 beats per second (4 full back-and-forth Hz cycles).',
      },
      {
        question: 'During a ~270° peak balance swing, when does the pallet fork actively transfer energy into the balance wheel?',
        options: [
          'Continuously across the entire 270° turnaround',
          'Only inside the ~52° Lift Angle arc centred near dead zero',
          'Only when the crown is pulled to Pos 2',
        ],
        correctIndex: 1,
        explanation: 'Free oscillation outside the ~52° impulse arc lets the hairspring swing naturally with minimum mechanical interference.',
      },
    ],
  },
  {
    id: 'wm_three_architectures',
    track: 'watchmaking',
    order: 5,
    title: 'Mechanical vs. Quartz vs. Hybrid (3 Worlds Compared)',
    subtitle: 'Compare traditional balance springs, 32,768 Hz quartz steppers, and 0 dB EM-Glide.',
    estMinutes: 4,
    analogy: 'All three tell time cleanly, like a mechanical clockwork music box, a battery quartz metronome, and a frictionless magnetic-braked flywheel.',
    overview:
      'Modern watchmaking isn’t just coiled springs versus microchips—horology encompasses classic mechanical lever escapements, ultra-frugal 1 Hz quartz steppers, tactile hybrid mechanical chronographs, and silent electromagnetic glide drives.',
    howItWorks: [
      'Pure Mechanical: Coiled mainspring drives gears into a rocking lever/dual-impulse/lattice escapement governed by an oscillating hairspring balance.',
      'Stepper Quartz (CB-Q10 / CB-Q02): A 1.55 V cell keeps a tiny vacuum-sealed tuning-fork quartz crystal vibrating at 32,768 Hz; a 15-stage CMOS divider cuts that to 1 Hz to flip a 2-pole rotor 180° once every second.',
      'Hybrid Mechanical Chrono (CB-HC5): Combines a crisp 1 Hz quartz base for everyday timekeeping with an independent 5 bps motor coupled to mechanical steel heart-cam levers—yielding dead-instant (<0.02 s) mechanical reset!',
      'Triple-Mode EM-Glide (CB-EG72): Powered by a 72 h mainspring with zero battery—yet drops the escapement for a spinning 8 rev/s (480 rpm) Glide Wheel slowed silently by ~25 nW electromagnetic eddy braking clocked to a quartz chip (0 ticks/bps).',
    ],
    keyPoints: [
      'Accuracy Hierarchy (~rep.): Standard Auto (-20/+40 s/d) → Chronometer Lab (-2/+2 to +5 s/d) → Quartz (~±15 s/month) → EM-Glide (~±1 s/day!).',
      'Sweep Feel: Standard mechanicals tick 6–8 times/sec; quartz jumps cleanly once/sec; EM-Glide glides with zero ticks and 0 dB silence.',
      'Specialized Mechanicals: Dual-Barrel Dual-Impulse (CB-252) & Hollow-Lattice Raised Overcoil (CB-288) cut sliding drag; Ultra-Thin (CB-33U) compresses trains down to 3.30 mm.',
      'All three technologies coexist inside CalibreBench’s `Learn`, `Build`, `Node Builder`, `Design`, and `Test` workspaces.',
    ],
    typicalNumbers: [
      { label: 'Quartz Crystal Resonator', value: '32,768 Hz (2¹⁵ ÷ 2¹⁵ = 1 Hz)' },
      { label: 'CB-HC5 Chrono Sweep', value: '5 bps (1/5-sec step)' },
      { label: 'CB-EG72 Glide Wheel', value: '8 rev/s (480 RPM · 0 dB)' },
      { label: 'CB-OT4 Tourbillon', value: '60 s orbital/cage cycle' },
    ],
    watchmakerTip:
      'Switch between `CB-216`, `CB-288`, `CB-Q10`, `CB-HC5`, and `CB-EG72` in `Learn` with Sound ON—you will immediately hear the difference between 6 bps, 8 bps, 1 Hz stepper pulses, and total 0 dB silence.',
    commonMisconception: {
      myth: 'EM-Glide movements use a hidden rechargeable battery to spin the hands.',
      reality: 'Every ounce of hand motion in an EM-Glide calibre comes purely from its mechanical mainspring barrel; the crystal & coil harvest ~25 nW solely to softly brake the glide wheel.',
    },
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
    quizzes: [
      {
        question: 'Why do virtually all quartz watches vibrate at 32,768 Hz specifically?',
        options: [
          'It matches the human heart rate scaled by 1,000',
          '32,768 = 2¹⁵, allowing simple 15-stage binary halving chips to produce an exact 1 pulse/second signal above audible range',
          'It is the fastest any steel balance wheel can oscillate',
        ],
        correctIndex: 1,
        explanation: 'Inaudible >20 kHz pitch plus exact power-of-two divisibility (2¹⁵) makes binary CMOS division tiny, cheap, and super frugal on batteries.',
      },
      {
        question: 'What makes a Hybrid Chrono (`CB-HC5`) snap all chronograph hands instantaneously back to 12 o’clock?',
        options: [
          'Reversing the quartz motor backwards rapidly',
          'A spring-loaded steel reset hammer slamming mechanical heart-shaped cams simultaneously',
          'Disconnecting the coin battery briefly',
        ],
        correctIndex: 1,
        explanation: 'While everyday time runs on quartz precision, the chronograph counters sit on mechanical heart-cam spindles snapped flush to zero in <0.02 seconds.',
      },
    ],
  },
  {
    id: 'wm_jewels_oiling_finish',
    track: 'watchmaking',
    order: 6,
    title: 'Jewels, Lubrication, Finishing & Complications',
    subtitle: 'Why synthetic rubies stop pivot wear and why light oil vs. heavy grease matters.',
    estMinutes: 4,
    analogy: 'Putting heavy axle grease onto a watch balance wheel is like wading through honey—fast delicate pivots demand feather-light oil while heavy barrels need viscous grease.',
    overview:
      'Without synthetic ruby bearings and carefully matched microscopic oil drops, steel pivots running 86,400 seconds a day would saw oblong ovals right into brass plates within a couple of years.',
    howItWorks: [
      'Synthetic Corundum (Al₂O₃): Lab-grown ruby crystals drilled to mirror tolerances hold tiny oil reservoirs around steel pivots by surface tension.',
      'Spring-Mounted Shock Protection: The heavy balance wheel spins on microscopic ~0.08 mm pivots held against flat floating cap jewels by clover springs—letting shocks flex sideways safely.',
      'Oiler A (Light Oil): Low-viscosity oil belongs strictly on high-speed, low-torque parts (escape wheel, train jewels, exit pallet stone, and cap jewels) so sticky drag never saps balance amplitude.',
      'Oiler B (Heavy Grease): High-viscosity lubricant stays put under heavy sliding force (barrel arbor walls, winding stem square, keyless sliding clutch, and pawl eccentrics).',
    ],
    keyPoints: [
      'Over-Oiling Hurts Too: Flooding a ruby jewel spills oil out onto gear wheels and slows the train cleanly down.',
      'Viscosity Mistake Effect: Putting Heavy Oiler B on the pallet stone or cap jewel creates thick viscous drag—dropping balance amplitude noticeably on a Timegrapher.',
      'Functional Finishing: Perlage circles trap dust specs; Ribbed Bridge Striping and Chamfering eliminate fragile sharp burrs; Blued Screws prevent corrosion.',
      'Haute Complications: Flying Tourbillons (`CB-OT4`) spin the entire balance + escapement continuously to average vertical poise drift.',
    ],
    typicalNumbers: [
      { label: 'Ruby Hardness', value: '9 Mohs (Corundum)' },
      { label: 'Balance Pivot Width', value: '~0.07–0.09 mm tip' },
      { label: 'Jewel Count (CB-216 / 288)', value: '24 / 31 functional jewels' },
      { label: 'Tourbillon Cage Speed', value: '1 RPM (60 sec/rev)' },
    ],
    watchmakerTip:
      'In `Build → Expert Mode`, test skipping oil on the balance cap jewel or dropping Heavy Oiler B onto the exit pallet stone—then switch straight to `Test → Timegrapher` to watch real amplitude collapse!',
    commonMisconception: {
      myth: 'More jewels automatically mean a luxury-grade movement.',
      reality: 'Every useful jewel solves a specific pivot or pallet sliding point (~17 for manual wind, ~21–32 for autos); only ornamental/unpinned extras don’t add reliability.',
    },
    diagramType: 'jewels_oiling',
    deepLink: {
      label: 'Try Expert Oiling in Assembly Bench →',
      tab: 'build',
      caliberId: 'cb_216',
      buildMode: 'expert',
    },
    quizzes: [
      {
        question: 'Which lubricant belongs on high-speed balance cap jewels and exit pallet stones?',
        options: [
          'Oiler B (Heavy viscous barrel grease)',
          'Oiler A (Light thin precision oil)',
          'Dry running with zero oil',
        ],
        correctIndex: 1,
        explanation: 'Fast, low-torque escapement pivots require light Oiler A oil—heavy grease increases drag and kills balance amplitude.',
      },
      {
        question: 'Why does a balance wheel typically sit between tiny spring-loaded cap jewels instead of solid rigid holes?',
        options: [
          'To flex softly on impact and protect the razor-thin ~0.08 mm balance pivots from snapping',
          'To increase magnetic interference inside the hairspring',
          'To double the watch’s beats per hour',
        ],
        correctIndex: 0,
        explanation: 'Floating shock-mount ruby settings let the balance staff shift momentarily on shock so the shoulder absorbs blow force rather than the fine pivot tip.',
      },
    ],
  },
  {
    id: 'wm_reading_timegrapher',
    track: 'watchmaking',
    order: 7,
    title: 'How to Read a Timegrapher',
    subtitle: 'Decode Rate (s/d), Amplitude (°), Beat Error (ms), and Lift Angle cleanly.',
    estMinutes: 3,
    analogy: 'A timegrapher is a watch’s stethoscope—plotting every Tick and Tock dot on a scrolling ECG paper strip.',
    overview:
      'Before opening or closing a mechanical watch, watchmakers rest it on a sensitive acoustic microphone clip called a timegrapher. Every metallic lock-unlock transient prints a live dot showing health without guessing.',
    howItWorks: [
      'Rate (s/d): Compares measured tick frequency against an atomic crystal reference. Flat horizontal dots mean ~0 s/d; climbing up means running fast (+s/d); drifting downward means slow (-s/d).',
      'Amplitude (°): Measures peak swing angle by listening carefully to the tiny time interval between Lock and Unlock clicks—scaled by your entered Lift Angle.',
      'Beat Error (ms): Compares spacing between Tick → Tock versus Tock → Tick. When centred (≤ 0.2 ms), both streams overlap into one crisp dot trace; high beat error splits the plot into two parallel lines!',
      'Wait for Stable Settling: Give each rotated position ~10–15 seconds to damp transient wobble before recording positional readings.',
    ],
    keyPoints: [
      'Healthy Dial-Up (DU) Amplitude: Typically ~240°–300° at full wind; below ~200° DU signals dry/wrong oil, burrs, or low mainspring tension.',
      'Vertical Gravity Drop: Crown Up/Down/Left/Right positions naturally drop ~25°–40° compared to Dial Up due to side pivot friction.',
      'Golden Lift Angle Rule: Lift Angle (~50°–52°) ONLY calibrates displayed Amplitude (°)—altering Lift Angle NEVER changes actual Rate or Beat Error!',
      'Silent / Quartz Note: Standard acoustic timegraphers measure mechanical ticks; silent EM-Glide (`0 dB`) and quartz steppers need inductive/optical sensors instead.',
    ],
    typicalNumbers: [
      { label: 'Healthy Flat Amplitude', value: '~250°–300° (DU, full wind)' },
      { label: 'Healthy Beat Error', value: '0.0–0.4 ms' },
      { label: 'CB-216 Representative Spec', value: '-20 to +40 s/d' },
      { label: 'Chronometer Target Range', value: '-2/+2 to 0/+5 s/d' },
    ],
    watchmakerTip:
      'Whenever Beat Error exceeds ~0.8 ms, toggle Audio ON in `Test → Timegrapher` and slide the Beat Error Stud Carrier—you can actually hear the limp turn into an even metronome!',
    commonMisconception: {
      myth: 'Raising the Lift Angle setting on a timegrapher speeds up a sluggish watch.',
      reality: 'Changing Lift Angle on the analyzer changes ONLY the mathematical Amplitude conversion on screen—it never touches any part inside the watch.',
    },
    diagramType: 'timegrapher_trace',
    deepLink: {
      label: 'Regulate Live in Timegrapher →',
      tab: 'test',
      subTab: 'timegrapher',
    },
    quizzes: [
      {
        question: 'If a Timegrapher screen splits into two distinct parallel dot tracks instead of one single trace, what needs tuning?',
        options: [
          'The Lift Angle input is set 2° too high',
          'Beat Error is too large—adjust the Stud Carrier toward 0.0 ms',
          'The strap lug width mismatches the case',
        ],
        correctIndex: 1,
        explanation: 'High Beat Error offsets Tick vs. Tock intervals in alternating directions, plotting two parallel traces until the hairspring stud is centered.',
      },
      {
        question: 'What happens to Rate (s/d) and Beat Error (ms) if you change Lift Angle from 52° to 56° on a Timegrapher?',
        options: [
          'Rate improves by +4 s/d',
          'Only displayed Amplitude (°) scales up—Rate and Beat Error stay identical',
          'Beat Error immediately doubles',
        ],
        correctIndex: 1,
        explanation: 'Lift Angle is purely an amplitude calculation coefficient used to convert impulse time into angular rotation.',
      },
    ],
  },
  {
    id: 'wm_regulating_mastery',
    track: 'watchmaking',
    order: 8,
    title: 'Regulating Like a Watchmaker: Rate, Stud & Six Positions',
    subtitle: 'Tune Index Arm vs. Stud Carrier, test 6 orientations, and interpret Delta spread.',
    estMinutes: 4,
    analogy: 'Tuning a watch across 6 positions is like wheel alignment across flat highways and banked corners—you balance small compromises so average daily wear hits dead zero.',
    overview:
      'Closing a freshly serviced watch with a +18 s/d fast bias or skewed beat error throws away its precision potential. Watchmakers adjust two tiny levers on top of the balance cock (or rim inertia nuts) and log six standardized test angles.',
    howItWorks: [
      'Fix Health First: Never try regulating away dry oil or sticky hairsprings! Confirm healthy Dial-Up amplitude (>240°) and clean single trace before tweaking pins.',
      'Centre Beat Error First (Stud Carrier): Turn the outer hairspring stud holder first so Tick and Tock intervals agree within ≤ 0.2 ms.',
      'Trim Active Length (Index Arm): Nudging the Rate Regulator arm toward `+` shortens the active swinging coil length slightly to run faster; toward `−` lengthens active coils to slow down. (Free-sprung calibres like CB-252/CB-288 use rim screws instead!)',
      'Run Six Positions (DU, DD, CU, CD, CL, CR): Gravity tugs sideways on pivots differently in vertical tilts. Watch the Max − Min `Delta`: ≤ ~5 s/d indicates chronometer equilibrium; ≤ ~10 s/d is healthy everyday mechanical stability.',
    ],
    keyPoints: [
      'Order Always Matters: Set Beat Error (`0.0–0.2 ms`) BEFORE trimming daily Rate (`s/d`), because moving the stud slightly shifts regulator zero.',
      'Six Standardized Angles: Dial Up (`DU`), Dial Down (`DD`), Crown Up (`CU`), Crown Down (`CD`), Crown Left (`CL`), Crown Right (`CR`).',
      'Positional Gravity Reality: Real wrists spend much of the day tilted vertically (`CD` / `CR`), so calibrating a watch slightly `+1–3 s/d` Dial Up often cancels slight vertical lag on the wrist.',
      'Bench Standards: `ISO 3159` evaluates mechanical precision across five positions and three temperatures (~`-4/+6 s/d` average rate criterion).',
    ],
    typicalNumbers: [
      { label: 'Index Arm Micro-Nudge', value: 'Sub-millimeter = ±5–15 s/d!' },
      { label: 'Target Beat Error', value: '0.0–0.2 ms' },
      { label: 'Chronometer 6-Pos Delta', value: '≤ ~5 s/d spread' },
      { label: 'Daily Auto 6-Pos Delta', value: '≤ ~10 s/d healthy' },
    ],
    watchmakerTip:
      'Use `Test → Timegrapher`’s **Run 6-Pos Diagnostic** button after intentionally creating a dry jewel fault in `Build → Expert`—you will see vertical Crown positions plummet by ~40° while horizontal DU barely drops!',
    commonMisconception: {
      myth: 'Dial Up (`DU`) on a desk tells you the exact seconds a watch will gain or lose on your wrist.',
      reality: 'Only testing vertical crown tilts (`CU/CD/CL/CR`) exposes positional delta and worn pivots; wrist wear mixes horizontal and vertical orientations all day.',
    },
    diagramType: 'six_position_spread',
    deepLink: {
      label: 'Run 6-Position Diagnostic in Test Lab →',
      tab: 'test',
      subTab: 'timegrapher',
    },
    quizzes: [
      {
        question: 'In standard Timegrapher regulation, which adjustment should you dial in FIRST?',
        options: [
          'Centre Beat Error toward 0.0 ms with the Stud Carrier, then trim daily Rate with the Index Arm',
          'Max out the Lift Angle to 60° first',
          'Adjust Rate to +45 s/d before checking vertical positions',
        ],
        correctIndex: 0,
        explanation: 'Centring Beat Error establishes symmetric hairspring oscillation first, preventing rate drift when finishing regulation.',
      },
      {
        question: 'What does a 6-Position Delta (`Max - Min`) under ~5 s/d tell a watchmaker?',
        options: [
          'The battery coin cell is running low',
          'Poise, lubrication, and hairspring centring stay tightly consistent across horizontal and vertical wrist angles',
          'The case gaskets need silicone grease',
        ],
        correctIndex: 1,
        explanation: 'Minimal positional spread means gravity shifts from Dial Up to vertical Crown positions introduce very little timing error.',
      },
    ],
  },

  // =========================================================================
  // TRACK 2: CUSTOM WATCH DESIGN & FIT HANDBOOK (7 LESSONS)
  // =========================================================================
  {
    id: 'ds_anatomy',
    track: 'design',
    order: 1,
    title: 'Anatomy of a Custom Watch',
    subtitle: 'Click every external watch part to learn its name, job, and clearance boundary.',
    estMinutes: 3,
    analogy: 'Think of a custom watch like a precision layered sandwich sealed inside an armored ring—every ring, dial, and hand post stacks into fractions of a millimeter.',
    overview:
      'Custom watch assembly works modularly because compatible cases, dials, chapter rings, crystals, and hands share millimeter footprints. Knowing each exterior layer prevents guesswork when browsing component catalogues.',
    howItWorks: [
      'Mid-Case & Bezel: Forms the armored outer shell holding crystal above, screw caseback below, and movement inside a machined cavity.',
      'Rehaut / Chapter Ring: Lines the vertical wall inside the bezel just outside the dial, giving minute hashes and safe space above rotating hand tips.',
      'Dial & Hands: Flat circular or rectangular face snapped onto movement spacer rings, leaving centre bores clear for layered Hour, Minute, and Seconds collets.',
      'Lugs, Spring Bars & Strap: Outer corner horns connected via telescoping spring bars tuned cleanly to `19 mm`, `20 mm`, or `22 mm` strap widths.',
    ],
    keyPoints: [
      'Click any part label below in the interactive diagram to inspect Case, Bezel, Crystal, Rehaut, Dial, Hands, Crown/Stem, Spring Bars, Lugs, and Strap.',
      'Standardised CB-Series round footprints centre around Ø 28.5 mm dials & 20 mm lugs for broad interchangeability.',
      'Rectangular Brancard dress watches swap round rotating bezels for stepped architectural rails (`Brancards`) and ultra-slim quartz cores.',
    ],
    typicalNumbers: [
      { label: 'Common Round Dial Size', value: 'Ø 28.5 mm (CB-Std)' },
      { label: 'Common Sport Lug Width', value: '20 mm (spring bars)' },
      { label: 'Standard Crown Position', value: '3 o’clock (+X stem)' },
      { label: 'Dial Plate Thickness', value: '~0.40 mm typical brass' },
    ],
    watchmakerTip:
      'When switching between round sport cases and rectangular Brancard silhouettes in `Design`, compare how lugs and end-links wrap directly around spring bars.',
    commonMisconception: {
      myth: 'A bezel insert simply clips straight onto any round case.',
      reality: 'Only cases designed with recessed bezel rings (like Diver 40/41) accept timing inserts; fixed dress bezels integrate cleanly straight into the upper case.',
    },
    diagramType: 'watch_anatomy',
    deepLink: {
      label: 'Open Custom Design Studio →',
      tab: 'design',
      designStep: 'case',
    },
    quizzes: [
      {
        question: 'Which interior slope separates the dial outer edge cleanly from the underside of the crystal?',
        options: ['The Spring Bar', 'The Rehaut / Chapter Ring', 'The Caseback Gasket'],
        correctIndex: 1,
        explanation: 'The Rehaut (or Chapter Ring) acts as the interior frame wall providing minute markings and hand-tip height clearance.',
      },
      {
        question: 'What bridges diagonally or straight between watch horns to retain leather straps or metal bracelets?',
        options: ['Pallet Forks', 'Telescoping Spring Bars', 'Movement Spacer Collars'],
        correctIndex: 1,
        explanation: 'Spring bars compress at both ends cleanly into tiny holes bored through the inner lug faces.',
      },
    ],
  },
  {
    id: 'ds_fit_math',
    track: 'design',
    order: 2,
    title: 'The 5 Fit Rules That Decide What Actually Fits',
    subtitle: 'Why diameter, thickness, dial window, hand bores, and lug width must all agree.',
    estMinutes: 4,
    analogy: 'Designing a watch without checking all 5 numbers is like buying tires without checking rim size—even one mismatched millimeter locks the build.',
    overview:
      'Ninety percent of custom watch build failures happen on paper before touching a screwdriver. Memorize these five exact millimeter gates and you will never order incompatible watch parts.',
    howItWorks: [
      'Rule 1 (Cavity Bore): `Calibre Diameter + ~0.6 mm tolerance ≤ Case Cavity`. A Ø 27.4 mm round CB-216 simply cannot enter a narrow `21.2 × 26.8 mm` rectangular cavity.',
      'Rule 2 (Dial Profile): Dial shape and outer edge must match case window (`Round ↔ Round` or `Rect ↔ Rect`) without falling through or blocking case closing.',
      'Rule 3 (Hand Pinion Bores): `1.50 / 0.89 / 0.21 mm` (CB-Std mechanical/hybrid) vs `1.20 / 0.70 mm` (slim quartz). Mismatches crack tiny collets or spin wildly loose.',
      'Rule 4 (Vertical Inner Stack): `Movement H + 0.4 mm Dial + ~0.9–1.5 mm Hands ≤ Case Inner H`.',
      'Rule 5 (Lug = Strap Width): Exact match (`19 mm`, `20 mm`, or `22 mm`) keeps spring bars secure without slipping out.',
    ],
    keyPoints: [
      'Turning OFF `Compatible Only` in `Design` lets you deliberately break these 5 rules to inspect real 3D ghost collisions!',
      'Crown Stem Offset (`~1.8–2.4 mm`) must also line up vertically with the case’s drilled crown tube hole.',
      'Date Windows match calibre date wheels (sterile minimal or open-heart dials stay cleaner with Date OFF).',
      'Every error rule is summarised cleanly under `Guide → Cheat Sheets → 5-Rule Fit Math`.',
    ],
    typicalNumbers: [
      { label: 'CB-Std Hand Bores', value: '1.50 / 0.89 / 0.21 mm (~rep.)' },
      { label: 'Slim Quartz Hand Bores', value: '1.20 / 0.70 mm (~rep.)' },
      { label: 'Radial Cavity Margin', value: '+0.6 mm min clearance' },
      { label: 'Strap Tolerable Delta', value: '0 mm (Exact width match)' },
    ],
    watchmakerTip:
      'Use `Design`’s live **3D Collision Ghost** banner to inspect why a mismatched hand post or tall movement pokes awkwardly through thin cases.',
    commonMisconception: {
      myth: 'If a watch case looks wider outside (`36 mm`), any `27.4 mm` movement automatically fits inside.',
      reality: 'Thick steel sidewalls, waterproofing seals, or rectangular cavity rails can leave an internal pocket much tighter than exterior numbers imply—always check Inner Cavity & Inner H.',
    },
    diagramType: 'fit_math',
    deepLink: {
      label: 'See a Live Collision →',
      tab: 'design',
      designStep: 'hands',
      triggerCollisionDemo: true,
    },
    quizzes: [
      {
        question: 'What happens if you press ~1.20 / 0.70 mm slim quartz hands onto ~1.50 / 0.89 mm CB-216 automatic posts?',
        options: [
          'They fit automatically tighter',
          'The smaller hand collet cracks or binds, causing a Hand Pinion Bore Mismatch',
          'Only the bezel needs swapping',
        ],
        correctIndex: 1,
        explanation: 'Even a 0.3 mm pinion bore mismatch prevents safe hand seating and immediately flags an error in Design Mode.',
      },
      {
        question: 'Why does a 28 × 38 mm Rectangular Brancard Large case still reject a standard Ø 27.4 mm round automatic movement?',
        options: [
          'Round dials never match dark straps',
          'Its usable inner pocket (`23.8 × 29.0 mm`) is narrower than 27.4 mm horizontally',
          'Automatic rotors cannot spin under rectangular glass',
        ],
        correctIndex: 1,
        explanation: 'Width across the rectangular mid-case rails (`23.8 mm`) is ~3.6 mm narrower than a 27.4 mm round mainplate.',
      },
    ],
  },
  {
    id: 'ds_vertical_stack',
    track: 'design',
    order: 3,
    title: 'Understanding Case Thickness & Clearance',
    subtitle: 'Inspect your live vertical stack height from caseback crystal up to sapphire glass.',
    estMinutes: 3,
    analogy: 'Like parking a tall van inside an underground garage—the total roof height including racks must clear the lowest ceiling beam.',
    overview:
      'Vertical fit is invisible from straight overhead, yet critical when assembling a watch. Stacking too tall clamps the sweeping seconds tip directly into the crystal glass underside, halting the entire movement.',
    howItWorks: [
      'Start at Caseback Floor (`0.0 mm`): Calibre rests squarely against the lower casing ledge or movement spacer.',
      'Add Dial Plate (`+0.40 mm`): Brass dial plate sits flat against the calibre top frame, secured by dial feet or adhesive dots.',
      'Add Hand Stack Height (`+0.90–1.50 mm`): Hour, Minute, and tall Seconds pipes climb above the dial surface; 2-hand slim quartz trims ~0.6 mm off peak post height.',
      'Verify Against Inner H (`≤ Inner Cavity Height`): Positive headroom ensures hands sweep cleanly with zero scraping even under gentle wrist flex.',
    ],
    keyPoints: [
      'Total Stack Formula: `Calibre Height + ~0.4 mm Dial + ~0.9–1.5 mm Hands ≤ Case Inner H`.',
      'Ultra-Thin Architecture: Notice how `CB-33U (3.30 mm)` fits neatly inside slim 7.4 mm cases that choke a tall `CB-216 (5.32 mm)` core.',
      'Hands Scraping Glass Symptom: Watch stops cleanly every ~60 seconds around the same quadrant or shows curved micro-scratches under crystal.',
      'Live Synced Diagram Below: Adjust any part in `Design`, then return here—or click `Stack Diagram` directly inside `Design`!',
    ],
    typicalNumbers: [
      { label: 'Dial Plate Thickness', value: '~0.40 mm' },
      { label: '3-Hand Clearance Allowance', value: '~1.50 mm (~1.05 ultra-thin)' },
      { label: '2-Hand Slim Quartz Stack', value: '~0.90 mm clearance' },
      { label: 'Minimum Safe Headroom', value: '> +0.15 mm below crystal' },
    ],
    watchmakerTip:
      'If a build runs razor-close to Inner H (+0.1 mm), check hand parallelism carefully eye-level before shutting the caseback—an upward tilted seconds hand adds real height.',
    commonMisconception: {
      myth: 'Exhibition glass casebacks steal less internal space than solid steel backs.',
      reality: 'Only the machined `Inner H` specification matters—domed vs flat casebacks vary dramatically regardless of whether they use steel or sapphire.',
    },
    diagramType: 'vertical_stack',
    deepLink: {
      label: 'Adjust Case & Calibre in Design →',
      tab: 'design',
      designStep: 'movement',
    },
    quizzes: [
      {
        question: 'If a movement measures 5.32 mm tall (+0.4 mm dial + ~1.5 mm 3-hand stack = 7.22 mm), will it safely clear a case with 6.6 mm Inner Height?',
        options: [
          'Yes, with +0.62 mm room to spare',
          'No—it overflows by +0.62 mm, jamming hands against the crystal',
          'Only if you remove the 20 mm strap',
        ],
        correctIndex: 1,
        explanation: '7.22 mm total stack exceeds 6.60 mm Inner H, causing immediate hand/crystal interference unless switched to a thinner calibre or deeper case.',
      },
    ],
  },
  {
    id: 'ds_dial_legibility',
    track: 'design',
    order: 4,
    title: 'Dial Design, Contrast & Logo Safe Zones',
    subtitle: 'Readable hands, clean typography arcs, and keeping custom PNG marks clear of indices.',
    estMinutes: 3,
    analogy: 'Think of a dial like a tiny poster behind spinning needles—high light/dark contrast makes checking the time effortless in half a glance.',
    overview:
      'A custom dial only shines when hands read cleanly against its background texture and personal logos sit neatly centred inside safe optical rings without crowding hour markers.',
    howItWorks: [
      'Value Contrast Pairs Light & Dark: Bright metallic silver, white lume, or gold hands contrast vividly over Oxblood Lacquer or Sunburst Blue; Heat-Blued Steel hands slice boldly across Porcelain White or Champagne Satin.',
      'Concentric Safe Zones: Outer indices eat up the outer ~25% of radius, while the centre hand hub occupies the inner ~16% circle. Your sweet spot for marks sits neatly around 12 o’clock (`~18%–72%` clear field).',
      'Date Window Symmetry: 3 o’clock date boxes replace the 3h baton neatly; turning Date OFF preserves full radial balance on sterile or Open-Heart builds.',
      'Dial Cutouts (Open-Heart): Placing a chamfered window near 9 o’clock showcases the spinning balance wheel directly on the wrist.',
    ],
    keyPoints: [
      'Pair bright `Rhodium + Lume` or `Coral Tip` hands with dark dials (`Matte Black`, `Wave Blue`, `Oxblood`).',
      'Pair `Blued Steel` or `Obsidian` hands with pale dials (`Porcelain Enamel`, `Frosted Drift`, `Champagne`).',
      'Upload transparent crisp white/gold/dark PNG logos in `Design → Signature` with Safe-Zone rings toggled ON to align flawlessly.',
      'Toggle `Lume Glow` in `Design` to preview twilight legibility before committing to thin dress hands.',
    ],
    typicalNumbers: [
      { label: 'Inner Boss Clearance', value: 'Inner ~18% radius' },
      { label: 'Outer Index Track Guard', value: 'Beyond ~72% radius' },
      { label: 'Ideal Custom Crest Y', value: '12 o’clock upper half' },
      { label: 'Date Magnifier Power', value: '~2.5× lens at 3h' },
    ],
    watchmakerTip:
      'Switch ON `Safe-Zone Guides` inside `Design → Signature`—the translucent blueprint rings show exact inner hand-boss and outer baton boundaries around your uploaded PNG.',
    commonMisconception: {
      myth: 'Tone-on-tone gold hands on bright champagne dials always look subtle and legible.',
      reality: 'Under dim indoor light or flat overhead reflections, identical-value hands vanish into shiny dials—always ensure contrast or faceted dark bevels.',
    },
    diagramType: 'dial_safe_zones',
    deepLink: {
      label: 'Upload Custom Logo & Text →',
      tab: 'design',
      designStep: 'logo',
    },
    quizzes: [
      {
        question: 'Where should a custom crest PNG stay to avoid clashing with either the spinning center hand cap or outer baton indices?',
        options: [
          'Between ~18% and ~72% of dial radius, ideally clear of the 3h date window',
          'Directly over the centre pinion post at 0% radius',
          'Stretched across the outer ~95% rehaut edge',
        ],
        correctIndex: 0,
        explanation: 'Staying inside ~18%–72% radius keeps marks clear of the centre hand boss while leaving outer hour markers legible.',
      },
    ],
  },
  {
    id: 'ds_wrist_fit',
    track: 'design',
    order: 5,
    title: 'Wrist Proportions & Choosing Case Size',
    subtitle: 'Lug-to-lug span vs. circumference, strap proportions, and flexible comfort guidelines.',
    estMinutes: 3,
    analogy: 'Diameter grabs headlines, but Lug-to-Lug decides comfort—like shoe length versus width on your foot.',
    overview:
      'Most buyers shop solely by case diameter (`36 mm vs 41 mm`), yet two `40 mm` watches wear completely differently depending on lug-to-lug span, downward lug curve, and rectangular height vs width.',
    howItWorks: [
      'Measure Flat Top Span: Because human wrists are ovals rather than circles, usable flat top wrist width averages roughly `~0.345 × Circumference` (e.g., `165 mm` wrist ≈ `~56.9 mm` top span).',
      'Compare Against Lug-to-Lug (L2L): Keeping L2L near `~75%–92%` of top span hugs your wrist cleanly with zero airborne lug overhang.',
      'Rectangular Visual Scaling: Square or Rectangular Brancard watches show extra dial surface across diagonal corners—making a `25.5 × 33.7 mm` Brancard look similar in presence to a `~35–36 mm` round watch!',
      '1:1 Calibrated Credit Card Check: Using `Test → 1:1 Wrist Fit` with a real ISO card lets you inspect millimeter true-size right on your screen.',
    ],
    keyPoints: [
      'Lug-to-Lug Ratio: `L2L / Top Span ≤ ~0.92` feels natural; `> 1.00` creates visible lug overhang.',
      'Flexible Starting Ranges (never strict rules): Slender (<165 mm) suits 34–38 mm or Brancard; Medium (165–190 mm) fits 38–41 mm smoothly; Broad (>190 mm) carries 41–47 mm cleanly.',
      'Cuff & Clasp Comfort: Cases under ~11 mm slip gently beneath shirt cuffs; Butterfly/Deployant clasps fold straps flat with less leather creasing.',
      'Balanced Lug-to-Case Ratio: Standard round straps measure ~half the case width (`20 mm` lugs on `38–41 mm` watches).',
    ],
    typicalNumbers: [
      { label: 'Wrist Top Width Approximation', value: '~0.345 × Circumference' },
      { label: 'Sweet-Spot L2L Ratio', value: '~75%–92% of top span' },
      { label: 'Dress Cuff Clearance', value: 'Under ~11.0 mm H' },
      { label: 'ISO ID-1 Calib. Card Width', value: '85.60 mm exact' },
    ],
    watchmakerTip:
      'Open `Test → 1:1 Wrist Fit`, lay a physical payment card directly against the calibration ruler box until both widths match, and then overlay a silhouette comparison!',
    commonMisconception: {
      myth: 'A 28 mm wide rectangular Brancard watch wears tiny like a 28 mm round watch.',
      reality: 'Sharp corner geometry puts nearly 20% more visual area across the diagonal—28 × 38 mm Brancard cases carry substantial cuff-filling presence comparable to 39–40 mm round watches.',
    },
    diagramType: 'wrist_proportions',
    deepLink: {
      label: 'Measure 1:1 Wrist Fit Live →',
      tab: 'test',
      subTab: 'wrist_fit',
    },
    quizzes: [
      {
        question: 'If your flat wrist top measures ~57 mm across, which Lug-to-Lug (L2L) span guarantees zero lug overhang?',
        options: ['64 mm', '43–48 mm (~75%–85% of wrist span)', '59 mm straight horns'],
        correctIndex: 1,
        explanation: 'Staying safely inside ~75%–92% of flat wrist top width keeps end-links and leather straps curving gracefully down the sides of your wrist.',
      },
    ],
  },
  {
    id: 'ds_beginner_mistakes',
    track: 'design',
    order: 6,
    title: '7 Common First-Build Mistakes (And Fixes)',
    subtitle: 'Checklist of classic beginner pitfalls in watchmaking and custom modding.',
    estMinutes: 3,
    analogy: 'Even experienced watchmakers rely on slow checklists—hurrying a 0.2 mm part takes ten times longer to fix than double-checking once.',
    overview:
      'Seeing the seven classic slips upfront saves bent hand posts, dust specks locked inside crystal glass, and over-trimmed crown stems.',
    howItWorks: [
      'Pre-Casing Checks: Confirm dial edge width, movement spacer collar presence, and correct hand pinion bore sizes before unwrapping delicate bags.',
      'Clean-Room Final Minute: Always inspect tilted hand alignment level across the dial—especially between the long minute tail and small seconds cap—and puff off lint with a rubber blower right before closing the back.',
      'Stem Cutting Discipline: Trim crown stems conservatively (~0.5 mm nibs at a time) checking screw-down lock engagement on every test fit.',
      'Respect Assembly Order: Never drop the delicate balance wheel before the pallet fork & pallet cock are seated cleanly.',
    ],
    keyPoints: [
      '1. Wrong Dial Width / Feet Mismatch — Match dial profile cleanly to case window.',
      '2. Tilted Hands Scraping Dial or Glass — Inspect level from 9-to-3 before pressing seconds cap.',
      '3. Dust & Fingerprints Locked Inside — Use finger cots and air blower right before shutting caseback.',
      '4. Missing Chapter Ring or Spacer — Causes tilted dial alignment around 3 o’clock.',
      '5. Trimming Crown Stem Too Short — Sneak up on stem length in tiny half-thread trims.',
      '6. Ignoring Strap Lug Width — Verify 19 / 20 / 22 mm match before pressing spring bars.',
      '7. Dropping Balance Before Pallet Fork — Guarantees roller pin collision; practice step sequence safely in `Build`.',
    ],
    typicalNumbers: [
      { label: 'Hand Stack Clearance Check', value: 'Eye-level 0° horizontal sight' },
      { label: 'Stem Trim Safety Step', value: '~0.5 mm incremental cuts' },
      { label: 'Min Balance Staff Pivot', value: '~0.08 mm steel tip' },
      { label: 'Seconds Pipe Press Target', value: 'Flush seated, zero wobble' },
    ],
    watchmakerTip:
      'Run `Build → Assembly Bench (Bench Mode)` once cleanly from bare mainplate to final caseback without checking the Guided hint—your Mistake Counter immediately verifies muscle memory!',
    commonMisconception: {
      myth: 'Pushing harder with hand-setting tweezers helps if a hand feels tight on the centre post.',
      reality: 'Forcing misaligned hand collets shears soft brass pipes or bends train jewel plates underneath; re-verify bore sizes (`1.50/0.89` vs `1.20/0.70 mm`) and press straight with a vertical hand press.',
    },
    diagramType: 'beginner_mistakes',
    deepLink: {
      label: 'Practice Safe Steps in Guided Bench →',
      tab: 'build',
      caliberId: 'cb_216',
      buildMode: 'guided',
    },
    quizzes: [
      {
        question: 'Why must the Pallet Fork & Pallet Cock always be seated before lowering the Balance Assembly?',
        options: [
          'Because the rotor sits underneath the pallet fork',
          'Lowered out of order, the balance roller pin collides into empty forks or risks snapping the delicate balance staff',
          'The dial cannot drop onto mainplate without pallet cock screws tightened',
        ],
        correctIndex: 1,
        explanation: 'The ruby impulse pin beneath the balance wheel drops inside the pallet fork slot—misalignment breaks or bends the delicate pivots.',
      },
    ],
  },
  {
    id: 'ds_assembly_water_resistance',
    track: 'design',
    order: 7,
    title: 'Casing, Gaskets, Crystals & Finishing Details',
    subtitle: 'Understanding gaskets, crown tubes, crystal hardness, ATMs, and brushed casework.',
    estMinutes: 3,
    analogy: 'A dive case isn’t waterproof because the steel looks thick—it stays bone dry only because three tiny greased rubber rings seal the glass, crown tube, and back.',
    overview:
      'Once an assembly runs clean and hands align level, durability on the wrist depends on sealing three openings (crystal, crown, caseback) and picking crystals/finishes matched to everyday wear.',
    howItWorks: [
      'Three Seal Points: 1) Crystal polymer gasket compressed into bezel wall; 2) Twin O-ring seals compressed inside the threaded crown tube; 3) Flat/round silicone-greased caseback O-ring.',
      'Pushers & Water Resistance: Chronograph pushers require additional radial micro O-rings on sliding plungers—never press pushers underwater unless explicitly rated for wet actuation.',
      'Crystal Choices: Sapphire (`~9 Mohs`) resists keys cleanly; Hardened Mineral (`~5–6 Mohs`) trades scratch immunity for impact toughness; Box Acrylic (`~2–3 Mohs`) polishes easily by hand with warm distortion.',
      'Finishing Craft: Combining linear satin lug brushing with 45° mirror bevel chamfers separates crisp CNC finishing from muddy round edges.',
    ],
    keyPoints: [
      'Silicone Gasket Care: Lightly coat caseback O-rings evenly with pure silicone grease before wrench-tightening the caseback.',
      'Understanding `bar / ATM`: `3 bar` = rain/handwashing; `5–10 bar` = casual swimming; `20 bar` = true dive depth margin (static bar tests ignore wrist-stroke dynamic spikes!).',
      'AR Coating Placement: Applied strictly on the underside of sapphire glass so watch sleeves or countertops never scratch off delicate blue/clear antireflective tint.',
      'Clean Chamfering: Contrasting vertical satin mid-cases with bright polished bezel bevels guides studio light straight toward the dial.',
    ],
    typicalNumbers: [
      { label: 'Sapphire Glass Hardness', value: '~9 Mohs (Corundum)' },
      { label: 'Mineral / Acrylic Hardness', value: '~5–6 Mohs / ~2–3 Mohs' },
      { label: 'Splash vs. Dive Rating', value: '3 bar vs. 20 bar static' },
      { label: 'Mid-Case Chamfer Angle', value: '~45° mirror bevel' },
    ],
    watchmakerTip:
      'Even a tiny pinched stray fiber trapped across a rubber caseback gasket ruins a 20-bar seal—wipe the caseback groove spotless before setting the O-ring.',
    commonMisconception: {
      myth: 'A watch stamped "30 m / 3 bar" is safe for swimming 30 meters underwater.',
      reality: 'Depth ratings derive from still laboratory pressure chambers; dynamic arm dives spike brief pressure cleanly above 3 bar, so look for `10 bar / 100 m` + screw-down crown before swimming.',
    },
    diagramType: 'water_resistance_seals',
    deepLink: {
      label: 'Customise Bezel & Case Finish in Design →',
      tab: 'design',
      designStep: 'bezel',
    },
    quizzes: [
      {
        question: 'Where should Anti-Reflective (AR) optical coating sit on a scratch-resistant sapphire crystal?',
        options: [
          'Strictly on the outside top face where keys rub against it',
          'Primarily on the protected inner underside facing the dial',
          'Coated onto the rubber caseback gasket',
        ],
        correctIndex: 1,
        explanation: 'AR layers are softer than synthetic sapphire (~9 Mohs), so placing AR inside the crystal cuts glare cleanly without outer scuff marks.',
      },
      {
        question: 'Which static rating practically recommends safe everyday swimming without risking dynamic water ingress?',
        options: [
          '3 bar (30 m) Splash-Proof',
          '10 bar (100 m) with healthy crown & caseback seals',
          'Exhibition caseback with dry ungreased gasket',
        ],
        correctIndex: 1,
        explanation: '10 bar (100 m) gives sufficient margin over casual wrist motion pressure spikes in pools or surf.',
      },
    ],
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
      detail: 'Supports 18,000, 21,600 (3 Hz / 6 bps), 25,200 (3.5 Hz / 7 bps), and 28,800 vph (4 Hz / 8 bps) sweeps, 1 Hz crystal stepping, 5 bps chrono sweep, and 8 rev/s (480 rpm) continuous rotation — 0 ticks/bps EM-Glide.',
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
      mech: 'Centre → Third → Fourth (1 RPM)',
      quartz: 'CMOS Divider IC (÷ 2¹⁵)',
      emGlide: 'Centre → Third → Fourth → 8 rev/s (480 rpm) Glide',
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
