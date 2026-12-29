/**
 * Procedural Web Audio API mechanical tick-tock synthesizer.
 *
 * Standing rules:
 * - Pure Web Audio API (no external MP3/WAV downloads).
 * - Muted by default until user enables sound (unlocks AudioContext on user gesture).
 * - Synthesizes distinct entry-pallet ("Tick", ~3.2 kHz) and exit-pallet ("Tock", ~2.6 kHz)
 *   escapement transients with metallic ring + damped impulse burst.
 */

import {
  findCaliber,
  type CaliberEngineType,
  type MasterCaliberId,
} from '../data/calibers'
import type { CustomWatchBlueprint } from '../types/nodeGraph'
import {
  clamp,
  computeBalanceAmplitudeDeg,
  type BeatPolarity,
  type BeatRateVph,
  type CrownPosition,
} from './kinematics'

export interface AudioTriggerContext {
  soundEnabled: boolean
  isPlaying: boolean
  powerReservePct: number
  speedMultiplier: number
  crownPosition: CrownPosition
  beatRateVph: BeatRateVph
}

class MechanicalTickAudioEngine {
  private ctx: AudioContext | null = null
  private noiseBuffer: AudioBuffer | null = null
  private masterGain: GainNode | null = null

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext
    if (!AudioCtx) return null

    if (!this.ctx) {
      this.ctx = new AudioCtx()
      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.value = 0.55
      this.masterGain.connect(this.ctx.destination)
      this.noiseBuffer = this.buildShortImpulseNoiseBuffer(this.ctx)
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    return this.ctx
  }

