/**
 * Comprehensive Reference Content for `Guide -> Node Guide`.
 *
 * All node `kind` IDs, port IDs (`inputs` / `outputs`), and config values match
 * `src/types/nodeGraph.ts` and `src/data/nodeTemplates.ts` verbatim.
 */

import type { NodeCategory, NodeKind } from '../types/nodeGraph'

export interface NodeGuideEntry {
  kind: NodeKind
  title: string
  category: NodeCategory
  purpose: string
  inputsLabel: string
  outputsLabel: string
  controlsSummary: string
  pairingTip: string
}

export const NODE_GUIDE_ENTRIES: NodeGuideEntry[] = [
  {
    kind: 'mainspring_barrel',
    title: 'Mainspring Barrel',
    category: 'power',
    purpose: 'Mechanical energy drum supplying continuous rotation & reserve capacity to gear stages.',
    inputsLabel: 'windIn (accepts rotation from Winding Rotor — optional for manual-wind builds)',
    outputsLabel: 'torqueOut (torque)',
    controlsSummary: 'Count (1 Single / 2 Twin Series), Reserve (36–160 h), Barrel Ø (10.2–12.8 mm), Finish (steel | rose_gold).',
    pairingTip: 'Two twin barrels raise estimated calibre diameter (~29.4 mm)—pair with a ≥41 mm or wide atelier case.',
  },
  {
    kind: 'coin_battery',
    title: 'Coin Battery Cell',
    category: 'power',
    purpose: '1.55 V silver-oxide energy source driving electronic quartz steppers and hybrid chronograph clutches.',
    inputsLabel: 'None (root source)',
    outputsLabel: 'electricOut (electric)',
    controlsSummary: 'Chemistry (silver_oxide), Life (3 | 5 yr).',
    pairingTip: 'Cannot feed mechanical Gear Stages or Escapements—wire electricOut strictly to Quartz IC & Stepper or Hybrid Chrono Deck.',
  },
  {
    kind: 'winding_rotor',
    title: 'Winding Rotor',
    category: 'drive',
    purpose: 'Converts wrist motion into clockwise mainspring wind through pawl levers or twin reversing wheels.',
    inputsLabel: 'None (root drive)',
    outputsLabel: 'windOut (rotation)',
    controlsSummary: 'Style (stamped | skeleton_22k | offcenter_guilloche), Reversing Type (twin_pawl | red_reversers).',
    pairingTip: 'Wire windOut into Mainspring Barrel windIn; omit Rotor cleanly to create a classic manual-wind calibre.',
  },
  {
    kind: 'gear_stage',
    title: 'Gear Stage',
    category: 'drive',
    purpose: 'Meshes a brass/steel/rose-gold driver wheel against a pinion leaf count, multiplying RPM across 1–4 chained stages.',
    inputsLabel: 'driveIn (accepts torque from Barrel or rotation from an upstream Gear Stage)',
    outputsLabel: 'driveOut (rotation)',
    controlsSummary: 'Driver Teeth (24–96T), Pinion Teeth (6–16L), Material (brass | steel | rose_gold).',
    pairingTip: 'Keep cumulative train multiplication roughly between ~5:1 and ~4,800:1 for clean horological efficiency warnings.',
  },
  {
    kind: 'hybrid_chrono_deck',
    title: 'Hybrid Chrono Deck',
    category: 'drive',
    purpose: 'Mechanical steel heart-cam stopwatch module clocked electronically to snap sub-counters dead-zero in <0.02 s.',
    inputsLabel: 'powerIn (electric from Coin Battery) + trainIn (rotation from Gear Stage)',
    outputsLabel: 'chronoOut (chrono → Watch Output chronoIn)',
    controlsSummary: 'Pushers (start_stop_reset), Sub-Counters (2 | 3).',
    pairingTip: 'Wire BOTH Coin Battery electricOut AND at least one Gear Stage driveOut so the chrono deck compiles without warnings.',
  },
  {
    kind: 'mechanical_escapement',
    title: 'Mechanical Escapement',
    category: 'regulator',
    purpose: 'Gates geared rotation into timed impulses via 15T Swiss lever, Dual-Impulse 3-Tier, or Hollow-Lattice wheel.',
    inputsLabel: 'trainIn (rotation from final Gear Stage)',
    outputsLabel: 'pulseOut (timebase → Balance & Hairspring impulseIn)',
    controlsSummary: 'Type (lever_15t | dual_impulse_3tier | hollow_lattice), Bridge Colour (rhodium | blackened | rose_gold).',
    pairingTip: 'Always chain pulseOut into Balance & Hairspring—an escapement without a hairspring oscillator cannot regulate alone.',
  },
  {
    kind: 'balance_hairspring',
    title: 'Balance & Hairspring',
    category: 'regulator',
    purpose: 'Sets oscillating cadence (18,000–28,800 vph), hairspring metallurgy, and cock vs full traversing bridge.',
    inputsLabel: 'impulseIn (timebase from Mechanical Escapement)',
    outputsLabel: 'timebaseOut (timebase → Watch Output timebaseIn or Orbital Tourbillon)',
    controlsSummary: 'Beat Rate (18,000 | 21,600 | 25,200 | 28,800 vph), Hairspring (flat_steel | black_silicon | blue_overcoil), Bridge (single_cock | full_traversing).',
    pairingTip: 'Match bridge & spiral visuals cleanly, then click `Send to Test Lab →` to hear actual rate & beat cadence.',
  },
  {
    kind: 'em_glide_regulator',
    title: 'EM-Glide Regulator',
    category: 'regulator',
    purpose: 'Replaces ticking escapement & balance completely with a crystal-locked electromagnetic glide brake spinning silently at 8 rev/s (480 rpm — 0 ticks/bps).',
    inputsLabel: 'trainIn (rotation from final mechanical Gear Stage)',
    outputsLabel: 'timebaseOut (timebase → Watch Output timebaseIn)',
    controlsSummary: 'Brake Mode (silent_0db), Glide Speed (8 rev/s / 480 rpm — 0 ticks/bps).',
    pairingTip: 'Zero audio ticks are emitted when active—pair with Frosted Drift dials for a whisper-smooth showcase.',
  },
  {
    kind: 'quartz_ic_stepper',
    title: 'Quartz IC & Stepper',
    category: 'regulator',
    purpose: 'Divides 32,768 Hz quartz vibrations down into crisp 1 Hz deadbeat pulses or 5 bps chronograph sweeps.',
    inputsLabel: 'electricIn (electric from Coin Battery Cell)',
    outputsLabel: 'timebaseOut (timebase → Watch Output timebaseIn)',
    controlsSummary: 'Crystal (32,768 Hz), Step Mode (1hz_deadbeat | 5bps_chrono).',
    pairingTip: 'Skip Gear Stages if building a pure minimalist quartz core (like CB-Q10), or combine beside Hybrid Chrono Deck.',
  },
  {
    kind: 'orbital_tourbillon_cage',
    title: 'Orbital Tourbillon Cage',
    category: 'regulator',
    purpose: 'Mounts the oscillating timebase inside a rotating 60-second satellite cage carrying globe & diamond counterweight arms.',
    inputsLabel: 'timebaseIn (timebase from Balance & Hairspring)',
    outputsLabel: 'timebaseOut (timebase → Watch Output timebaseIn)',
    controlsSummary: 'Cage Period (60 s), Satellites (off | globe_crystal).',
    pairingTip: 'Tall vertical orbital stacks add ~4.2 mm height—always pair `orbital_tourbillon_cage` with `case_observatory_47` (`Case Silhouette`)!',
  },
  {
    kind: 'case_silhouette',
    title: 'Case Silhouette',
    category: 'exterior',
    purpose: 'Sets outer watch housing dimensions, metal finish, internal cavity limits, and dial aperture shape.',
    inputsLabel: 'None',
    outputsLabel: 'exteriorOut (exterior → Watch Output caseIn)',
    controlsSummary: 'Case ID (Dress 36 | Ultra-Thin 38 | Field 40 | Wave Diver 41 | Observatory 47 | Brancard 25/28), Finish.',
    pairingTip: 'If Watch Output flags an overflow or cavity error, either drop barrel count/tourbillon height or step up to a deeper case.',
  },
  {
    kind: 'dial_and_hands',
    title: 'Dial & Hands',
    category: 'exterior',
    purpose: 'Declares dial surface finish, index typography, hand silhouette, metal/lume finish, and sweep seconds toggle.',
    inputsLabel: 'None',
    outputsLabel: 'exteriorOut (exterior → Watch Output dialIn)',
    controlsSummary: 'Dial Texture, Index Style (baton | roman | arabic | sterile), Hand Shape & Finish, Seconds Hand toggle.',
    pairingTip: 'Wire strictly into `dialIn` on Watch Output—wiring a Dial node into `caseIn` flags a clear socket slot error.',
  },
  {
    kind: 'watch_output',
    title: 'Watch Output (Calibre Compiler)',
    category: 'output',
    purpose: 'Final sink compiling power flow, train RPMs, dimensional envelope fit, live watch preview, and Test Lab blueprint.',
    inputsLabel: 'timebaseIn (timebase — required) · chronoIn (chrono — optional) · caseIn (case) · dialIn (dial)',
    outputsLabel: 'Compiles Blueprint → Live Watch Preview & Test Lab',
    controlsSummary: 'Blueprint Label (custom name shown in header pill & Test Lab Certificate).',
    pairingTip: 'Must stay present cleanly on canvas (`status !== "error"`) to unlock the `Send to Test Lab →` export button.',
  },
]

