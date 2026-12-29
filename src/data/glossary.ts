/**
 * Plain-English Horology Glossary for CalibreBench (`Guide` Tab + `<InfoTip>` popovers).
 * Strictly white-labeled using generic horological & CalibreBench CB-Series terms.
 */

export type GlossaryCategory =
  | 'mechanics'
  | 'design'
  | 'timing'
  | 'electronic'
  | 'finishing'

export interface GlossaryEntry {
  id: string
  term: string
  category: GlossaryCategory
  shortDef: string
  analogy?: string
  relatedLessonId: string
}

export const GLOSSARY_CATEGORY_META: Record<
  GlossaryCategory,
  { label: string; colorHex: string }
> = {
  mechanics: { label: 'Mechanics', colorHex: '#E48850' },
  design: { label: 'Design & Sizing', colorHex: '#C8A96A' },
  timing: { label: 'Timing & Testing', colorHex: '#7CC4FA' },
  electronic: { label: 'Quartz & Hybrid', colorHex: '#34D399' },
  finishing: { label: 'Finishing', colorHex: '#AB70B6' },
}

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  // Mechanics (14)
  {
    id: 'mainspring',
    term: 'Mainspring',
    category: 'mechanics',
    shortDef: 'A tightly coiled flat ribbon of tempered spring alloy that stores all mechanical energy inside a watch.',
    analogy: 'Works like pulling back a wind-up toy key—the tighter it winds, the longer it runs.',
    relatedLessonId: 'wm_power_winding',
  },
  {
    id: 'barrel',
    term: 'Mainspring Barrel',
    category: 'mechanics',
    shortDef: 'A round toothed drum housing the coiled mainspring, whose outer gear teeth drive the going train.',
    analogy: 'A rotating water reservoir with gear teeth cut around its outer rim.',
    relatedLessonId: 'wm_power_winding',
  },
  {
    id: 'power_reserve',
    term: 'Power Reserve',
    category: 'mechanics',
    shortDef: 'Total operating hours a fully wound watch keeps running before its mainspring relaxes completely.',
    analogy: 'Fuel reservoir capacity—typical single barrels run ~38–72 hours; twin/long barrels stretch past 160 hours.',
    relatedLessonId: 'wm_power_winding',
  },
  {
    id: 'gear_train',
    term: 'Gear Train',
    category: 'mechanics',
    shortDef: 'A chain of toothed wheels and smaller pinions multiplying slow barrel turns (~1:4,000+) into fast escapement pulses.',
    analogy: 'A multi-speed bicycle drivetrain geared up so one slow pedal turn spins the rear wheel dozens of times.',
    relatedLessonId: 'wm_gear_train',
  },
  {
    id: 'motion_work',
    term: 'Motion Work',
    category: 'mechanics',
    shortDef: 'Dial-side reduction gears stepping the 1 rev/hour minute pipe down cleanly 12:1 to drive the hour hand.',
    analogy: 'A miniature 12-to-1 gearbox tucked directly behind the dial.',
    relatedLessonId: 'wm_gear_train',
  },
  {
    id: 'escapement',
    term: 'Escapement',
    category: 'mechanics',
    shortDef: 'The locking and impulse gatekeeper that releases stored mainspring torque one tiny metered beat at a time.',
    analogy: 'Without the escapement, the mainspring would violently spin dry in a few noisy seconds.',
    relatedLessonId: 'wm_escapement_beats',
  },
  {
    id: 'pallet_fork',
    term: 'Pallet Fork',
    category: 'mechanics',
    shortDef: 'The Y-shaped rocking lever with two ruby stones that alternately catches and nudges the escape wheel teeth.',
    analogy: 'A rhythmic seesaw catching one tooth, rocking ~11°, and giving a push to keep the balance wheel moving.',
    relatedLessonId: 'wm_escapement_beats',
  },
  {
    id: 'balance_wheel',
    term: 'Balance Wheel',
    category: 'mechanics',
    shortDef: 'The swinging heavy flywheel oscillating back and forth at a fixed beat frequency to divide time equally.',
    analogy: 'A tiny rotary pendulum that ignores gravity changes far better than a grandfather clock swing.',
    relatedLessonId: 'wm_escapement_beats',
  },
  {
    id: 'hairspring',
    term: 'Hairspring',
    category: 'mechanics',
    shortDef: 'A hair-thin spiral spring anchored to the balance wheel that winds and unwinds smoothly on every beat.',
    analogy: 'Acts like the restoring spring on a playground swing, pulling the wheel reliably back to center.',
    relatedLessonId: 'wm_escapement_beats',
  },
  {
    id: 'overcoil',
    term: 'Raised Overcoil',
    category: 'mechanics',
    shortDef: 'An outer terminal turn of the hairspring bent gently upward above the flat spiral so it expands symmetrically.',
    analogy: 'Prevents the spring from pushing sideways on its pivot like an off-center garden hose.',
    relatedLessonId: 'wm_three_architectures',
  },
  {
    id: 'jewel_bearing',
    term: 'Synthetic Ruby Jewel',
    category: 'mechanics',
    shortDef: 'Hard, glass-smooth synthetic corundum bearings holding hardened steel gear pivots with minimal wear and friction.',
    analogy: 'Microscopic sapphire skate rinks that outlast plain brass holes by decades.',
    relatedLessonId: 'wm_jewels_oiling_finish',
  },
  {
    id: 'rotor',
    term: 'Automatic Winding Rotor',
    category: 'mechanics',
    shortDef: 'A weighted half-disc on central ball bearings that swings with wrist movement to wind the mainspring automatically.',
    analogy: 'A tiny weighted half-moon swinging freely inside the case whenever you walk or gesture.',
    relatedLessonId: 'wm_power_winding',
  },
  {
    id: 'keyless_works',
    term: 'Keyless Works',
    category: 'mechanics',
    shortDef: 'The sliding clutch levers inside the case switched by pulling the crown out to Position 0 (Wind/Run), 1 (Date), or 2 (Set Hands).',
    analogy: 'A car gearshift attached to the winding crown stem.',
    relatedLessonId: 'wm_power_winding',
  },
  {
    id: 'tourbillon',
    term: 'Flying Tourbillon',
    category: 'mechanics',
    shortDef: 'A rotating cage carrying the entire escapement and balance wheel (~1 rev/min) to average vertical gravity errors.',
    analogy: 'Putting the watch’s beating heart on a tiny 60-second merry-go-round.',
    relatedLessonId: 'wm_jewels_oiling_finish',
  },

  // Design & Sizing (10)
  {
    id: 'case_diameter',
    term: 'Case Diameter',
    category: 'design',
    shortDef: 'The horizontal width of the outer watch case body measured across 9-to-3 o’clock excluding the crown.',
    analogy: 'Typically ranges ~36 mm for slim dress watches up to 41+ mm for sports divers.',
    relatedLessonId: 'ds_wrist_fit',
  },
  {
    id: 'lug_to_lug',
    term: 'Lug-to-Lug Span',
    category: 'design',
    shortDef: 'The vertical tip-to-tip distance from the top strap lugs down to the bottom lugs.',
    analogy: 'Decides whether a watch sits cleanly inside your flat wrist top or overhangs the edges.',
    relatedLessonId: 'ds_wrist_fit',
  },
  {
    id: 'case_thickness',
    term: 'Case Thickness',
    category: 'design',
    shortDef: 'Total vertical height from the bottom caseback up to the top sapphire crystal surface.',
    analogy: 'Must exceed movement height + dial + hand stack clearance so the seconds hand never scrapes glass.',
    relatedLessonId: 'ds_vertical_stack',
  },
  {
    id: 'lug_width',
    term: 'Lug Width',
    category: 'design',
    shortDef: 'The exact inner gap between the left and right strap horns where a spring bar and strap sit (e.g., 19, 20, or 22 mm).',
    analogy: 'Often roughly half the case diameter—a 40 mm case almost always pairs with a 20 mm strap.',
    relatedLessonId: 'ds_fit_math',
  },
  {
    id: 'dial_window',
    term: 'Dial Window & Diameter',
    category: 'design',
    shortDef: 'Both the physical dial plate diameter (e.g., 28.5 mm) and the visible opening framed by the case bezel.',
    analogy: 'Too small leaves gaps inside the case; too wide refuses to drop inside the mid-case wall.',
    relatedLessonId: 'ds_fit_math',
  },
  {
    id: 'hand_pinion_bore',
    term: 'Hand Pinion Bore Sizes',
    category: 'design',
    shortDef: 'Exact collet hole diameters in millimeters (e.g., ~1.50 / 0.89 / 0.21 mm auto vs ~1.20 / 0.70 mm slim quartz) gripping movement posts.',
    analogy: 'Like socket wrenches: even a 0.2 mm mismatch causes hands to split or spin loose.',
    relatedLessonId: 'ds_fit_math',
  },
  {
    id: 'rehaut',
    term: 'Rehaut',
    category: 'design',
    shortDef: 'The vertical or sloped inner wall framing the dial between its outer edge and the underside of the crystal.',
    analogy: 'The inner picture-frame liner keeping the minute and seconds hands from rubbing the bezel wall.',
    relatedLessonId: 'ds_anatomy',
  },
  {
    id: 'chapter_ring',
    term: 'Chapter Ring',
    category: 'design',
    shortDef: 'An optional angled ring seated inside the outer bezel wall bearing minute hashes or brushed metallic trim.',
    relatedLessonId: 'ds_anatomy',
  },
  {
    id: 'crown_stem',
    term: 'Crown & Stem',
    category: 'design',
    shortDef: 'The exterior knurled knob screwed onto a steel shaft entering the keyless clutch at the movement’s exact stem height.',
    analogy: 'If stem height doesn’t align with the case tube hole, the stem bends when tightened.',
    relatedLessonId: 'ds_fit_math',
  },
  {
    id: 'spacer_ring',
    term: 'Movement Spacer Ring',
    category: 'design',
    shortDef: 'A thin plastic or brass collar bridging any millimeter gap between a movement outer diameter and a wider case cavity.',
    relatedLessonId: 'ds_fit_math',
  },

  // Timing & Testing (6)
  {
    id: 'vph',
    term: 'VPH (Vibrations / Hour)',
    category: 'timing',
    shortDef: 'Total back-and-forth balance wheel ticks per hour: 21,600 vph = 3 Hz (6 ticks/sec); 28,800 vph = 4 Hz (8 ticks/sec).',
    analogy: 'Frames-per-second for a seconds hand: higher vph yields smoother gliding sweeps.',
    relatedLessonId: 'wm_escapement_beats',
  },
  {
    id: 'amplitude',
    term: 'Amplitude (°)',
    category: 'timing',
    shortDef: 'How many degrees the balance wheel rotates from center rest out to peak turnaround on each swing (healthy ~240°–300° flat).',
    analogy: 'How high a pendulum swings—low amplitude signals tired oil, friction, or a nearly empty mainspring.',
    relatedLessonId: 'wm_reading_timegrapher',
  },
  {
    id: 'beat_error',
    term: 'Beat Error (ms)',
    category: 'timing',
    shortDef: 'Milliseconds of asymmetry between alternating "tick" and "tock" swings (healthy target: ≤ 0.4 ms).',
    analogy: 'Hearing a steady "tick-tock-tick-tock" versus an uneven limp "tick..tock—tick..tock".',
    relatedLessonId: 'wm_reading_timegrapher',
  },
  {
    id: 'lift_angle',
    term: 'Lift Angle (°)',
    category: 'timing',
    shortDef: 'Calibration angle (~50°–52°) entered into a Timegrapher matching how long the balance wheel receives impulse from the fork.',
    analogy: 'A stethoscope calibration dial: altering Lift Angle changes *only* displayed Amplitude, never Rate or Beat Error.',
    relatedLessonId: 'wm_reading_timegrapher',
  },
  {
    id: 'isochronism',
    term: 'Isochronism',
    category: 'timing',
    shortDef: 'How consistently a watch holds the same daily rate regardless of whether the mainspring is 100% full or near 20% empty.',
    relatedLessonId: 'wm_reading_timegrapher',
  },
  {
    id: 'rate_drift',
    term: 'Rate (s/d)',
    category: 'timing',
    shortDef: 'Daily timing error in seconds per day: +5 s/d gains five seconds every 24 hours; -5 s/d loses five seconds.',
    relatedLessonId: 'wm_reading_timegrapher',
  },

  // Quartz & Hybrid (4)
  {
    id: 'quartz_crystal',
    term: '32,768 Hz Quartz Crystal',
    category: 'electronic',
    shortDef: 'A tiny vibrating piezoelectric tuning-fork inside a silver canister divided 15 times (2¹⁵) down to exactly 1 pulse/sec.',
    analogy: 'Uses a hyper-stable crystal metronome vibrating 32,768 times every second for ~±15 s/month stability.',
    relatedLessonId: 'wm_three_architectures',
  },
  {
    id: 'lavet_stepper',
    term: 'Notched 1 Hz Stepper Motor',
    category: 'electronic',
    shortDef: 'A compact single-coil electromagnet and asymmetrically notched iron stator rotating a 2-pole magnet 180° per second.',
    analogy: 'Locks cleanly in place between short ~4 ms pulses so battery cells last 3–5 years.',
    relatedLessonId: 'wm_three_architectures',
  },
  {
    id: 'em_glide',
    term: 'EM-Glide Drive',
    category: 'electronic',
    shortDef: 'Combines a ~72 h mechanical mainspring with a silent one-way 8 rps Glide Wheel braked electromagnetically by a quartz IC (~25 nW).',
    analogy: 'A bicycle coasting silently downhill while magnetic eddy braking locks it cleanly to crystal speed—0 dB, zero ticks.',
    relatedLessonId: 'wm_three_architectures',
  },
  {
    id: 'heart_cam',
    term: 'Heart-Shaped Reset Cam',
    category: 'electronic',
    shortDef: 'Hardened heart-lobed cam underneath chronograph hands that snaps straight to 12 o’clock (<0.02 s) when struck by a hammer.',
    analogy: 'Pressing the flat hammer against the pointed heart lobe forces the cam to spin back to zero instantly.',
    relatedLessonId: 'wm_three_architectures',
  },

  // Finishing (3)
  {
    id: 'perlage',
    term: 'Perlage (Circular Graining)',
    category: 'finishing',
    shortDef: 'Overlapping tiny circular brushed swirls machined across baseplates to trap stray dust and catch soft light.',
    relatedLessonId: 'wm_jewels_oiling_finish',
  },
  {
    id: 'geneva_stripes',
    term: 'Ribbed Bridge Striping',
    category: 'finishing',
    shortDef: 'Parallel brushed sheen bands across upper movement bridges creating rich alternating light reflections.',
    relatedLessonId: 'wm_jewels_oiling_finish',
  },
  {
    id: 'blued_screw',
    term: 'Heat-Blued Screw',
    category: 'finishing',
    shortDef: 'Polished steel bridge screws heated cleanly to ~290°C until a thin protective cornflower-blue oxide layer forms.',
    relatedLessonId: 'wm_jewels_oiling_finish',
  },
]

export function findGlossaryEntry(id: string): GlossaryEntry {
  return GLOSSARY_ENTRIES.find((g) => g.id === id) ?? GLOSSARY_ENTRIES[0]
}