  private buildShortImpulseNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * 0.025))
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i += 1) {
      const env = Math.exp(-i / (ctx.sampleRate * 0.0028))
      data[i] = (Math.random() * 2 - 1) * env
    }
    return buffer
  }

  /**
   * Explicitly called inside a user click/toggle handler so browser autoplay
   * policies unlock cleanly.
   */
  public unlock(): void {
    this.ensureContext()
  }

  /**
   * Evaluates silence rules for continuous playback:
   * silenced when muted, paused, empty mainspring, slow-mo < 0.25x, or crown hacked (Pos 2).
   */
  public shouldPlayContinuousBeat(context: AudioTriggerContext): boolean {
    if (!context.soundEnabled) return false
    if (!context.isPlaying) return false
    if (context.powerReservePct <= 0) return false
    if (context.crownPosition === 2) return false
    if (context.speedMultiplier < 0.25 || context.speedMultiplier > 8) return false
    return true
  }

  /**
   * Plays a single crisp Tick (entry pallet ~3.2 kHz) or Tock (exit pallet ~2.6 kHz)
   * impulse. Safe to call directly for manual Tick/Tock button clicks even when paused
   * or in slow motion (provided soundEnabled is true, or force=true when clicking step buttons
   * after user interaction if soundEnabled is on).
   */
  public triggerBeat(
    polarity: BeatPolarity,
    beatRateVph: BeatRateVph = 21600,
    gainScale = 1,
    delaySeconds = 0,
  ): void {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain || !this.noiseBuffer) return

    const now = ctx.currentTime + Math.max(0, Math.min(0.045, delaySeconds))
    const isTick = polarity === 'tick'
    const rateTilt =
      beatRateVph === 28800 ? 1.07 : beatRateVph === 25200 ? 1.035 : 1.0
    const centerHz = (isTick ? 3200 : 2600) * rateTilt
    const secondaryHz = (isTick ? 5100 : 4200) * rateTilt

    // 1. Short filtered impulse burst (pallet stone unlock + locking click)
    const noiseSrc = ctx.createBufferSource()
    noiseSrc.buffer = this.noiseBuffer

    const bandpass = ctx.createBiquadFilter()
    bandpass.type = 'bandpass'
    bandpass.frequency.setValueAtTime(centerHz, now)
    bandpass.Q.setValueAtTime(isTick ? 6.5 : 5.8, now)

    const noiseGain = ctx.createGain()
    noiseGain.gain.setValueAtTime(0.0001, now)
    noiseGain.gain.exponentialRampToValueAtTime(0.95 * gainScale, now + 0.0008)
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.016)

    noiseSrc.connect(bandpass)
    bandpass.connect(noiseGain)
    noiseGain.connect(this.masterGain)

    noiseSrc.start(now)
    noiseSrc.stop(now + 0.024)

    // 2. Crisp high-Q metallic watch-case & escape-tooth resonant ping
    const osc = ctx.createOscillator()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(secondaryHz, now)
    osc.frequency.exponentialRampToValueAtTime(centerHz * 0.72, now + 0.012)

    const oscGain = ctx.createGain()
    oscGain.gain.setValueAtTime(0.0001, now)
    oscGain.gain.exponentialRampToValueAtTime(0.28 * gainScale, now + 0.0005)
    oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.014)

    osc.connect(oscGain)
    oscGain.connect(this.masterGain)

    osc.start(now)
    osc.stop(now + 0.018)
  }

  /**
   * Subtle mechanical ratchet click played when winding the crown / mainspring.
   */
  public triggerWindClick(soundEnabled: boolean): void {
    if (!soundEnabled) return
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain || !this.noiseBuffer) return

    const now = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer

    const hp = ctx.createBiquadFilter()
    hp.type = 'bandpass'
    hp.frequency.setValueAtTime(4100, now)
    hp.Q.setValueAtTime(4.5, now)

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.32, now + 0.0007)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.01)

    src.connect(hp)
    hp.connect(gain)
    gain.connect(this.masterGain)

    src.start(now)
    src.stop(now + 0.014)
  }

  /**
   * Crisp mechanical snap when seating a watch component on the bench.
   */
  public triggerSeatClick(soundEnabled: boolean): void {
    if (!soundEnabled) return
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(1450, now)
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.025)

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.32, now + 0.002)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032)

    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.036)
  }

  /**
   * Subtle double-pulse torque confirmation when fastening a watch screw.
   */
  public triggerScrewTurn(soundEnabled: boolean): void {
    if (!soundEnabled) return
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return

    const now = ctx.currentTime
    for (const offset of [0, 0.035]) {
      const osc = ctx.createOscillator()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(2200 + offset * 4000, now + offset)
      osc.frequency.exponentialRampToValueAtTime(980, now + offset + 0.02)

      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0.0001, now + offset)
      gain.gain.exponentialRampToValueAtTime(0.24, now + offset + 0.002)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.024)

      osc.connect(gain)
      gain.connect(this.masterGain)
      osc.start(now + offset)
      osc.stop(now + offset + 0.028)
    }
  }

  /**
   * Delicate capillary droplet ping when applying synthetic oil to a jewel.
   */
  public triggerOilDrop(soundEnabled: boolean): void {
    if (!soundEnabled) return
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(1180, now)
    osc.frequency.exponentialRampToValueAtTime(1920, now + 0.04)

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.2, now + 0.004)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055)

    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.06)
  }

  /**
   * Muted low thud on wrong tool or out-of-order bench action.
   */
  public triggerErrorThud(soundEnabled: boolean): void {
    if (!soundEnabled) return
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(155, now)
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.09)

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.45, now + 0.004)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11)

    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.12)
  }

  /**
   * Subtle crisp 1 Hz quartz stepping-motor impulse click.
   */
  public triggerQuartzTick(soundEnabled: boolean): void {
    if (!soundEnabled) return
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain || !this.noiseBuffer) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(1650, now)
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.01)

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.22, now + 0.001)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.014)

    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.018)
  }

  /**
   * Crisp column-wheel / operating-lever click when engaging Start/Stop on CB-HC5.
   */
  public triggerChronoPushClick(soundEnabled: boolean): void {
    if (!soundEnabled) return
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(2400, now)
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.022)

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.36, now + 0.001)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.026)

    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.03)
  }

  /**
   * Unmistakable sharp metallic clack when the mechanical hammer strikes all 3 heart cams.
   */
  public triggerHammerResetClack(soundEnabled: boolean): void {
    if (!soundEnabled) return
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain || !this.noiseBuffer) return

    const now = ctx.currentTime
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(2900, now)
    bp.Q.setValueAtTime(3.2, now)
    const ng = ctx.createGain()
    ng.gain.setValueAtTime(0.0001, now)
    ng.gain.exponentialRampToValueAtTime(0.85, now + 0.001)
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.032)
    src.connect(bp)
    bp.connect(ng)
    ng.connect(this.masterGain)
    src.start(now)
    src.stop(now + 0.036)

    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(1180, now)
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.04)
    const og = ctx.createGain()
    og.gain.setValueAtTime(0.0001, now)
    og.gain.exponentialRampToValueAtTime(0.38, now + 0.001)
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.045)
    osc.connect(og)
    og.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.05)
  }
}