export const NODE_SCRATCH_STEPS = [
  {
    step: '01',
    title: 'Start with an Energy Source',
    detail: 'Drop `Mainspring Barrel` for mechanical/EM-Glide watches (optionally driven by `Winding Rotor` → `windIn`), OR drop `Coin Battery Cell` for Quartz/Hybrid designs.',
  },
  {
    step: '02',
    title: 'Build the Going Train (`Gear Stage`s)',
    detail: 'Connect `Mainspring Barrel.torqueOut` → `Gear Stage.driveIn`, then chain 1–3 stages (`driveOut → driveIn`). Watch cumulative gear ratio multiply live inside each node footer.',
  },
  {
    step: '03',
    title: 'Attach a Compatible Regulator / Timebase',
    detail: 'Route mechanical `driveOut` into either `Mechanical Escapement` → `Balance & Hairspring` (plus optional `Orbital Tourbillon`) OR directly into `EM-Glide Regulator`. Electronic tracks feed `Coin Battery.electricOut` → `Quartz IC & Stepper`.',
  },
  {
    step: '04',
    title: 'Optional: Add a Hybrid Chronograph Deck',
    detail: 'Pair `Coin Battery.electricOut` → `Hybrid Chrono Deck.powerIn` AND a `Gear Stage.driveOut` → `trainIn`, then wire `chronoOut` into `Watch Output.chronoIn`.',
  },
  {
    step: '05',
    title: 'Wire `Watch Output` & Exterior Nodes',
    detail: 'Connect `timebaseOut` → `Watch Output.timebaseIn`, `Case Silhouette.exteriorOut` → `caseIn`, and `Dial & Hands.exteriorOut` → `dialIn`.',
  },
  {
    step: '06',
    title: 'Test Fits Live in Nodes / Focus View',
    detail: 'Use Auto-Arrange & Fit View, scrub Explode on the live preview viewport, and watch animated signal dots pulse along every compiled cable.',
  },
  {
    step: '07',
    title: 'Edit JSON Directly or Send to `Test Lab`',
    detail: 'Edit movement recipes live in `Nodes + Code` / `Code + Preview`, download editable `.json` files via Export, or hit `Send to Test Lab →` for Timegrapher & 1:1 Wrist Fit!',
  },
]

