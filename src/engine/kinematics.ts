/**
 * Pure deterministic horological kinematics engine for WatchLab (NH35 baseline).
 *
 * Standing rules:
 * - Zero React, zero Three.js, and zero rigid-body physics imports.
 * - All gear, pallet fork, balance wheel, mainspring, and hand angles derive
 *   deterministically from the master clock `phase` (watch-time seconds at 1x)
 *   and representative gear-train ratios anchored to Caliber NH35 / NH35A.
 */

import type { CaliberEngineType } from '../data/calibers'

export type BeatRateVph = 21600 | 25200 | 28800
export type CrownPosition = 0 | 1 | 2
export type BeatPolarity = 'tick' | 'tock'

export interface GearTrainSpec {
  readonly ratiosAreRepresentative: true
  readonly escapeWheelTeeth: number
  readonly fourthWheelTeeth: number
  readonly escapePinionLeaves: number
  readonly thirdWheelTeeth: number
  readonly fourthPinionLeaves: number
  readonly centerWheelTeeth: number
  readonly thirdPinionLeaves: number
  readonly barrelTeeth: number
  readonly centerPinionLeaves: number
  readonly cannonPinionTeeth: number
  readonly minuteWheelTeeth: number
  readonly minutePinionTeeth: number
  readonly hourWheelTeeth: number
  readonly nominalPowerReserveHours: number
  readonly usefulBarrelTurns: number
  readonly referenceLiftAngleDeg: number
  readonly palletThrowDeg: number
}

/**
 * Representative kinematic tooth counts aligned with docs/CALIBER_NH35.json.
 * Note: Barrel-to-center (6:1, ~6.83 turns for ~41h) and train counts are
 * mathematically consistent representative NH35 ratios for simulation clarity.
 */
export const NH35_TRAIN_SPEC: GearTrainSpec = {
  ratiosAreRepresentative: true,
  escapeWheelTeeth: 15,
  fourthWheelTeeth: 84,
  escapePinionLeaves: 7,
  thirdWheelTeeth: 60,
  fourthPinionLeaves: 8,
  centerWheelTeeth: 64,
  thirdPinionLeaves: 8,
  barrelTeeth: 72,
  centerPinionLeaves: 12,
  cannonPinionTeeth: 12,
  minuteWheelTeeth: 36,
  minutePinionTeeth: 10,
  hourWheelTeeth: 40,
  nominalPowerReserveHours: 41,
  usefulBarrelTurns: 41 / 6, // ~6.833 useful turns
  referenceLiftAngleDeg: 52,
  palletThrowDeg: 5.5,
}

export interface KinematicsInput {
  phase: number
  powerReservePct: number
  beatRateVph: BeatRateVph
  crownPosition: CrownPosition
  isPlaying: boolean
  speedMultiplier: number
  manualCrownAngleRad: number
  steppedEscapement?: boolean
  rotorAngleRad?: number
  /** Optional simulated max balance amplitude (deg) from assembly/oiling health */
  amplitudeOverrideDeg?: number
  /** Optional nominal power reserve in hours (41h NH35, 60h Omega, 70h Rolex/JLC, 72h 9R65, 160h FPJ) */
  powerReserveHours?: number
  engineType?: CaliberEngineType
  chronoRunning?: boolean
  chronoElapsedSeconds?: number
  /** Seconds since last mechanical Reset hammer snap (0..0.4s animates hammer strike) */
  chronoResetAgeSec?: number
}

export interface PhaseAdvanceResult {
  phase: number
  powerReservePct: number
  beatCount: number
  isNewBeat: boolean
  beatPolarity: BeatPolarity
}