export const tickAudioEngine = new MechanicalTickAudioEngine()

// ---------------------------------------------------------------------------
// Phase 4: Pure Timegrapher Positional Telemetry & 48-Hour Power Reserve Sim
// ---------------------------------------------------------------------------

export type PositionCode = 'DU' | 'DD' | 'CU' | 'CD' | 'CL' | 'CR'
export type TestSubTab = 'timegrapher' | 'power_reserve' | 'wrist_fit' | 'certificate'
export type ActivityKind = 'sleep' | 'desk' | 'walk' | 'active'
export type ActivityPresetId = 'desk_work' | 'active_day' | 'commute_walk' | 'nightstand'
export type WristSkinTone = 'fair' | 'light' | 'medium' | 'tan' | 'deep'

export const ALL_POSITIONS: PositionCode[] = ['DU', 'DD', 'CU', 'CD', 'CL', 'CR']

export const POSITION_META: Record<
  PositionCode,
  { code: PositionCode; label: string; short: string; rateDelta: number; ampDrop: number; beatDelta: number }
> = {
  DU: { code: 'DU', label: 'Dial Up', short: 'Horizontal', rateDelta: 0, ampDrop: 0, beatDelta: 0 },
  DD: { code: 'DD', label: 'Dial Down', short: 'Horizontal', rateDelta: 0.9, ampDrop: 3, beatDelta: 0.05 },
  CU: { code: 'CU', label: 'Crown Up', short: 'Vertical 12h', rateDelta: -3.2, ampDrop: 28, beatDelta: 0.15 },
  CD: { code: 'CD', label: 'Crown Down', short: 'Vertical 6h', rateDelta: 2.5, ampDrop: 32, beatDelta: 0.2 },
  CL: { code: 'CL', label: 'Crown Left', short: 'Vertical 9h', rateDelta: -4.4, ampDrop: 34, beatDelta: 0.25 },
  CR: { code: 'CR', label: 'Crown Right', short: 'Vertical 3h', rateDelta: 3.7, ampDrop: 30, beatDelta: 0.2 },
}

export interface TelemetryCalcInput {
  movementId: MasterCaliberId
  customBlueprint?: CustomWatchBlueprint | null
  beatRateVph: BeatRateVph
  oilingQualityPct: number
  hasUnresolvedFaults: boolean
  baseRateSecPerDay: number
  baseBeatErrorMs: number
  baseMaxAmplitudeDeg: number
  isOperational: boolean
  installedPartCount: number
  powerReservePct: number
  position: PositionCode
  liftAngleDeg: number
  regulatorOffsetSecPerDay: number
  studOffsetMs: number
}

export interface PositionTelemetry {
  isQuartz: boolean
  isSpringDrive: boolean
  isMecaQuartz: boolean
  engineType: CaliberEngineType
  caliberId: MasterCaliberId
  specName: string
  toleranceSecPerDay: { min: number; max: number }
  position: PositionCode
  rateSecPerDay: number
  beatErrorMs: number
  /** Displayed amplitude adjusted cleanly for user-entered Timegrapher Lift Angle */
  amplitudeDeg: number
  /** Underlying physical balance amplitude (independent of Lift Angle entry) */
  rawPhysicalAmplitudeDeg: number
  liftAngleDeg: number
  referenceLiftAngleDeg: number
  beatRateVph: BeatRateVph | 18000 | 3600
  glideWheelRpm: number
  inducedPowerNw: number
  jitterMs: number
  monthlyRateSec: number
  isStopped: boolean
  statusVerdict: 'chronometer' | 'within_spec' | 'service_needed' | 'stopped' | 'quartz_ref' | 'spring_drive_silent'
}

/**
 * Pure representative Timegrapher telemetry model across all 10 CalibreBench calibers.
 * Important horological rule: `liftAngleDeg` scales ONLY the displayed `amplitudeDeg`
 * (~4.6° per 1° lift offset from caliber reference); it NEVER alters `rateSecPerDay` or `beatErrorMs`.
 */