export const JSON_BLUEPRINT_SCHEMA_EXAMPLE = `{
  "version": 1,
  "templateId": "my_custom_calibre",
  "nodes": [
    {
      "id": "barrel_1",
      "kind": "mainspring_barrel",
      "position": { "x": 120, "y": 40 },
      "config": { "count": 1, "reserveHours": 48, "barrelDiameterMm": 10.8, "finish": "steel" }
    }
    // ... gear_stage, mechanical_escapement, balance_hairspring, case_silhouette, dial_and_hands, watch_output
  ],
  "edges": [
    {
      "id": "e_barrel_1_torqueOut__gear_1_driveIn",
      "sourceNodeId": "barrel_1",
      "sourcePortId": "torqueOut",
      "targetNodeId": "gear_1",
      "targetPortId": "driveIn"
    }
  ]
}`

export const JSON_TROUBLESHOOTING_TABLE = [
  {
    symptom: 'Invalid JSON syntax (near line X)',
    cause: 'Trailing comma after the last item in a JSON array/object, single quotes instead of `"`, or missing bracket.',
    fix: 'Keep standard double quotes everywhere and remove trailing commas—your existing canvas graph stays safe until valid JSON loads.',
  },
  {
    symptom: 'Missing required "nodes" or "edges" arrays',
    cause: 'Accidentally imported a Build Certificate `.json` instead of a Node Builder recipe, or edited away `"edges": []`.',
    fix: 'Ensure top-level JSON contains `"version": 1`, `"nodes": [...]`, and `"edges": [...]`.',
  },
  {
    symptom: 'Node uses unknown kind "..."',
    cause: 'Misspelled node type name (for instance using spaces or uppercase instead of snake_case like `"mainspring_barrel"`).',
    fix: 'Check exact snake_case names listed in the 13-Node Reference Directory above.',
  },
  {
    symptom: 'Must contain a "watch_output" sink node',
    cause: 'Deleted or omitted the final `"kind": "watch_output"` node in your hand-edited array.',
    fix: 'Keep at least one `"watch_output"` node so the compiler knows where timebase/case/dial converge.',
  },
  {
    symptom: 'Incompatible Socket Link (Red Dashed Wire)',
    cause: 'Connected mismatched colours (e.g., emerald `electricOut` wired into amber `driveIn`) or crossed `caseIn` / `dialIn`.',
    fix: 'Check matching wire colours in `edges[]` or click the red wire in canvas to reconnect properly.',
  },
  {
    symptom: 'Case Cavity / Vertical Stack Overflow',
    cause: 'Tall components (like `orbital_tourbillon_cage` or twin barrels) exceed the selected `Case Silhouette` inner pocket or ceiling.',
    fix: 'Swap `caseId` (e.g. `case_wave_diver_41` or `case_observatory_47`) or trim stack height.',
  },
]