export interface GearPose {
  /** Whether the escapement is actively oscillating */
  isOscillating: boolean
  /** Current beat frequency in Hz (3 Hz for 21,600 vph, 4 Hz for 28,800 vph) */
  frequencyHz: number
  /** Current beats per second (6 bps or 8 bps) */
  beatsPerSecond: number
  /** Effective fourth-to-escape ratio (12:1 at 3 Hz, 16:1 at 4 Hz with 15T escape wheel) */
  fourthToEscapeRatio: number
  /** Current balance wheel oscillation amplitude in degrees */
  balanceAmplitudeDeg: number
  /** Current balance wheel angle in radians (relative to resting center 0) */
  balanceWheelAngleRad: number
  /** Hairspring radial breathing scale factor (around 1.0) */
  hairspringScale: number
  /** Pallet fork angle in radians (-5.5 deg .. +5.5 deg) */
  palletForkAngleRad: number
  /** Escape wheel rotation in radians (dial-side CCW = movement-side CW -> negative) */
  escapeWheelAngleRad: number
  /** Fourth wheel / seconds hand rotation in radians (positive = dial-side CW) */
  fourthWheelAngleRad: number
  /** Third wheel rotation in radians */
  thirdWheelAngleRad: number
  /** Center wheel / minute hand rotation in radians */
  centerWheelAngleRad: number
  /** Minute wheel intermediate motion-work rotation in radians */
  minuteWheelAngleRad: number
  /** Hour wheel / hour hand rotation in radians */
  hourWheelAngleRad: number
  /** Mainspring barrel rotation in radians */
  barrelAngleRad: number
  /** Secondary series-coupled barrel rotation (Omega 8900) */
  barrel2AngleRad: number
  /** Twin crimson reversing wheels driven by rotor motion (Rolex 3235) */
  reversingWheel1AngleRad: number
  reversingWheel2AngleRad: number
  /** Jacob & Co. JCAM11 orbital tourbillon & differential satellite angles */
  orbitalCarrierAngleRad: number
  tourbillonCageAngleRad: number
  globeSpinAngleRad: number
  differentialDialCounterAngleRad: number
  /** Ratchet wheel angle (turns during manual/rotor winding) */
  ratchetAngleRad: number
  /** Click pawl deflection angle in radians during winding */
  clickAngleRad: number
  /** Mainspring coil tightness normalized [0..1] */
  mainspringTension: number
  /** Automatic oscillating rotor angle in radians */
  rotorAngleRad: number
  /** Quartz 1 Hz Lavet stepper motor (flips 180 deg every second) & PCB coil pulse */
  lavetStepperAngleRad: number
  quartzPulseWave: number
  quartzSecondsAngleRad: number
  /** Grand Seiko 9R65 unidirectional 8 rps Glide Wheel */
  glideWheelAngleRad: number
  glideWheelRpm: number
  /** Seiko Meca-Quartz VK63 chronograph state */
  chronoSecondsAngleRad: number
  chronoMinutesAngleRad: number
  chronoLeverAngleRad: number
  resetHammerAngleRad: number
  /** Current beat index and fractional progress [0..1) within beat */
  beatIndex: number
  beatFraction: number
  beatPolarity: BeatPolarity
  /** Instantaneous component speeds (RPM, dial-side magnitude) for inspector readout */
  rpm: {
    barrel: number
    center: number
    third: number
    fourth: number
    escape: number
  }
}

const TWO_PI = Math.PI * 2
const DEG_TO_RAD = Math.PI / 180

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}

export function getBeatsPerSecond(beatRateVph: BeatRateVph): number {
  if (beatRateVph === 28800) return 8
  if (beatRateVph === 25200) return 7
  return 6
}

export function getFrequencyHz(beatRateVph: BeatRateVph): number {
  if (beatRateVph === 28800) return 4
  if (beatRateVph === 25200) return 3.5
  return 3
}

/**
 * Computes balance wheel amplitude in degrees from remaining power reserve.
 * Scales smoothly from ~270 deg at 100% wind down to ~160 deg near empty,
 * and drops to 0 deg when power reserve = 0% or crown is hacked (Position 2).
 */