export function computePositionTelemetry(input: TelemetryCalcInput): PositionTelemetry {
  const cal = findCaliber(input.movementId)
  const bp = input.customBlueprint
  const engineType = bp ? bp.engineType : cal.engineType
  const specName = bp ? bp.name : cal.specName
  const toleranceSecPerDay = bp ? bp.toleranceSecPerDay : cal.toleranceSecPerDay

  if (engineType === 'quartz' || engineType === 'meca_quartz') {
    const monthly = bp
      ? bp.isMecaQuartz
        ? 12
        : 9
      : cal.id === 'cb_hc5'
        ? 12
        : 9
    return {
      isQuartz: true,
      isSpringDrive: false,
      isMecaQuartz: engineType === 'meca_quartz',
      engineType,
      caliberId: cal.id,
      specName,
      toleranceSecPerDay,
      position: input.position,
      rateSecPerDay: engineType === 'meca_quartz' ? 0.4 : 0.3,
      beatErrorMs: 0,
      amplitudeDeg: 0,
      rawPhysicalAmplitudeDeg: 0,
      liftAngleDeg: 0,
      referenceLiftAngleDeg: 0,
      beatRateVph: engineType === 'meca_quartz' ? 18000 : 3600,
      glideWheelRpm: 0,
      inducedPowerNw: 0,
      jitterMs: 0.03,
      monthlyRateSec: monthly,
      isStopped: false,
      statusVerdict: 'quartz_ref',
    }
  }

  const benchBlocked = !bp && input.installedPartCount > 0 && !input.isOperational
  const stopped = benchBlocked || input.powerReservePct <= 0.05

  if (engineType === 'spring_drive') {
    const glideRpm = bp ? bp.glideRps * 60 : 480
    const rate = stopped ? 0 : 0.4
    return {
      isQuartz: false,
      isSpringDrive: true,
      isMecaQuartz: false,
      engineType: 'spring_drive',
      caliberId: cal.id,
      specName,
      toleranceSecPerDay,
      position: input.position,
      rateSecPerDay: rate,
      beatErrorMs: 0,
      amplitudeDeg: 0,
      rawPhysicalAmplitudeDeg: 0,
      liftAngleDeg: 0,
      referenceLiftAngleDeg: 0,
      beatRateVph: 28800,
      glideWheelRpm: stopped ? 0 : glideRpm,
      inducedPowerNw: stopped ? 0 : 25,
      jitterMs: 0.01,
      monthlyRateSec: 12,
      isStopped: stopped,
      statusVerdict: stopped ? 'stopped' : 'spring_drive_silent',
    }
  }

  const posMeta = POSITION_META[input.position]
  const targetVph = bp ? bp.beatRateVph : cal.beatRateVph
  const activeVph: BeatRateVph =
    targetVph === 28800 || targetVph === 25200 || targetVph === 21600
      ? targetVph
      : input.beatRateVph
  const refLift = (bp ? bp.liftAngleDeg : cal.liftAngleDeg) || 52

  if (stopped) {
    return {
      isQuartz: false,
      isSpringDrive: false,
      isMecaQuartz: false,
      engineType: 'mechanical',
      caliberId: cal.id,
      specName,
      toleranceSecPerDay,
      position: input.position,
      rateSecPerDay: 0,
      beatErrorMs: 0,
      amplitudeDeg: 0,
      rawPhysicalAmplitudeDeg: 0,
      liftAngleDeg: input.liftAngleDeg,
      referenceLiftAngleDeg: refLift,
      beatRateVph: activeVph,
      glideWheelRpm: 0,
      inducedPowerNw: 0,
      jitterMs: 0,
      monthlyRateSec: 0,
      isStopped: true,
      statusVerdict: 'stopped',
    }
  }

  // Poor lubrication or unresolved Build diagnostics amplify positional gravity drag & scatter.
  // Precision Twin-Barrel / Hollow-Lattice / Orbital calibers tighten baseline positional delta (~rep.)
  const precisionGravityScale = bp
    ? bp.hasTourbillon || bp.hairspringType === 'black_silicon' || bp.hairspringType === 'blue_overcoil'
      ? 0.5
      : 0.85
    : cal.id === 'cb_288' || cal.id === 'cb_252'
      ? 0.45
      : cal.id === 'cb_33u' || cal.id === 'cb_160r' || cal.id === 'cb_ot4'
        ? 0.55
        : 1.0

  const dryPenaltyFactor =
    (1 +
      Math.max(0, 100 - input.oilingQualityPct) / 48 +
      (input.hasUnresolvedFaults ? 0.35 : 0)) *
    precisionGravityScale

  const reserveCurveAmp = computeBalanceAmplitudeDeg(
    input.powerReservePct,
    0,
    input.baseMaxAmplitudeDeg,
  )
  const rawPhysicalAmplitudeDeg = clamp(
    Math.round(reserveCurveAmp - posMeta.ampDrop * (1 + Math.max(0, 100 - input.oilingQualityPct) / 55)),
    90,
    315,
  )

  // Lift Angle adjustment alters ONLY displayed amplitude readout, never rate or beat error
  const displayedAmp = clamp(
    Math.round(rawPhysicalAmplitudeDeg + (input.liftAngleDeg - refLift) * 4.6),
    90,
    340,
  )

  const lowReserveRateDrift =
    input.powerReservePct < 25 ? -(25 - input.powerReservePct) * 0.16 : 0

  const rateSecPerDay = Number(
    (
      input.baseRateSecPerDay +
      input.regulatorOffsetSecPerDay +
      posMeta.rateDelta * dryPenaltyFactor +
      lowReserveRateDrift
    ).toFixed(1),
  )

  const beatErrorMs = Number(
    Math.max(
      0,
      Math.abs(input.baseBeatErrorMs + posMeta.beatDelta * precisionGravityScale + input.studOffsetMs),
    ).toFixed(1),
  )

  const jitterMs = Number(
    clamp(
      0.04 +
        (100 - input.oilingQualityPct) * 0.008 +
        (input.hasUnresolvedFaults ? 0.22 : 0),
      0.04,
      0.95,
    ).toFixed(2),
  )

  const withinCaliberSpec =
    rateSecPerDay >= toleranceSecPerDay.min &&
    rateSecPerDay <= toleranceSecPerDay.max &&
    beatErrorMs <= 0.5

  let statusVerdict: PositionTelemetry['statusVerdict'] = 'within_spec'
  if (input.oilingQualityPct < 75 || input.hasUnresolvedFaults || rawPhysicalAmplitudeDeg < 210) {
    statusVerdict = 'service_needed'
  } else if (withinCaliberSpec && (bp || cal.id !== 'cb_216')) {
    statusVerdict = 'chronometer'
  } else if (!bp && cal.id === 'cb_216' && rateSecPerDay >= -4 && rateSecPerDay <= 6 && beatErrorMs <= 0.4) {
    statusVerdict = 'chronometer'
  } else if (
    rateSecPerDay < toleranceSecPerDay.min ||
    rateSecPerDay > toleranceSecPerDay.max ||
    beatErrorMs > 1.2
  ) {
    statusVerdict = 'service_needed'
  }

  return {
    isQuartz: false,
    isSpringDrive: false,
    isMecaQuartz: false,
    engineType: 'mechanical',
    caliberId: cal.id,
    specName,
    toleranceSecPerDay,
    position: input.position,
    rateSecPerDay,
    beatErrorMs,
    amplitudeDeg: displayedAmp,
    rawPhysicalAmplitudeDeg,
    liftAngleDeg: input.liftAngleDeg,
    referenceLiftAngleDeg: refLift,
    beatRateVph: activeVph,
    glideWheelRpm: 0,
    inducedPowerNw: 0,
    jitterMs,
    monthlyRateSec: Number((rateSecPerDay * 30).toFixed(0)),
    isStopped: false,
    statusVerdict,
  }
}

export function buildHourlySchedule(preset: ActivityPresetId): ActivityKind[] {
  const arr: ActivityKind[] = new Array(24).fill('sleep')
  for (let h = 0; h < 24; h += 1) {
    if (preset === 'nightstand') {
      arr[h] = 'sleep'
    } else if (preset === 'desk_work') {
      if (h >= 7 && h <= 8) arr[h] = 'walk'
      else if (h >= 9 && h <= 17) arr[h] = 'desk'
      else if (h === 18) arr[h] = 'walk'
      else if (h >= 19 && h <= 21) arr[h] = 'desk'
      else arr[h] = 'sleep'
    } else if (preset === 'active_day') {
      if (h >= 7 && h <= 8) arr[h] = 'active'
      else if (h >= 9 && h <= 11) arr[h] = 'walk'
      else if (h >= 12 && h <= 16) arr[h] = 'desk'
      else if (h >= 17 && h <= 19) arr[h] = 'active'
      else if (h >= 20 && h <= 21) arr[h] = 'walk'
      else arr[h] = 'sleep'
    } else {
      // commute_walk
      if (h >= 7 && h <= 9) arr[h] = 'walk'
      else if (h >= 10 && h <= 16) arr[h] = 'desk'
      else if (h >= 17 && h <= 19) arr[h] = 'walk'
      else if (h >= 20 && h <= 21) arr[h] = 'desk'
      else arr[h] = 'sleep'
    }
  }
  return arr
}