export function computeBalanceAmplitudeDeg(
  powerReservePct: number,
  crownPosition: CrownPosition,
  maxAmplitudeDeg = 270,
): number {
  if (crownPosition === 2 || powerReservePct <= 0.001 || maxAmplitudeDeg <= 0) {
    return 0
  }
  const normalized = clamp(powerReservePct / 100, 0, 1)
  const scale = clamp(maxAmplitudeDeg / 270, 0.25, 1.15)
  return (160 + 110 * Math.pow(normalized, 0.72)) * scale
}

/**
 * Advances the master watch clock `phase` deterministically and tracks beat crossings
 * and mainspring power-reserve discharge (~41 hours nominal at 1x real time).
 */
export function advancePhase(
  state: Pick<
    KinematicsInput,
    | 'phase'
    | 'powerReservePct'
    | 'beatRateVph'
    | 'crownPosition'
    | 'isPlaying'
    | 'speedMultiplier'
    | 'powerReserveHours'
  >,
  deltaSeconds: number,
): PhaseAdvanceResult {
  const bps = getBeatsPerSecond(state.beatRateVph)
  const currentBeatIndex = Math.floor(state.phase * bps)
  const currentPolarity: BeatPolarity = Math.abs(currentBeatIndex % 2) === 0 ? 'tick' : 'tock'

  // Crown position 2 hacks (stops) the balance wheel & going train
  if (!state.isPlaying || state.crownPosition === 2 || state.powerReservePct <= 0) {
    return {
      phase: state.phase,
      powerReservePct: Math.max(0, state.powerReservePct),
      beatCount: currentBeatIndex,
      isNewBeat: false,
      beatPolarity: currentPolarity,
    }
  }

  const dtWatch = deltaSeconds * state.speedMultiplier
  const nextPhase = state.phase + dtWatch

  // Discharge power reserve over caliber nominal reserve hours
  const nominalHours = state.powerReserveHours ?? NH35_TRAIN_SPEC.nominalPowerReserveHours
  const reserveDrainPct =
    dtWatch > 0
      ? (dtWatch / (nominalHours * 3600)) * 100
      : 0
  const nextPowerReservePct = clamp(state.powerReservePct - reserveDrainPct, 0, 100)

  const nextBeatIndex = Math.floor(nextPhase * bps)
  const isNewBeat = nextBeatIndex !== currentBeatIndex
  const beatPolarity: BeatPolarity = Math.abs(nextBeatIndex % 2) === 0 ? 'tick' : 'tock'

  return {
    phase: nextPhase,
    powerReservePct: nextPowerReservePct,
    beatCount: nextBeatIndex,
    isNewBeat,
    beatPolarity,
  }
}

/**
 * Steps cleanly forward to the next Tick or Tock resting position after an impulse.
 * Landing at beat + 0.5 places the balance wheel at peak amplitude so each single step
 * visibly completes a full 12-degree escape wheel step and pallet fork banking flip.
 */
export function stepOneBeat(
  state: Pick<
    KinematicsInput,
    'phase' | 'powerReservePct' | 'beatRateVph' | 'crownPosition'
  >,
  targetPolarity?: BeatPolarity,
): PhaseAdvanceResult {
  const bps = getBeatsPerSecond(state.beatRateVph)
  const currentBeat = Math.floor(state.phase * bps)

  if (state.crownPosition === 2 || state.powerReservePct <= 0) {
    return {
      phase: state.phase,
      powerReservePct: Math.max(0, state.powerReservePct),
      beatCount: currentBeat,
      isNewBeat: false,
      beatPolarity: Math.abs(currentBeat % 2) === 0 ? 'tick' : 'tock',
    }
  }

  let nextBeat = currentBeat + 1
  if (targetPolarity) {
    const desiredMod = targetPolarity === 'tick' ? 0 : 1
    if (Math.abs(nextBeat % 2) !== desiredMod) {
      nextBeat += 1
    }
  }

  // Land slightly past impulse completion (0.35 of the beat) so fork is on banking pin
  const nextPhase = (nextBeat + 0.35) / bps
  const beatPolarity: BeatPolarity = Math.abs(nextBeat % 2) === 0 ? 'tick' : 'tock'
  const reserveDrainPct =
    ((nextPhase - state.phase) / (NH35_TRAIN_SPEC.nominalPowerReserveHours * 3600)) * 100

  return {
    phase: nextPhase,
    powerReservePct: clamp(state.powerReservePct - Math.max(0, reserveDrainPct), 0, 100),
    beatCount: nextBeat,
    isNewBeat: true,
    beatPolarity,
  }
}