export interface HourlyPowerPoint {
  hour: number
  activity: ActivityKind
  powerReservePct: number
  barrelTurns: number
  amplitudeDeg: number
  rateSecPerDay: number
  cumulativeDriftSec: number
  isStopped: boolean
}

export interface PowerReserveSimResult {
  isQuartz: boolean
  horizonHours: 48 | 168
  hours: HourlyPowerPoint[]
  survived48h: boolean
  stoppedAtHour: number | null
  endReservePct: number
  totalDriftSec: number
}

const WIND_CHARGE_PCT_PER_HOUR: Record<ActivityKind, number> = {
  sleep: 0,
  desk: 1.8,
  walk: 5.8,
  active: 9.5,
}

export function simulate48Hours(input: {
  movementId: MasterCaliberId
  customBlueprint?: CustomWatchBlueprint | null
  beatRateVph: BeatRateVph
  startReservePct: number
  baseRateSecPerDay: number
  maxAmplitudeDeg: number
  hourlySchedule: ActivityKind[]
  horizonHours?: 48 | 168
}): PowerReserveSimResult {
  const cal = findCaliber(input.movementId)
  const bp = input.customBlueprint
  const horizon: 48 | 168 = input.horizonHours ?? 48
  const isQuartz = bp ? bp.isQuartz || bp.isMecaQuartz : !cal.isMechanical
  const hours: HourlyPowerPoint[] = []

  if (isQuartz) {
    for (let h = 0; h <= horizon; h += 1) {
      const act = input.hourlySchedule[h % 24] ?? 'desk'
      hours.push({
        hour: h,
        activity: act,
        powerReservePct: 100,
        barrelTurns: 0,
        amplitudeDeg: 0,
        rateSecPerDay: 0.3,
        cumulativeDriftSec: Number(((h / 24) * 0.3).toFixed(2)),
        isStopped: false,
      })
    }
    return {
      isQuartz: true,
      horizonHours: horizon,
      hours,
      survived48h: true,
      stoppedAtHour: null,
      endReservePct: 100,
      totalDriftSec: Number(((horizon / 24) * 0.3).toFixed(2)),
    }
  }

  const nominalReserveH = (bp ? bp.powerReserveHours : cal.powerReserveHours) || 41
  const windingType = bp ? bp.windingType : cal.windingType
  const drainPerHour = 100 / nominalReserveH
  let reserve = clamp(input.startReservePct, 0, 100)
  let drift = 0
  let stoppedAtHour: number | null = reserve <= 0 ? 0 : null

  for (let h = 0; h <= horizon; h += 1) {
    const act = input.hourlySchedule[h % 24] ?? 'sleep'
    if (h > 0) {
      const prevAct = input.hourlySchedule[(h - 1) % 24] ?? 'sleep'
      // Manual-wind calibers receive zero automatic rotor wrist charge
      const charge =
        windingType === 'manual' ? 0 : (WIND_CHARGE_PCT_PER_HOUR[prevAct] ?? 0)
      reserve = clamp(reserve - drainPerHour + charge, 0, 100)
      if (reserve <= 0.05 && stoppedAtHour === null) {
        stoppedAtHour = h
      }
    }

    const stopped = reserve <= 0.05
    const amp = stopped
      ? 0
      : Math.round(computeBalanceAmplitudeDeg(reserve, 0, input.maxAmplitudeDeg))
    const lowDrift = !stopped && reserve < 25 ? -(25 - reserve) * 0.16 : 0
    const instRate = stopped ? 0 : Number((input.baseRateSecPerDay + lowDrift).toFixed(1))

    if (h > 0 && !stopped) {
      drift += instRate / 24
    }

    hours.push({
      hour: h,
      activity: act,
      powerReservePct: Number(reserve.toFixed(1)),
      barrelTurns: Number(((reserve / 100) * (nominalReserveH / 6)).toFixed(2)),
      amplitudeDeg: amp,
      rateSecPerDay: instRate,
      cumulativeDriftSec: Number(drift.toFixed(2)),
      isStopped: stopped,
    })
  }

  const last = hours[hours.length - 1]
  return {
    isQuartz: false,
    horizonHours: horizon,
    hours,
    survived48h: stoppedAtHour === null,
    stoppedAtHour,
    endReservePct: last.powerReservePct,
    totalDriftSec: last.cumulativeDriftSec,
  }
}