/**
 * Computes exact deterministic rotations (in radians) for every gear, arbor,
 * escapement component, mainspring coil, and watch hand from `phase`.
 *
 * Sign convention (Three.js right-handed +Y up, dial facing -Y):
 * +rotation.y is clockwise when looking at the dial (-Y), and counter-clockwise
 * when looking down onto the movement side (+Y).
 */
export function computeGearPose(input: KinematicsInput): GearPose {
  const bps = getBeatsPerSecond(input.beatRateVph)
  const frequencyHz = getFrequencyHz(input.beatRateVph)
  const fourthToEscapeRatio =
    input.beatRateVph === 28800 ? 16 : input.beatRateVph === 25200 ? 14 : 12
  const isOscillating = input.crownPosition !== 2 && input.powerReservePct > 0.001

  const amplitudeDeg = computeBalanceAmplitudeDeg(
    input.powerReservePct,
    input.crownPosition,
    input.amplitudeOverrideDeg ?? 270,
  )
  const amplitudeRad = amplitudeDeg * DEG_TO_RAD

  const beatProgress = input.phase * bps
  const beatIndex = Math.floor(beatProgress)
  const beatFraction = beatProgress - beatIndex
  const beatPolarity: BeatPolarity = Math.abs(beatIndex % 2) === 0 ? 'tick' : 'tock'

  // Balance wheel sinusoidal swing: passes 0 rad right at each integer beat crossing.
  const balanceSin = isOscillating ? Math.sin(Math.PI * beatProgress) : 0
  const balanceWheelAngleRad = amplitudeRad * balanceSin
  const hairspringScale = 1 + 0.065 * balanceSin

  // Pallet fork rocks between -5.5° and +5.5° across the |balanceAngle| < 26° impulse zone.
  const halfLiftRad = (NH35_TRAIN_SPEC.referenceLiftAngleDeg * 0.5) * DEG_TO_RAD
  const palletThrowRad = NH35_TRAIN_SPEC.palletThrowDeg * DEG_TO_RAD

  // Continuous phase-locked pallet transition across each beat's unlock/impulse zone
  const impulseSpan = clamp(
    amplitudeRad > halfLiftRad
      ? Math.asin(halfLiftRad / amplitudeRad) / Math.PI
      : 0.14,
    0.04,
    0.16,
  )
  // Smooth transition centered slightly after beat crossing [0 .. impulseSpan * 2]
  const stepT = smoothstep(0, impulseSpan * 2.1, beatFraction)
  const useStepped =
    input.steppedEscapement !== false && input.speedMultiplier < 4 && isOscillating

  // Even beat (tick): balance swings - -> + so roller pin moves +Z -> -Z;
  // fork lever (-X) must flip +throw -> -throw so fork slot tracks the roller pin accurately.
  const forkDirection = Math.abs(beatIndex % 2) === 0 ? -1 : 1
  const palletForkAngleRad = isOscillating
    ? palletThrowRad * forkDirection * (-1 + 2 * stepT)
    : palletThrowRad

  // Escape wheel: 15 teeth -> 30 beats per revolution -> 12 deg (PI/15 rad) per beat
  const escapePerBeatRad = TWO_PI / (NH35_TRAIN_SPEC.escapeWheelTeeth * 2)
  const escapeBeatsAccum = useStepped ? beatIndex + stepT : beatProgress
  // Escape wheel turns opposite to fourth wheel (-1 sign)
  const escapeWheelAngleRad = -escapeBeatsAccum * escapePerBeatRad

  // Going train driven from continuous or stepped watch-time seconds.
  // In crown Position 2 (hacked), rotating the crown advances the minute/hour hands via clutch!
  const effectiveWatchSeconds =
    (useStepped
      ? escapeBeatsAccum / bps
      : input.phase) +
    (input.crownPosition === 2 ? input.manualCrownAngleRad * 60 : 0)

  // At 1x real time, fourth wheel turns 1 rev / 60s (2*PI / 60 rad/s)
  const trainSeconds = useStepped ? escapeBeatsAccum / bps : input.phase
  const quartzSecStep = Math.floor(input.phase)
  const quartzSecondsAngleRad = (quartzSecStep / 60) * TWO_PI
  const secFrac = input.phase - quartzSecStep
  const quartzPulseWave = secFrac < 0.22 ? Math.sin((secFrac / 0.22) * Math.PI) : 0
  const lavetStepperAngleRad = quartzSecStep * Math.PI

  // Grand Seiko Spring Drive 9R65 unidirectional 8 rps Glide Wheel & completely unstepped train
  const glideRunning =
    input.engineType === 'spring_drive' && input.crownPosition !== 2 && input.powerReservePct > 0.001
  const glideWheelAngleRad = glideRunning ? input.phase * 8 * TWO_PI : Math.floor(input.phase) * 0.2
  const glideWheelRpm = glideRunning && input.isPlaying ? 480 * input.speedMultiplier : 0

  // Meca-Quartz VK63 5 bps (1/5 s) stepped chrono sweep + hammer reset transient
  const chronoSec = input.chronoElapsedSeconds ?? 0
  const chronoSecondsAngleRad = (Math.floor(chronoSec * 5) / 5 / 60) * TWO_PI
  const chronoMinutesAngleRad = (chronoSec / 3600) * TWO_PI
  const chronoLeverAngleRad = input.chronoRunning ? 0.26 : 0
  const resetAge = input.chronoResetAgeSec ?? 99
  const resetHammerAngleRad =
    resetAge >= 0 && resetAge < 0.36
      ? Math.sin((resetAge / 0.36) * Math.PI) * 0.42
      : 0

  const isPureContinuous = input.engineType === 'spring_drive'
  const isPureQuartzTick = input.engineType === 'quartz' || input.engineType === 'meca_quartz'

  const fourthWheelAngleRad = isPureQuartzTick
    ? quartzSecondsAngleRad
    : isPureContinuous
      ? (input.phase / 60) * TWO_PI
      : (trainSeconds / 60) * TWO_PI // +CW dial side
  const thirdWheelAngleRad = -(fourthWheelAngleRad / 7.5) // 60T / 8T = 7.5:1
  const centerWheelAngleRad = (effectiveWatchSeconds / 3600) * TWO_PI // 1 rev / hr (+CW dial side)

  // Motion work: 12T cannon -> 36T minute wheel (3:1), 10T minute pinion -> 40T hour wheel (4:1)
  const minuteWheelAngleRad = -(centerWheelAngleRad / 3)
  const hourWheelAngleRad = centerWheelAngleRad / 12

  // Mainspring barrel turns slowly (1/6 of center wheel speed, opposite sign)
  // Plus ratchet wheel tracks manual/automatic winding torque angle
  const barrelAngleRad = -(
    ((trainSeconds / 3600) * TWO_PI) /
    (NH35_TRAIN_SPEC.barrelTeeth / NH35_TRAIN_SPEC.centerPinionLeaves)
  )
  const barrel2AngleRad = -barrelAngleRad
  const rotorAngle = input.rotorAngleRad ?? 0
  const reversingWheel1AngleRad = rotorAngle * 2.4 + trainSeconds * 0.04
  const reversingWheel2AngleRad = -rotorAngle * 2.4 - trainSeconds * 0.04

  // Astronomia Orbital Tourbillon kinematics (24s showcase carrier orbit, 60s cage spin, upright differential dial)
  const orbitalCarrierAngleRad = (trainSeconds / 24) * TWO_PI
  const tourbillonCageAngleRad = -(trainSeconds / 60) * TWO_PI
  const globeSpinAngleRad = (trainSeconds / 15) * TWO_PI
  const differentialDialCounterAngleRad = -orbitalCarrierAngleRad

  const windTurnsAngle = (input.powerReservePct / 100) * NH35_TRAIN_SPEC.usefulBarrelTurns * TWO_PI
  const ratchetAngleRad = barrelAngleRad - windTurnsAngle
  const clickWave = Math.abs(Math.sin(ratchetAngleRad * 18))
  const clickAngleRad = 0.08 * clickWave

  const speedScale =
    input.isPlaying && (isOscillating || isPureContinuous) ? input.speedMultiplier : 0

  return {
    isOscillating: isOscillating && !isPureContinuous && !isPureQuartzTick,
    frequencyHz: isPureContinuous ? 8 : isPureQuartzTick ? 1 : frequencyHz,
    beatsPerSecond: isPureContinuous ? 0 : isPureQuartzTick ? 1 : bps,
    fourthToEscapeRatio,
    balanceAmplitudeDeg: isPureContinuous || isPureQuartzTick ? 0 : amplitudeDeg,
    balanceWheelAngleRad: isPureContinuous || isPureQuartzTick ? 0 : balanceWheelAngleRad,
    hairspringScale: isPureContinuous || isPureQuartzTick ? 1 : hairspringScale,
    palletForkAngleRad: isPureContinuous || isPureQuartzTick ? 0 : palletForkAngleRad,
    escapeWheelAngleRad,
    fourthWheelAngleRad,
    thirdWheelAngleRad,
    centerWheelAngleRad,
    minuteWheelAngleRad,
    hourWheelAngleRad,
    barrelAngleRad,
    barrel2AngleRad,
    reversingWheel1AngleRad,
    reversingWheel2AngleRad,
    orbitalCarrierAngleRad,
    tourbillonCageAngleRad,
    globeSpinAngleRad,
    differentialDialCounterAngleRad,
    ratchetAngleRad,
    clickAngleRad,
    mainspringTension: clamp(input.powerReservePct / 100, 0, 1),
    rotorAngleRad: rotorAngle,
    lavetStepperAngleRad,
    quartzPulseWave,
    quartzSecondsAngleRad,
    glideWheelAngleRad,
    glideWheelRpm,
    chronoSecondsAngleRad,
    chronoMinutesAngleRad,
    chronoLeverAngleRad,
    resetHammerAngleRad,
    beatIndex,
    beatFraction,
    beatPolarity,
    rpm: {
      barrel: (1 / 360) * speedScale,
      center: (1 / 60) * speedScale,
      third: (8 / 60) * speedScale,
      fourth: 1 * speedScale,
      escape: fourthToEscapeRatio * speedScale,
    },
  }
}

/**
 * Computes exact meshing initial phase offset (radians around Three.js +Y) for a driven
 * gear at `drivenPos` meshing with a driver gear at `driverPos` so teeth interleave cleanly.
 */
export function computeMeshPhaseOffsetRad(
  driverTeeth: number,
  drivenTeeth: number,
  driverPos: readonly [number, number],
  drivenPos: readonly [number, number],
  driverBasePhaseRad = 0,
): number {
  const dx = drivenPos[0] - driverPos[0]
  const dz = drivenPos[1] - driverPos[1]
  const centerAngle = Math.atan2(dz, dx)
  return (
    (Math.PI -
      driverTeeth * (centerAngle + driverBasePhaseRad) -
      drivenTeeth * (centerAngle + Math.PI)) /
    drivenTeeth
  )
}
