/**
 * Unified CalibreBench Zustand state store shared across all modes (Learn, Build, Design, Test).
 * Phase 2 expands the `assembly` slice with Guided/Bench/Expert workflows, tool & oiling
 * validation, consequence diagnostics, live bench stopwatch, and movementHealth propagation.
 */

import { create } from 'zustand'
import {
  readMigratedStorageString,
  sanitizePersistedSessionStorage,
} from '../utils/legacyMigration'
import {
  getAssemblyStepsForCaliber,
  getNextValidSteps,
  getStepById,
  getTenMinServicePreinstalledIds,
  getToolLabel,
  type AssemblyBuildMode,
  type AssemblyPresetId,
  type AssemblyToolId,
} from '../data/assemblySteps'
import {
  findCaliber,
  getSubsystemIdsForCaliber,
  type FocusSubsystemId,
  type LearnableCaliberId,
  type MasterCaliberId,
} from '../data/calibers'
import type { CustomWatchBlueprint, NodeGraphDocument } from '../types/nodeGraph'
import type { CustomExteriorSpec } from '../types/exteriorGraph'
import {
  DESIGN_PRESETS,
  findCase,
  findMovement,
  findStrap,
  type BezelCatalogId,
  type CaseCatalogId,
  type CaseFinishId,
  type ChapterRingId,
  type DesignPresetId,
  type DialFinishId,
  type DialIndexStyle,
  type DialSizeProfileId,
  type HandPostSpecId,
  type HandShapeId,
  type MovementCatalogId,
  type StrapCatalogId,
} from '../data/partsCatalog'
import type { DialTextFont, LogoFoilTint } from '../engine/dialCompositor'
import {
  advancePhase,
  clamp,
  getBeatsPerSecond,
  stepOneBeat,
  type BeatPolarity,
  type BeatRateVph,
  type CrownPosition,
} from '../engine/kinematics'
import {
  buildHourlySchedule,
  computePositionTelemetry,
  ALL_POSITIONS,
  tickAudioEngine,
  type ActivityKind,
  type ActivityPresetId,
  type PositionCode,
  type TestSubTab,
  type WristSkinTone,
} from '../engine/timegrapher'
import type { DesignStepId } from '../engine/compatibility'
import { findDocLesson } from '../data/docsContent'

export type CalibreBenchMode = 'guide' | 'learn' | 'build' | 'design' | 'test'
export type GuideSubTab =
  | 'watchmaking'
  | 'design'
  | 'node_builder'
  | 'glossary'
  | 'cheat_sheets'
  | 'model_scope'
export type BuildSubMode = 'assembly' | 'node_builder'
export type DesignSubMode = 'customizer' | 'exterior_builder'
export type QualityMode = 'auto' | 'eco' | 'high'
export type CaliberId = 'cb_216a' | 'high_beat_28800' | 'rect_quartz_compact'
export type ThemeMode = 'dark' | 'light'
export type MaterialMode = 'educational' | 'realistic'
export type HandFinishId =
  | 'rhodium_lume'
  | 'blued_steel'
  | 'gilt_gold'
  | 'coral_tip'
  | 'rose_gold'
  | 'obsidian_lume'
export type FocusSubsystem = FocusSubsystemId

export interface LayerVisibility {
  rotor: boolean
  bridges: boolean
  mainplate: boolean
  hands: boolean
}

export interface AssemblyDiagnostic {
  id: string
  stepId: string
  checkpointId?: string
  kind: 'dry_oil' | 'wrong_oil' | 'loose_screw' | 'collision' | 'blocked_action'
  mode?: 'Guided' | 'Bench' | 'Expert'
  stepName: string
  faultTitle: string
  mechanicalConsequence: string
  amplitudeImpactDeg: number
  rateImpactSecPerDay: number
  resolved: boolean
}

export interface MovementHealth {
  oilingQualityPct: number
  simulatedAmplitudeDeg: number
  simulatedRateSecPerDay: number
  simulatedBeatErrorMs: number
  isOperational: boolean
}

export interface AssemblyFeedback {
  type: 'ok' | 'warn' | 'error' | null
  message: string
  nonce: number
}

export interface AssemblyToolAction {
  kind: 'screw' | 'oil' | 'hand_press'
  pos: [number, number, number]
  colorHex?: string
  nonce: number
}

export interface AssemblySeatEvent {
  stepId: string
  pos: [number, number, number]
  nonce: number
}

export interface AssemblyStateSlice {
  buildMode: AssemblyBuildMode
  buildPreset: AssemblyPresetId
  selectedTool: AssemblyToolId
  selectedTrayPartId: string | null
  inspectedStepId: string | null
  installedPartIds: string[]
  oiledCheckpointIds: string[]
  oilApplications: Record<string, 'oiler_light' | 'oiler_heavy'>
  tightenedScrewIds: string[]
  mistakesCount: number
  elapsedSeconds: number
  timerRunning: boolean
  benchRunning: boolean
  replayActive: boolean
  cameraSide: 'movement' | 'dial'
  diagnostics: AssemblyDiagnostic[]
  movementHealth: MovementHealth
  feedback: AssemblyFeedback
  lastToolAction: AssemblyToolAction | null
  lastSeatEvent: AssemblySeatEvent | null
}

export interface DesignStateSlice {
  caseId: CaseCatalogId
  caseFinish: CaseFinishId
  movementId: MovementCatalogId
  dialId: DialFinishId
  dialSizeProfile: DialSizeProfileId
  indexStyle: DialIndexStyle
  showDateWindow: boolean
  showDateMagnifier: boolean
  handShape: HandShapeId
  handPostFamily: HandPostSpecId
  showSecondsHand: boolean
  bezelId: BezelCatalogId
  chapterRingId: ChapterRingId
  strapId: StrapCatalogId
  logoDataUrl: string | null
  logoTransform: {
    x: number
    y: number
    scale: number
    rotation: number
    opacity: number
    tint: LogoFoilTint
  }
  dialText: {
    line1: string
    line2: string
    font: DialTextFont
    size: number
    color: string
    yOffset: number
    arc: number
  }
  showSafeZones: boolean
  lumeMode: boolean
  viewSide: 'front' | 'caseback'
  currency: 'USD' | 'INR'
  compatibleOnly: boolean
  showCrystal: boolean
  autoMatchNotice: string | null
}

export interface RecordedPositionEntry {
  rateSecPerDay: number
  beatErrorMs: number
  amplitudeDeg: number
}

export interface TimegrapherStateSlice {
  testSubTab: TestSubTab
  position: PositionCode
  liftAngleDeg: number
  regulatorOffsetSecPerDay: number
  studOffsetMs: number
  timegrapherWindowSec: 10 | 30 | 60
  recordedPositions: Partial<Record<PositionCode, RecordedPositionEntry>>
  regulatedRateSecPerDay: number
  beatErrorMs: number
  regulationSaved: boolean
  activityPreset: ActivityPresetId
  hourlySchedule: ActivityKind[]
  reserveHorizonHours: 48 | 168
  simHour: number
  simPlaying: boolean
  simSpeed: 1 | 100 | 1000
  wristCircumferenceMm: number
  wristWidthOverrideMm: number | null
  wristSkinTone: WristSkinTone
  screenPxPerMm: number
  wristZoomMode: 'real_scale' | 'fit_viewport'
  compareSilhouetteId: string | null
  cameraTryOnOpen: boolean
}

export interface WatchStoreState {
  // Core navigation & visual modes
  activeTab: CalibreBenchMode
  selectedCaliber: CaliberId
  activeCaliberId: LearnableCaliberId
  theme: ThemeMode
  materialMode: MaterialMode
  handFinish: HandFinishId
  hasCustomHandFinish: boolean
  hasCustomDialText: boolean
  crystalGlassVisible: boolean

  // Master clock & movement simulation state
  phase: number
  beatCount: number
  lastBeatPolarity: BeatPolarity
  isPlaying: boolean
  speedMultiplier: number
  beatRateVph: BeatRateVph
  crownPosition: CrownPosition
  powerReservePct: number
  manualCrownAngleRad: number
  rotorAngleRad: number
  windingActivityUntilMs: number
  steppedEscapement: boolean

  // Hybrid Chrono (CB-HC5) interactive chronograph state
  chronoRunning: boolean
  chronoElapsedSeconds: number
  chronoResetAtMs: number

  // Viewport cutaway, layers, focus, audio & selection
  explodeAmount: number
  layerVisibility: LayerVisibility
  focusSubsystem: FocusSubsystem
  soundEnabled: boolean
  selectedPartId: string | null

  // Active Build Mode (Phase 2 & 6) + Design Mode (Phase 3 & 9) + Test Lab slice (Phase 4) + Guide (Phase 7)
  qualityMode: QualityMode
  buildSubMode: BuildSubMode
  designSubMode: DesignSubMode
  activeNodeGraphTitle: string
  customBlueprint: CustomWatchBlueprint | null
  customExteriorSpec: CustomExteriorSpec | null
  customExteriorTitle: string
  activeGuideSubTab: GuideSubTab
  activeGuideLessonId: string
  guideDismissedWelcome: boolean
  requestedDesignStep: { step: DesignStepId; nonce: number } | null
  requestedNodeGraph: { doc: NodeGraphDocument; nonce: number } | null
  assembly: AssemblyStateSlice
  design: DesignStateSlice
  timegrapher: TimegrapherStateSlice

  // Phase 1, 6 & 7 Actions
  setActiveTab: (tab: CalibreBenchMode) => void
  setGuideSubTab: (subTab: GuideSubTab) => void
  setActiveGuideLesson: (lessonId: string, track?: 'watchmaking' | 'design') => void
  openGuideLesson: (lessonId: string) => void
  openGuideSection: (subTab: GuideSubTab) => void
  dismissGuideWelcome: () => void
  loadNodeGraphInBuilder: (doc: NodeGraphDocument) => void
  jumpToGuideLink: (opts: {
    tab: 'learn' | 'build' | 'design' | 'test'
    caliberId?: LearnableCaliberId
    focusSubsystem?: FocusSubsystemId
    buildMode?: AssemblyBuildMode
    subTab?: TestSubTab
    designStep?: DesignStepId
    triggerCollisionDemo?: boolean
  }) => void
  setBuildSubMode: (subMode: BuildSubMode) => void
  setDesignSubMode: (subMode: DesignSubMode) => void
  setQualityMode: (mode: QualityMode) => void
  setActiveNodeGraphTitle: (title: string) => void
  sendBlueprintToTestLab: (blueprint: CustomWatchBlueprint) => void
  clearCustomBlueprint: () => void
  sendExteriorSpecToTestLab: (spec: CustomExteriorSpec, title?: string) => void
  clearCustomExteriorSpec: () => void
  applyExteriorSpecToCustomizer: (spec: CustomExteriorSpec) => void
  setActiveCaliber: (caliberId: LearnableCaliberId) => void
  toggleChrono: () => void
  resetChrono: () => void
  setTheme: (theme: ThemeMode) => void
  toggleTheme: () => void
  setMaterialMode: (mode: MaterialMode) => void
  setHandFinish: (finish: HandFinishId) => void
  toggleCrystalGlass: () => void
  setCrystalGlassVisible: (visible: boolean) => void
  togglePlaying: () => void
  setPlaying: (playing: boolean) => void
  setSpeedMultiplier: (speed: number) => void
  setBeatRateVph: (vph: BeatRateVph) => void
  setCrownPosition: (pos: CrownPosition) => void
  setManualCrownAngleRad: (angleRad: number) => void
  adjustManualCrownDelta: (deltaRad: number) => void
  windMainspring: (amountPct?: number) => void
  spinRotor: (deltaRad: number, windContributionPct?: number) => void
  setExplodeAmount: (amount: number) => void
  toggleLayerVisibility: (layer: keyof LayerVisibility) => void
  setFocusSubsystem: (subsystem: FocusSubsystem) => void
  toggleSound: () => void
  setSelectedPartId: (partId: string | null) => void
  setSteppedEscapement: (stepped: boolean) => void
  tickSimulation: (deltaSeconds: number) => void
  triggerSingleBeat: (polarity?: BeatPolarity) => void
  resetClockPose: () => void

  // Phase 2 Build Bench Actions
  setBuildMode: (mode: AssemblyBuildMode) => void
  loadBuildPreset: (preset: AssemblyPresetId) => void
  selectTool: (tool: AssemblyToolId) => void
  selectTrayPart: (partId: string | null) => void
  attemptInstallPart: (partId: string) => void
  attemptOilPoint: (checkpointId: string) => void
  attemptTightenScrew: (screwId: string) => void
  stripAndFixDiagnostic: (diagnosticId: string) => void
  clearDiagnosticsLog: () => void
  toggleBenchRunning: () => void
  setBenchRunning: (running: boolean) => void
  setBenchCameraSide: (side: 'movement' | 'dial') => void
  setInspectedStepId: (stepId: string | null) => void
  setReplayActive: (active: boolean) => void
  applyReplayStep: (stepId: string) => void
  tickBenchTimer: (deltaSeconds: number) => void
  toggleBenchTimer: () => void
  undoLastStep: () => void
  resetAssembly: () => void
  autoCompleteRemaining: () => void

  // Phase 3 Design Studio Actions
  updateDesign: (partial: Partial<DesignStateSlice>) => void
  updateLogoTransform: (partial: Partial<DesignStateSlice['logoTransform']>) => void
  updateDialText: (partial: Partial<DesignStateSlice['dialText']>) => void
  applyDesignPreset: (presetId: DesignPresetId) => void
  randomizeDesign: () => void
  resetDesign: () => void

  // Phase 4 Test Lab Actions
  setTestSubTab: (subTab: TestSubTab) => void
  setTestPosition: (position: PositionCode) => void
  setLiftAngle: (deg: number) => void
  adjustRegulator: (offsetSecPerDay: number) => void
  adjustStud: (offsetMs: number) => void
  setTimegrapherWindowSec: (sec: 10 | 30 | 60) => void
  setReserveHorizonHours: (hours: 48 | 168) => void
  recordCurrentPosition: () => void
  runAllSixPositions: () => void
  applyRegulationToMovement: () => void
  autoRegulateMovement: () => void
  resetRegulation: () => void
  setActivityPreset: (preset: ActivityPresetId) => void
  toggleScheduleHour: (hourIdx: number) => void
  setSimHour: (hour: number) => void
  setSimPlaying: (playing: boolean) => void
  setSimSpeed: (speed: 1 | 100 | 1000) => void
  setWristSpecs: (specs: {
    circumferenceMm?: number
    widthOverrideMm?: number | null
    skinTone?: WristSkinTone
    zoomMode?: 'real_scale' | 'fit_viewport'
    cameraTryOnOpen?: boolean
  }) => void
  setScreenPxPerMm: (pxPerMm: number) => void
  setCompareSilhouette: (silhouetteId: string | null) => void
}

const THEME_STORAGE_KEY = 'calibrebench-theme'
const QUALITY_STORAGE_KEY = 'calibrebench-quality-mode'
const SCREEN_PX_PER_MM_KEY = 'calibrebench-px-per-mm'
const GUIDE_STORAGE_KEY = 'calibrebench_guide_v1'
const INITIAL_PHASE_SECONDS = 10 * 3600 + 10 * 60 + 32 + 0.06

sanitizePersistedSessionStorage()

function readInitialQualityMode(): QualityMode {
  if (typeof window === 'undefined') return 'auto'
  try {
    const raw = window.localStorage.getItem(QUALITY_STORAGE_KEY)
    if (raw === 'auto' || raw === 'eco' || raw === 'high') return raw
  } catch {
    // Ignore storage read errors
  }
  return 'auto'
}

function persistQualityMode(mode: QualityMode): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(QUALITY_STORAGE_KEY, mode)
  } catch {
    // Ignore storage write errors
  }
}

function readInitialGuideWelcomeDismissed(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const raw = window.localStorage.getItem(GUIDE_STORAGE_KEY)
    if (!raw) return false
    const parsed = JSON.parse(raw) as { dismissedWelcome?: boolean }
    return Boolean(parsed?.dismissedWelcome)
  } catch {
    return false
  }
}

function readInitialPxPerMm(): number {
  const raw = readMigratedStorageString(SCREEN_PX_PER_MM_KEY, 'watchlab-px-per-mm')
  if (raw) {
    const parsed = Number.parseFloat(raw)
    if (Number.isFinite(parsed) && parsed >= 2.0 && parsed <= 12.0) {
      return Number(parsed.toFixed(2))
    }
  }
  return 3.78
}

function persistPxPerMm(pxPerMm: number): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(SCREEN_PX_PER_MM_KEY, String(pxPerMm))
  } catch {
    // Ignore storage errors
  }
}

export function deriveFaultAdjustedBaseline(s: WatchStoreState): {
  baseRate: number
  baseBeatError: number
  baseMaxAmp: number
  hasUnresolvedFaults: boolean
  oilingQualityPct: number
  isOperational: boolean
} {
  const activeFaults = s.assembly.diagnostics.filter(
    (d) => !d.resolved && d.kind !== 'blocked_action',
  )
  const faultRateShift = activeFaults.reduce((sum, d) => sum + d.rateImpactSecPerDay, 0)
  const escapementFaults = activeFaults.filter(
    (d) =>
      d.stepId === 'pallet_fork' ||
      d.stepId === 'pallet_cock' ||
      d.stepId === 'balance_assembly',
  ).length
  return {
    baseRate: 2 + faultRateShift,
    baseBeatError: Number((0.1 + escapementFaults * 0.4).toFixed(1)),
    baseMaxAmp:
      s.assembly.installedPartIds.length > 0
        ? s.assembly.movementHealth.simulatedAmplitudeDeg
        : 272,
    hasUnresolvedFaults: activeFaults.length > 0,
    oilingQualityPct: s.assembly.movementHealth.oilingQualityPct,
    isOperational: s.assembly.movementHealth.isOperational,
  }
}

function readInitialTheme(): ThemeMode {
  const saved = readMigratedStorageString(THEME_STORAGE_KEY, 'watchlab-theme')
  if (saved === 'light' || saved === 'dark') return saved
  return 'dark'
}

function persistTheme(theme: ThemeMode): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // Ignore storage access errors in restricted frames
  }
}

export function getOperationalStepId(caliberId: LearnableCaliberId): string {
  if (caliberId === 'cb_q10') return 'battery_clamp'
  if (caliberId === 'cb_hc5') return 'chrono_bridge'
  if (caliberId === 'cb_eg72') return 'quartz_flex_ic'
  return 'balance_assembly'
}

export function computeMovementHealth(
  installedPartIds: string[],
  oilApplications: Record<string, 'oiler_light' | 'oiler_heavy'>,
  diagnostics: AssemblyDiagnostic[],
  caliberId: LearnableCaliberId = 'cb_216',
): MovementHealth {
  const cal = findCaliber(caliberId)
  const installedSet = new Set(installedPartIds)
  const steps = getAssemblyStepsForCaliber(caliberId)
  const oilCheckpoints = steps.filter(
    (step) => installedSet.has(step.id) && step.oilCheckpoint,
  ).map((step) => step.oilCheckpoint!)

  let oilPointsEarned = 0
  for (const cp of oilCheckpoints) {
    const applied = oilApplications[cp.id]
    if (applied === cp.recommendedOil) {
      oilPointsEarned += 1
    } else if (applied) {
      oilPointsEarned += 0.45
    }
  }
  const oilingQualityPct =
    oilCheckpoints.length === 0
      ? 100
      : Math.round((oilPointsEarned / oilCheckpoints.length) * 100)

  const activeFaults = diagnostics.filter(
    (d) => !d.resolved && d.kind !== 'blocked_action',
  )
  const totalAmpLoss = activeFaults.reduce((sum, d) => sum + d.amplitudeImpactDeg, 0)
  const totalRateShift = activeFaults.reduce((sum, d) => sum + d.rateImpactSecPerDay, 0)
  const hasCollision = activeFaults.some((d) => d.kind === 'collision')
  const escapementFaults = activeFaults.filter(
    (d) =>
      d.stepId === 'pallet_fork' ||
      d.stepId === 'pallet_cock' ||
      d.stepId === 'balance_assembly',
  ).length

  const simulatedAmplitudeDeg = cal.isMechanical
    ? hasCollision
      ? 0
      : clamp(Math.round(272 - totalAmpLoss), 95, 290)
    : 0
  const simulatedRateSecPerDay =
    cal.engineType === 'quartz' || cal.engineType === 'meca_quartz'
      ? 0 + Math.round(totalRateShift * 0.1)
      : cal.engineType === 'spring_drive'
        ? 0 + Math.round(totalRateShift * 0.2)
        : 2 + totalRateShift
  const simulatedBeatErrorMs = cal.isMechanical
    ? Number((0.1 + escapementFaults * 0.4 + (hasCollision ? 3.5 : 0)).toFixed(1))
    : 0

  const opStepId = getOperationalStepId(caliberId)
  const isOperational =
    installedSet.has(opStepId) &&
    !hasCollision &&
    (!cal.isMechanical || simulatedAmplitudeDeg >= 130)

  return {
    oilingQualityPct,
    simulatedAmplitudeDeg,
    simulatedRateSecPerDay,
    simulatedBeatErrorMs,
    isOperational,
  }
}

function createInitialAssemblySlice(
  buildMode: AssemblyBuildMode = 'guided',
  buildPreset: AssemblyPresetId = 'full_caliber',
  caliberId: LearnableCaliberId = 'cb_216',
): AssemblyStateSlice {
  const cal = findCaliber(caliberId)
  const isTenMin = buildPreset === 'ten_min_service'
  const installedPartIds = isTenMin ? getTenMinServicePreinstalledIds(caliberId) : []
  const steps = getAssemblyStepsForCaliber(caliberId)
  const installedSet = new Set(installedPartIds)
  const oiledCheckpointIds: string[] = []
  const oilApplications: Record<string, 'oiler_light' | 'oiler_heavy'> = {}
  const tightenedScrewIds: string[] = []
  if (isTenMin) {
    for (const st of steps) {
      if (!installedSet.has(st.id)) continue
      if (st.oilCheckpoint) {
        oiledCheckpointIds.push(st.oilCheckpoint.id)
        oilApplications[st.oilCheckpoint.id] = st.oilCheckpoint.recommendedOil
      }
      if (st.screwCheckpoint) {
        tightenedScrewIds.push(st.screwCheckpoint.id)
      }
    }
  }
  const nextSteps = getNextValidSteps(installedPartIds, caliberId)
  const firstNext = nextSteps[0]

  return {
    buildMode,
    buildPreset,
    selectedTool:
      buildMode === 'guided' && firstNext ? firstNext.requiredTool : 'tweezers',
    selectedTrayPartId: buildMode === 'guided' && firstNext ? firstNext.id : null,
    inspectedStepId: firstNext ? firstNext.id : 'mainplate',
    installedPartIds,
    oiledCheckpointIds,
    oilApplications,
    tightenedScrewIds,
    mistakesCount: 0,
    elapsedSeconds: 0,
    timerRunning: false,
    benchRunning: false,
    replayActive: false,
    cameraSide: 'movement',
    diagnostics: [],
    movementHealth: computeMovementHealth(installedPartIds, oilApplications, [], caliberId),
    feedback: {
      type: null,
      message: isTenMin
        ? `${cal.shortName} 10-Minute Service loaded: base layers pre-installed.`
        : `Bench ready: begin assembling ${cal.shortName}.`,
      nonce: 0,
    },
    lastToolAction: null,
    lastSeatEvent: null,
  }
}

function formatBuildModeLabel(mode: AssemblyBuildMode): 'Guided' | 'Bench' | 'Expert' {
  if (mode === 'expert') return 'Expert'
  if (mode === 'bench') return 'Bench'
  return 'Guided'
}

function upsertDiagnostic(
  diagnostics: AssemblyDiagnostic[],
  incoming: AssemblyDiagnostic,
): AssemblyDiagnostic[] {
  const idx = diagnostics.findIndex((d) => d.id === incoming.id)
  if (idx === -1) return [...diagnostics, incoming]
  const next = [...diagnostics]
  next[idx] = incoming
  return next
}

export function deriveDefaultDialTextLine2(caliberId: MasterCaliberId): string {
  const cal = findCaliber(caliberId)
  if (cal.id === 'cb_q02' || cal.id === 'cb_q10') return 'QUARTZ · 32,768 Hz'
  if (cal.id === 'cb_hc5') return 'HYBRID CHRONO · 1/5 SEC'
  if (cal.id === 'cb_eg72') return 'EM-GLIDE · SILENT'
  if (cal.id === 'cb_ot4') return 'ORBITAL TOURBILLON'
  const vphFormatted = cal.beatRateVph.toLocaleString('en-US')
  return `AUTOMATIC · ${vphFormatted} VPH`
}

function createInitialDesignSlice(): DesignStateSlice {
  const diver = DESIGN_PRESETS.find((p) => p.id === 'cb_field_diver_40') ?? DESIGN_PRESETS[0]
  return {
    caseId: diver.caseId,
    caseFinish: diver.caseFinish,
    movementId: diver.movementId,
    dialId: diver.dialId,
    dialSizeProfile: diver.dialSizeProfile,
    indexStyle: diver.indexStyle,
    showDateWindow: diver.showDateWindow,
    showDateMagnifier: Boolean(diver.showDateMagnifier),
    handShape: diver.handShape,
    handPostFamily: diver.handPostFamily,
    showSecondsHand: diver.showSecondsHand,
    bezelId: diver.bezelId,
    chapterRingId: diver.chapterRingId,
    strapId: diver.strapId,
    logoDataUrl: null,
    logoTransform: {
      x: 0,
      y: -38,
      scale: 60,
      rotation: 0,
      opacity: 100,
      tint: 'gold_foil',
    },
    dialText: {
      line1: 'CALIBREBENCH',
      line2: deriveDefaultDialTextLine2('cb_216'),
      font: 'sans',
      size: 26,
      color: '#E8EEF5',
      yOffset: 42,
      arc: 0,
    },
    showSafeZones: false,
    lumeMode: false,
    viewSide: 'front',
    currency: 'USD',
    compatibleOnly: true,
    showCrystal: true,
    autoMatchNotice: null,
  }
}

export const useWatchStore = create<WatchStoreState>((set, get) => {
  const initialTheme = readInitialTheme()
  return {
  activeTab: 'learn',
  selectedCaliber: 'cb_216a',
  activeCaliberId: 'cb_216',
  theme: initialTheme,
  materialMode: 'educational',
  handFinish: initialTheme === 'light' ? 'blued_steel' : 'rhodium_lume',
  hasCustomHandFinish: false,
  hasCustomDialText: false,
  crystalGlassVisible: true,

  phase: INITIAL_PHASE_SECONDS,
  beatCount: Math.floor(INITIAL_PHASE_SECONDS * getBeatsPerSecond(21600)),
  lastBeatPolarity: 'tick',
  isPlaying: true,
  speedMultiplier: 1,
  beatRateVph: 21600,
  crownPosition: 0,
  powerReservePct: 85,
  manualCrownAngleRad: 0,
  rotorAngleRad: 0.4,
  windingActivityUntilMs: 0,
  steppedEscapement: true,
  chronoRunning: false,
  chronoElapsedSeconds: 0,
  chronoResetAtMs: 0,

  explodeAmount: 0,
  layerVisibility: {
    rotor: true,
    bridges: true,
    mainplate: true,
    hands: true,
  },
  focusSubsystem: 'overview',
  soundEnabled: false,
  selectedPartId: 'balance_wheel',

  qualityMode: readInitialQualityMode(),
  buildSubMode: 'assembly',
  designSubMode: 'customizer',
  activeNodeGraphTitle: 'CB-216 Standard Auto',
  customBlueprint: null,
  customExteriorSpec: null,
  customExteriorTitle: '',
  activeGuideSubTab: 'watchmaking',
  activeGuideLessonId: 'wm_four_systems',
  guideDismissedWelcome: readInitialGuideWelcomeDismissed(),
  requestedDesignStep: null,
  requestedNodeGraph: null,
  assembly: createInitialAssemblySlice('guided', 'full_caliber', 'cb_216'),

  design: createInitialDesignSlice(),
  timegrapher: {
    testSubTab: 'timegrapher',
    position: 'DU',
    liftAngleDeg: 52,
    regulatorOffsetSecPerDay: 0,
    studOffsetMs: 0,
    timegrapherWindowSec: 30,
    recordedPositions: {},
    regulatedRateSecPerDay: 2,
    beatErrorMs: 0.1,
    regulationSaved: false,
    activityPreset: 'desk_work',
    hourlySchedule: buildHourlySchedule('desk_work'),
    reserveHorizonHours: 48,
    simHour: 0,
    simPlaying: false,
    simSpeed: 100,
    wristCircumferenceMm: 165,
    wristWidthOverrideMm: null,
    wristSkinTone: 'medium',
    screenPxPerMm: readInitialPxPerMm(),
    wristZoomMode: 'real_scale',
    compareSilhouetteId: null,
    cameraTryOnOpen: false,
  },

  setActiveTab: (activeTab) => set({ activeTab }),

  setGuideSubTab: (activeGuideSubTab) => set({ activeGuideSubTab }),

  setActiveGuideLesson: (lessonId, track) =>
    set((s) => ({
      activeGuideLessonId: lessonId,
      activeGuideSubTab: track ?? s.activeGuideSubTab,
    })),

  openGuideLesson: (lessonId) => {
    if (lessonId === 'node_builder') {
      set({
        activeTab: 'guide',
        activeGuideSubTab: 'node_builder',
      })
      return
    }
    const lesson = findDocLesson(lessonId)
    set({
      activeTab: 'guide',
      activeGuideSubTab: lesson.track,
      activeGuideLessonId: lesson.id,
    })
  },

  openGuideSection: (subTab) =>
    set({
      activeTab: 'guide',
      activeGuideSubTab: subTab,
    }),

  loadNodeGraphInBuilder: (doc) =>
    set({
      activeTab: 'build',
      buildSubMode: 'node_builder',
      requestedNodeGraph: { doc, nonce: Date.now() },
    }),

  dismissGuideWelcome: () => {
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(GUIDE_STORAGE_KEY)
        const parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : {}
        window.localStorage.setItem(
          GUIDE_STORAGE_KEY,
          JSON.stringify({ ...parsed, dismissedWelcome: true }),
        )
      } catch {
        // Ignore storage errors
      }
    }
    set({ guideDismissedWelcome: true })
  },

  jumpToGuideLink: (opts) => {
    if (opts.caliberId) {
      get().setActiveCaliber(opts.caliberId)
    }
    if (opts.focusSubsystem) {
      get().setFocusSubsystem(opts.focusSubsystem)
    }
    if (opts.tab === 'build' && opts.buildMode) {
      get().setBuildSubMode('assembly')
      get().setBuildMode(opts.buildMode)
    }
    if (opts.tab === 'test' && opts.subTab) {
      get().setTestSubTab(opts.subTab)
    }
    if (opts.tab === 'design') {
      if (opts.triggerCollisionDemo) {
        get().updateDesign({
          compatibleOnly: false,
          caseId: 'case_field_40',
          movementId: 'cb_216',
          handPostFamily: 'quartz',
          showSecondsHand: true,
        })
      }
      if (opts.designStep) {
        set({
          requestedDesignStep: { step: opts.designStep, nonce: Date.now() },
        })
      }
    }
    set({ activeTab: opts.tab })
  },

  setBuildSubMode: (buildSubMode) => set({ buildSubMode }),

  setDesignSubMode: (designSubMode) => set({ designSubMode }),

  setQualityMode: (qualityMode) => {
    persistQualityMode(qualityMode)
    set({ qualityMode })
  },

  setActiveNodeGraphTitle: (activeNodeGraphTitle) =>
    set({ activeNodeGraphTitle }),

  sendExteriorSpecToTestLab: (spec, title) =>
    set({
      customExteriorSpec: spec,
      customExteriorTitle: title?.trim() || spec.name || 'Custom Exterior',
      activeTab: 'test',
      timegrapher: {
        ...get().timegrapher,
        testSubTab: 'wrist_fit',
      },
    }),

  clearCustomExteriorSpec: () =>
    set({
      customExteriorSpec: null,
      customExteriorTitle: '',
    }),

  applyExteriorSpecToCustomizer: (spec) =>
    set((s) => {
      const mappedIndex: DialIndexStyle =
        spec.indices.style === 'roman' ||
        spec.indices.style === 'arabic' ||
        spec.indices.style === 'sterile'
          ? spec.indices.style
          : 'baton'
      return {
        customExteriorSpec: spec,
        customExteriorTitle: spec.name,
        hasCustomDialText: true,
        design: {
          ...s.design,
          indexStyle: mappedIndex,
          showDateWindow: spec.indices.dateWindow !== 'none',
          showDateMagnifier: spec.indices.dateMagnifier,
          showSecondsHand: spec.hands.showSeconds,
          dialText: {
            ...s.design.dialText,
            line1: spec.branding.line1,
            line2: spec.branding.line2,
            font: spec.branding.font,
            color: spec.branding.colorHex,
            yOffset: spec.branding.yOffset,
            arc: spec.branding.arc,
          },
          autoMatchNotice: `Synced "${spec.name}" typography, index, and Test Lab exterior profile.`,
        },
      }
    }),

  sendBlueprintToTestLab: (blueprint) =>
    set((s) => {
      const nextVph: BeatRateVph =
        blueprint.beatRateVph === 28800
          ? 28800
          : blueprint.beatRateVph === 25200
            ? 25200
            : blueprint.beatRateVph === 21600
              ? 21600
              : s.beatRateVph
      return {
        customBlueprint: blueprint,
        activeTab: 'test',
        handFinish: blueprint.handFinish,
        hasCustomHandFinish: true,
        beatRateVph: nextVph,
        chronoRunning: false,
        chronoElapsedSeconds: 0,
        timegrapher: {
          ...s.timegrapher,
          testSubTab: 'timegrapher',
          liftAngleDeg: blueprint.liftAngleDeg,
          reserveHorizonHours:
            blueprint.isMechanical && blueprint.powerReserveHours > 72 ? 168 : 48,
          recordedPositions: {},
          simHour: 0,
          simPlaying: false,
        },
      }
    }),

  clearCustomBlueprint: () => set({ customBlueprint: null }),

  setActiveCaliber: (caliberId) =>
    set((s) => {
      const cal = findCaliber(caliberId)
      const nextVph: BeatRateVph =
        cal.beatRateVph === 28800
          ? 28800
          : cal.beatRateVph === 25200
            ? 25200
            : 21600
      const nextDesign =
        s.design.movementId !== 'cb_q02'
          ? {
              ...s.design,
              movementId: caliberId,
              dialText: s.hasCustomDialText
                ? s.design.dialText
                : {
                    ...s.design.dialText,
                    line1: 'CALIBREBENCH',
                    line2: deriveDefaultDialTextLine2(caliberId),
                  },
            }
          : s.design
      const validFocusIds = getSubsystemIdsForCaliber(caliberId)
      const nextFocusSubsystem: FocusSubsystem = validFocusIds.includes(s.focusSubsystem)
        ? s.focusSubsystem
        : 'overview'
      return {
        activeCaliberId: caliberId,
        beatRateVph: nextVph,
        selectedCaliber: nextVph === 28800 ? 'high_beat_28800' : 'cb_216a',
        beatCount: Math.floor(s.phase * getBeatsPerSecond(nextVph)),
        selectedPartId: null,
        focusSubsystem: nextFocusSubsystem,
        chronoRunning: caliberId === 'cb_hc5' ? s.chronoRunning : false,
        chronoElapsedSeconds:
          caliberId === 'cb_hc5' ? s.chronoElapsedSeconds : 0,
        assembly: createInitialAssemblySlice(
          s.assembly.buildMode,
          s.assembly.buildPreset,
          caliberId,
        ),
        design: nextDesign,
        timegrapher: {
          ...s.timegrapher,
          liftAngleDeg: cal.liftAngleDeg || 52,
          reserveHorizonHours:
            caliberId === 'cb_160r' || caliberId === 'cb_eg72' ? 168 : 48,
          recordedPositions: {},
          simHour: 0,
        },
      }
    }),

  toggleChrono: () =>
    set((s) => {
      if (s.soundEnabled) tickAudioEngine.unlock()
      tickAudioEngine.triggerChronoPushClick(s.soundEnabled)
      const nextRunning = !s.chronoRunning
      return {
        chronoRunning: nextRunning,
        assembly:
          s.activeTab === 'build' && nextRunning && s.assembly.movementHealth.isOperational
            ? { ...s.assembly, benchRunning: true }
            : s.assembly,
      }
    }),

  resetChrono: () =>
    set((s) => {
      if (s.soundEnabled) tickAudioEngine.unlock()
      tickAudioEngine.triggerHammerResetClack(s.soundEnabled)
      return {
        chronoRunning: false,
        chronoElapsedSeconds: 0,
        chronoResetAtMs: Date.now(),
      }
    }),

  setTheme: (theme) => {
    persistTheme(theme)
    set((s) => ({
      theme,
      handFinish: s.hasCustomHandFinish
        ? s.handFinish
        : theme === 'light'
          ? 'blued_steel'
          : 'rhodium_lume',
    }))
  },

  toggleTheme: () => {
    const s = get()
    const next: ThemeMode = s.theme === 'dark' ? 'light' : 'dark'
    persistTheme(next)
    set({
      theme: next,
      handFinish: s.hasCustomHandFinish
        ? s.handFinish
        : next === 'light'
          ? 'blued_steel'
          : 'rhodium_lume',
    })
  },

  setMaterialMode: (materialMode) => set({ materialMode }),

  setHandFinish: (handFinish) => set({ handFinish, hasCustomHandFinish: true }),

  toggleCrystalGlass: () =>
    set((s) => ({ crystalGlassVisible: !s.crystalGlassVisible })),

  setCrystalGlassVisible: (crystalGlassVisible) => set({ crystalGlassVisible }),

  togglePlaying: () => set((s) => ({ isPlaying: !s.isPlaying })),

  setPlaying: (isPlaying) => set({ isPlaying }),

  setSpeedMultiplier: (speed) =>
    set({
      speedMultiplier: speed >= 30 ? 60 : clamp(speed, 0.02, 1),
    }),

  setBeatRateVph: (beatRateVph) =>
    set((s) => {
      const bps = getBeatsPerSecond(beatRateVph)
      return {
        beatRateVph,
        selectedCaliber: beatRateVph === 28800 ? 'high_beat_28800' : 'cb_216a',
        beatCount: Math.floor(s.phase * bps),
      }
    }),

  setCrownPosition: (crownPosition) => set({ crownPosition }),

  setManualCrownAngleRad: (manualCrownAngleRad) =>
    set({
      manualCrownAngleRad,
      windingActivityUntilMs: Date.now() + 260,
    }),

  adjustManualCrownDelta: (deltaRad) =>
    set((s) => ({
      manualCrownAngleRad: s.manualCrownAngleRad + deltaRad,
      windingActivityUntilMs: Date.now() + 260,
    })),

  windMainspring: (amountPct = 3.5) => {
    const state = get()
    if (state.crownPosition !== 0) return
    tickAudioEngine.triggerWindClick(state.soundEnabled)
    set((s) => ({
      powerReservePct: clamp(s.powerReservePct + amountPct, 0, 100),
      manualCrownAngleRad: s.manualCrownAngleRad + 0.55,
      windingActivityUntilMs: Date.now() + 340,
    }))
  },

  spinRotor: (deltaRad, windContributionPct = 0.25) =>
    set((s) => ({
      rotorAngleRad: s.rotorAngleRad + deltaRad,
      powerReservePct: clamp(
        s.powerReservePct + (s.crownPosition === 0 ? windContributionPct : 0),
        0,
        100,
      ),
    })),

  setExplodeAmount: (amount) => set({ explodeAmount: clamp(amount, 0, 1) }),

  toggleLayerVisibility: (layer) =>
    set((s) => ({
      layerVisibility: {
        ...s.layerVisibility,
        [layer]: !s.layerVisibility[layer],
      },
    })),

  setFocusSubsystem: (focusSubsystem) => set({ focusSubsystem }),

  toggleSound: () => {
    const next = !get().soundEnabled
    if (next) tickAudioEngine.unlock()
    set({ soundEnabled: next })
  },

  setSelectedPartId: (selectedPartId) => set({ selectedPartId }),

  setSteppedEscapement: (steppedEscapement) => set({ steppedEscapement }),

  tickSimulation: (deltaSeconds) => {
    const s = get()
    const isBenchLive = s.activeTab === 'build' && s.assembly.benchRunning
    const isLearnLive = s.activeTab === 'learn' && s.isPlaying
    const isDesignLive = s.activeTab === 'design'
    const isTestLive = s.activeTab === 'test'
    if (!isBenchLive && !isLearnLive && !isDesignLive && !isTestLive) return

    const safeDelta = clamp(deltaSeconds, 0, 0.1)
    const activeBp = isTestLive ? s.customBlueprint : null
    const activeMovId = isDesignLive || isTestLive ? s.design.movementId : s.activeCaliberId
    const calSpec = findCaliber(activeMovId)
    const activeEngine = activeBp ? activeBp.engineType : calSpec.engineType
    const activeReserveH = activeBp ? activeBp.powerReserveHours : calSpec.powerReserveHours
    const activeTargetVph = activeBp ? activeBp.beatRateVph : calSpec.beatRateVph
    const activeIsMech = activeBp ? activeBp.isMechanical : calSpec.isMechanical
    const activeIsAuto = activeBp ? activeBp.windingType === 'automatic' : calSpec.isAutomatic

    let nextSimHour = s.timegrapher.simHour
    let nextSimPlaying = s.timegrapher.simPlaying
    const maxHorizon = s.timegrapher.reserveHorizonHours
    if (isTestLive && s.timegrapher.testSubTab === 'power_reserve' && s.timegrapher.simPlaying) {
      nextSimHour = s.timegrapher.simHour + (safeDelta * s.timegrapher.simSpeed) / 3600
      if (nextSimHour >= maxHorizon) {
        nextSimHour = maxHorizon
        nextSimPlaying = false
      }
    }

    const rateMul = isLearnLive ? s.speedMultiplier : 1
    const chronoDelta =
      s.chronoRunning && activeEngine === 'meca_quartz'
        ? safeDelta * (isLearnLive && s.speedMultiplier < 1 ? s.speedMultiplier : 1)
        : 0
    const nextChronoSec = s.chronoElapsedSeconds + chronoDelta

    if (
      activeEngine === 'quartz' ||
      activeEngine === 'meca_quartz' ||
      (!activeBp && s.design.movementId === 'cb_q02')
    ) {
      const nextPhase = s.phase + safeDelta * rateMul
      const prevSec = Math.floor(s.phase)
      const nextSec = Math.floor(nextPhase)
      if (nextSec !== prevSec && s.soundEnabled && rateMul >= 0.25 && rateMul < 20) {
        tickAudioEngine.triggerQuartzTick(s.soundEnabled)
      }
      if (
        chronoDelta > 0 &&
        s.soundEnabled &&
        Math.floor(nextChronoSec * 5) !== Math.floor(s.chronoElapsedSeconds * 5)
      ) {
        tickAudioEngine.triggerBeat('tick', 21600, 0.24)
      }
      set({
        phase: nextPhase,
        beatCount: nextSec,
        chronoElapsedSeconds: nextChronoSec,
        timegrapher:
          nextSimHour !== s.timegrapher.simHour || nextSimPlaying !== s.timegrapher.simPlaying
            ? {
                ...s.timegrapher,
                simHour: nextSimHour,
                simPlaying: nextSimPlaying,
              }
            : s.timegrapher,
      })
      return
    }

    const designBeatRate: BeatRateVph =
      activeTargetVph === 28800
        ? 28800
        : activeTargetVph === 25200
          ? 25200
          : activeIsMech
            ? 21600
            : s.beatRateVph

    const activeCrownPos: CrownPosition =
      isBenchLive || isDesignLive || isTestLive ? 0 : s.crownPosition
    const activePlaying = isBenchLive
      ? s.assembly.movementHealth.isOperational
      : isDesignLive || isTestLive
        ? Boolean(activeBp) ||
          s.assembly.installedPartIds.length === 0 ||
          s.assembly.movementHealth.isOperational
        : s.isPlaying

    const result = advancePhase(
      {
        phase: s.phase,
        powerReservePct: s.powerReservePct,
        beatRateVph: designBeatRate,
        crownPosition: activeCrownPos,
        isPlaying: activePlaying,
        speedMultiplier: isBenchLive || isDesignLive || isTestLive ? 1 : s.speedMultiplier,
        powerReserveHours: activeReserveH > 0 ? activeReserveH : 41,
      },
      safeDelta,
    )

    // EM-Glide Drive (CB-EG72) operates at 0 dB completely silent (electromagnetic brake, zero pallet clicks)
    if (
      activeEngine === 'mechanical' &&
      result.isNewBeat &&
      tickAudioEngine.shouldPlayContinuousBeat({
        soundEnabled: s.soundEnabled,
        isPlaying: activePlaying,
        powerReservePct: result.powerReservePct,
        speedMultiplier: isBenchLive || isDesignLive || isTestLive ? 1 : s.speedMultiplier,
        crownPosition: activeCrownPos,
        beatRateVph: designBeatRate,
      })
    ) {
      const base = deriveFaultAdjustedBaseline(s)
      const activeBeatErrorMs = isTestLive
        ? computePositionTelemetry({
            movementId: s.design.movementId,
            customBlueprint: activeBp,
            beatRateVph: designBeatRate,
            oilingQualityPct: base.oilingQualityPct,
            hasUnresolvedFaults: base.hasUnresolvedFaults,
            baseRateSecPerDay: base.baseRate,
            baseBeatErrorMs: base.baseBeatError,
            baseMaxAmplitudeDeg: base.baseMaxAmp,
            isOperational: base.isOperational,
            installedPartCount: s.assembly.installedPartIds.length,
            powerReservePct: result.powerReservePct,
            position: s.timegrapher.position,
            liftAngleDeg: s.timegrapher.liftAngleDeg,
            regulatorOffsetSecPerDay: s.timegrapher.regulatorOffsetSecPerDay,
            studOffsetMs: s.timegrapher.studOffsetMs,
          }).beatErrorMs
        : s.assembly.movementHealth.simulatedBeatErrorMs
      const audioDelaySec =
        result.beatPolarity === 'tock' && activeBeatErrorMs > 0.2
          ? Math.min(0.042, (activeBeatErrorMs - 0.15) * 0.016)
          : 0
      tickAudioEngine.triggerBeat(result.beatPolarity, designBeatRate, 1, audioDelaySec)
    }

    const rotorSpin =
      s.activeTab === 'learn' &&
      s.focusSubsystem === 'automatic' &&
      s.isPlaying &&
      activeIsAuto
        ? safeDelta * 1.4
        : 0

    if (
      result.phase !== s.phase ||
      result.powerReservePct !== s.powerReservePct ||
      result.beatCount !== s.beatCount ||
      rotorSpin !== 0 ||
      chronoDelta > 0 ||
      nextSimHour !== s.timegrapher.simHour ||
      nextSimPlaying !== s.timegrapher.simPlaying
    ) {
      set({
        phase: result.phase,
        powerReservePct: result.powerReservePct,
        beatCount: result.beatCount,
        lastBeatPolarity: result.beatPolarity,
        rotorAngleRad: s.rotorAngleRad + rotorSpin,
        chronoElapsedSeconds: nextChronoSec,
        timegrapher:
          nextSimHour !== s.timegrapher.simHour || nextSimPlaying !== s.timegrapher.simPlaying
            ? {
                ...s.timegrapher,
                simHour: nextSimHour,
                simPlaying: nextSimPlaying,
              }
            : s.timegrapher,
      })
    }
  },

  triggerSingleBeat: (targetPolarity) => {
    const s = get()
    const result = stepOneBeat(
      {
        phase: s.phase,
        powerReservePct: s.powerReservePct,
        beatRateVph: s.beatRateVph,
        crownPosition: s.crownPosition,
      },
      targetPolarity,
    )

    if (result.isNewBeat && s.soundEnabled) {
      tickAudioEngine.unlock()
      tickAudioEngine.triggerBeat(result.beatPolarity, s.beatRateVph, 1.05)
    }

    set({
      isPlaying: false,
      phase: result.phase,
      powerReservePct: result.powerReservePct,
      beatCount: result.beatCount,
      lastBeatPolarity: result.beatPolarity,
    })
  },

  resetClockPose: () =>
    set((s) => ({
      phase: INITIAL_PHASE_SECONDS,
      beatCount: Math.floor(
        INITIAL_PHASE_SECONDS * getBeatsPerSecond(s.beatRateVph),
      ),
      lastBeatPolarity: 'tick',
      powerReservePct: 85,
      manualCrownAngleRad: 0,
      crownPosition: 0,
      speedMultiplier: 1,
      explodeAmount: 0,
    })),

  // ---------------------------------------------------------------------------
  // Phase 2: Assembly Bench Actions
  // ---------------------------------------------------------------------------

  setBuildMode: (buildMode) =>
    set((s) => {
      const next = getNextValidSteps(s.assembly.installedPartIds, s.activeCaliberId)[0]
      return {
        assembly: {
          ...s.assembly,
          buildMode,
          selectedTool:
            buildMode === 'guided' && next ? next.requiredTool : s.assembly.selectedTool,
          selectedTrayPartId:
            buildMode === 'guided' && next ? next.id : s.assembly.selectedTrayPartId,
          feedback: {
            type: 'ok',
            message:
              buildMode === 'guided'
                ? 'Guided Mode: Follow the highlighted part & glowing seat target.'
                : buildMode === 'bench'
                  ? 'Bench Mode: Select the proper watchmaker tool and assembly order.'
                  : 'Expert Mode: Seat parts, lubricate ruby jewels with matching oil, and tighten screws.',
            nonce: s.assembly.feedback.nonce + 1,
          },
        },
      }
    }),

  loadBuildPreset: (buildPreset) =>
    set((s) => ({
      assembly: createInitialAssemblySlice(s.assembly.buildMode, buildPreset, s.activeCaliberId),
    })),

  selectTool: (selectedTool) =>
    set((s) => ({
      assembly: {
        ...s.assembly,
        selectedTool,
      },
    })),

  selectTrayPart: (selectedTrayPartId) =>
    set((s) => ({
      assembly: {
        ...s.assembly,
        selectedTrayPartId,
      },
    })),

  attemptInstallPart: (partId) => {
    const s = get()
    const a = s.assembly
    const calId = s.activeCaliberId
    const calSteps = getAssemblyStepsForCaliber(calId)
    const step = getStepById(partId, calId)
    if (!step) return

    if (a.installedPartIds.includes(partId)) {
      set({
        assembly: {
          ...a,
          feedback: {
            type: 'warn',
            message: `${step.shortName} is already seated.`,
            nonce: a.feedback.nonce + 1,
          },
        },
      })
      return
    }

    const installedSet = new Set(a.installedPartIds)

    // Special critical rule: balance_assembly installed before pallet_fork!
    if (partId === 'balance_assembly' && !installedSet.has('pallet_fork')) {
      tickAudioEngine.triggerErrorThud(s.soundEnabled)
      if (a.buildMode === 'expert' && installedSet.has('train_bridge')) {
        const collisionDiag: AssemblyDiagnostic = {
          id: 'collision_balance_before_pallet',
          stepId: 'balance_assembly',
          kind: 'collision',
          mode: 'Expert',
          stepName: step.shortName,
          faultTitle: 'Critical Collision: Balance Before Pallet Fork',
          mechanicalConsequence:
            'Installing the balance assembly before the pallet fork & pallet cock jams the impulse roller pin and risks snapping the balance staff.',
          amplitudeImpactDeg: 180,
          rateImpactSecPerDay: 99,
          resolved: false,
        }
        const nextDiagnostics = upsertDiagnostic(a.diagnostics, collisionDiag)
        // Non-blocking in Expert mode: allow seating so user experiences diagnostic + 1-click Strip recovery
        const nextInstalled = [...a.installedPartIds, partId]
        set({
          assembly: {
            ...a,
            installedPartIds: nextInstalled,
            mistakesCount: a.mistakesCount + 1,
            timerRunning: true,
            diagnostics: nextDiagnostics,
            movementHealth: computeMovementHealth(
              nextInstalled,
              a.oilApplications,
              nextDiagnostics,
              calId,
            ),
            feedback: {
              type: 'error',
              message:
                'CRITICAL: Balance placed before Pallet Fork! Check "What Went Wrong?" to strip and seat the pallet fork first.',
              nonce: a.feedback.nonce + 1,
            },
          },
        })
        return
      }

      const blockedCollisionDiag: AssemblyDiagnostic = {
        id: 'blocked_collision_balance_before_pallet',
        stepId: 'balance_assembly',
        kind: 'blocked_action',
        mode: formatBuildModeLabel(a.buildMode),
        stepName: step.shortName,
        faultTitle: 'Prevented Collision: Balance Before Pallet Fork',
        mechanicalConsequence: step.consequenceIfSkippedOrWrong,
        amplitudeImpactDeg: 0,
        rateImpactSecPerDay: 0,
        resolved: false,
      }
      const nextDiagnostics = upsertDiagnostic(a.diagnostics, blockedCollisionDiag)
      set({
        assembly: {
          ...a,
          mistakesCount: a.mistakesCount + 1,
          timerRunning: true,
          diagnostics: nextDiagnostics,
          movementHealth: computeMovementHealth(
            a.installedPartIds,
            a.oilApplications,
            nextDiagnostics,
            calId,
          ),
          feedback: {
            type: 'error',
            message: step.consequenceIfSkippedOrWrong,
            nonce: a.feedback.nonce + 1,
          },
        },
      })
      return
    }

    // Dependency validation
    const missingDeps = step.dependsOn.filter((d) => !installedSet.has(d))
    if (missingDeps.length > 0) {
      tickAudioEngine.triggerErrorThud(s.soundEnabled)
      const firstMissing = getStepById(missingDeps[0], calId)?.shortName ?? missingDeps[0]
      const seqDiag: AssemblyDiagnostic = {
        id: `blocked_seq_${step.id}`,
        stepId: step.id,
        kind: 'blocked_action',
        mode: formatBuildModeLabel(a.buildMode),
        stepName: step.shortName,
        faultTitle: `Sequence Violation: ${step.shortName}`,
        mechanicalConsequence: `Blocked seating ${step.shortName} out of order — ${firstMissing} must be seated first. ${step.consequenceIfSkippedOrWrong}`,
        amplitudeImpactDeg: 0,
        rateImpactSecPerDay: 0,
        resolved: false,
      }
      set({
        assembly: {
          ...a,
          mistakesCount: a.mistakesCount + 1,
          timerRunning: true,
          diagnostics: upsertDiagnostic(a.diagnostics, seqDiag),
          feedback: {
            type: 'error',
            message: `Out of order: seat ${firstMissing} before installing ${step.shortName}.`,
            nonce: a.feedback.nonce + 1,
          },
        },
      })
      return
    }

    // Tool validation (Guided auto-selects tool cleanly; Bench & Expert enforce watchmaker tool choice)
    const activeTool =
      a.buildMode === 'guided' ? step.requiredTool : a.selectedTool
    const toolAccepted =
      activeTool === step.requiredTool ||
      (a.buildMode === 'expert' &&
        Boolean(step.allowTweezersInExpert) &&
        activeTool === 'tweezers')

    if (!toolAccepted) {
      tickAudioEngine.triggerErrorThud(s.soundEnabled)
      const expectedLabel = getToolLabel(step.requiredTool)
      const usedLabel = getToolLabel(activeTool)
      const extraHint =
        step.requiredTool === 'hand_press'
          ? ' without bending the cannon pinion'
          : step.requiredTool === 'case_opener'
            ? ' to seal the gasket evenly'
            : ''
      const toolReason =
        step.requiredTool === 'hand_press'
          ? 'using tweezers or drivers risks bending the hand post or marring the dial'
          : step.requiredTool === 'case_opener'
            ? 'caseback seals require an indexed wrench to compress gaskets evenly'
            : step.requiredTool === 'screwdriver'
              ? 'tiny fasteners require controlled driver blade torque'
              : 'delicate horology parts require fine tweezers rather than drivers or hand presses'
      const toolDiag: AssemblyDiagnostic = {
        id: `blocked_tool_${step.id}`,
        stepId: step.id,
        kind: 'blocked_action',
        mode: formatBuildModeLabel(a.buildMode),
        stepName: step.shortName,
        faultTitle: `Wrong Tool Used: ${step.shortName}`,
        mechanicalConsequence: `Blocked seating ${step.shortName} with ${usedLabel}. Select ${expectedLabel} — ${toolReason}.`,
        amplitudeImpactDeg: 0,
        rateImpactSecPerDay: 0,
        resolved: false,
      }
      set({
        assembly: {
          ...a,
          mistakesCount: a.mistakesCount + 1,
          timerRunning: true,
          diagnostics: upsertDiagnostic(a.diagnostics, toolDiag),
          feedback: {
            type: 'error',
            message: `Use the ${expectedLabel} instead of ${usedLabel} to seat ${step.shortName}${extraHint}.`,
            nonce: a.feedback.nonce + 1,
          },
        },
      })
      return
    }

    // Seat part cleanly!
    tickAudioEngine.triggerSeatClick(s.soundEnabled)
    const nextInstalled = [...a.installedPartIds, partId]
    let nextOiled = [...a.oiledCheckpointIds]
    let nextOilApps = { ...a.oilApplications }
    let nextScrewed = [...a.tightenedScrewIds]
    let nextDiagnostics = [...a.diagnostics]
    let warnMsg: string | null = null

    if (a.buildMode === 'guided' || a.buildMode === 'bench') {
      // Guided & Bench focus on order & tool selection; auto-complete micro oiling/screws
      if (step.oilCheckpoint && !nextOiled.includes(step.oilCheckpoint.id)) {
        nextOiled.push(step.oilCheckpoint.id)
        nextOilApps[step.oilCheckpoint.id] = step.oilCheckpoint.recommendedOil
      }
      if (step.screwCheckpoint && !nextScrewed.includes(step.screwCheckpoint.id)) {
        nextScrewed.push(step.screwCheckpoint.id)
      }
    } else {
      // Expert Mode: Non-blocking Consequence Diagnostics if uncovered oil/screw checkpoints underneath were skipped!
      for (const prior of calSteps) {
        if (!installedSet.has(prior.id)) continue
        if (
          prior.oilCheckpoint &&
          prior.oilCheckpoint.coveredByStepId === partId &&
          !nextOiled.includes(prior.oilCheckpoint.id)
        ) {
          const cp = prior.oilCheckpoint
          nextDiagnostics = upsertDiagnostic(nextDiagnostics, {
            id: `dry_${cp.id}`,
            stepId: prior.id,
            checkpointId: cp.id,
            kind: 'dry_oil',
            mode: 'Expert',
            stepName: prior.shortName,
            faultTitle: `Dry ${cp.label}`,
            mechanicalConsequence: cp.dryConsequence,
            amplitudeImpactDeg: cp.amplitudePenaltyDeg,
            rateImpactSecPerDay: cp.ratePenaltySecPerDay,
            resolved: false,
          })
          warnMsg = `Warning: ${cp.label} was covered dry — logged to "What Went Wrong?".`
        }
        if (
          prior.screwCheckpoint &&
          prior.screwCheckpoint.coveredByStepId === partId &&
          !nextScrewed.includes(prior.screwCheckpoint.id)
        ) {
          const sc = prior.screwCheckpoint
          nextDiagnostics = upsertDiagnostic(nextDiagnostics, {
            id: `loose_${sc.id}`,
            stepId: prior.id,
            checkpointId: sc.id,
            kind: 'loose_screw',
            mode: 'Expert',
            stepName: prior.shortName,
            faultTitle: `Unfastened ${sc.label}`,
            mechanicalConsequence: sc.looseConsequence,
            amplitudeImpactDeg: sc.amplitudePenaltyDeg,
            rateImpactSecPerDay: sc.ratePenaltySecPerDay,
            resolved: false,
          })
          warnMsg = `Warning: ${sc.label} left unfastened beneath ${step.shortName}.`
        }
      }
    }

    // Resolve prior blocked attempts for this step (and balance collision if pallet_fork was seated)
    nextDiagnostics = nextDiagnostics.map((d) => {
      if (d.stepId === partId && d.kind === 'blocked_action') {
        return { ...d, resolved: true }
      }
      if (
        partId === 'pallet_fork' &&
        (d.id === 'collision_balance_before_pallet' ||
          d.id === 'blocked_collision_balance_before_pallet')
      ) {
        return { ...d, resolved: true }
      }
      return d
    })

    const nextValid = getNextValidSteps(nextInstalled, calId)
    const nextStep = nextValid[0]
    const allDone = nextInstalled.length === calSteps.length
    const nextSide: 'movement' | 'dial' = nextStep
      ? nextStep.side
      : step.side

    const nextHealth = computeMovementHealth(
      nextInstalled,
      nextOilApps,
      nextDiagnostics,
      calId,
    )

    const nextToolAction: AssemblyToolAction | null =
      partId === 'hands_hm' || partId === 'hand_sec'
        ? {
            kind: 'hand_press',
            pos: [0, -1.05, 0],
            nonce: (a.lastToolAction?.nonce ?? 0) + 1,
          }
        : a.lastToolAction

    set({
      assembly: {
        ...a,
        installedPartIds: nextInstalled,
        oiledCheckpointIds: nextOiled,
        oilApplications: nextOilApps,
        tightenedScrewIds: nextScrewed,
        diagnostics: nextDiagnostics,
        movementHealth: nextHealth,
        timerRunning: !allDone,
        cameraSide: nextSide,
        inspectedStepId: step.id,
        selectedTool:
          a.buildMode === 'guided' && nextStep
            ? nextStep.requiredTool
            : activeTool,
        selectedTrayPartId:
          a.buildMode === 'guided' && nextStep ? nextStep.id : null,
        lastToolAction: nextToolAction,
        lastSeatEvent: {
          stepId: step.id,
          pos: step.targetPos,
          nonce: (a.lastSeatEvent?.nonce ?? 0) + 1,
        },
        feedback: {
          type: warnMsg ? 'warn' : 'ok',
          message:
            warnMsg ??
            (allDone
              ? `Complete ${findCaliber(calId).shortName} assembly sealed! Review your Calibre Build Summary.`
              : a.buildMode === 'expert' && (step.oilCheckpoint || step.screwCheckpoint)
                ? `Seated ${step.shortName}. ${step.screwCheckpoint ? 'Tighten screw with Screwdriver' : ''}${step.screwCheckpoint && step.oilCheckpoint ? ' & ' : ''}${step.oilCheckpoint ? `oil ${step.oilCheckpoint.label} (${getToolLabel(step.oilCheckpoint.recommendedOil)})` : ''}.`
                : `Seated ${step.shortName}. Next: ${nextStep?.shortName ?? 'Complete'}.`),
          nonce: a.feedback.nonce + 1,
        },
      },
    })
  },

  attemptOilPoint: (checkpointId) => {
    const s = get()
    const a = s.assembly
    const calId = s.activeCaliberId
    const calSteps = getAssemblyStepsForCaliber(calId)
    const step = calSteps.find((st) => st.oilCheckpoint?.id === checkpointId)
    const cp = step?.oilCheckpoint
    if (!step || !cp) return

    if (a.selectedTool !== 'oiler_light' && a.selectedTool !== 'oiler_heavy') {
      tickAudioEngine.triggerErrorThud(s.soundEnabled)
      const oilToolDiag: AssemblyDiagnostic = {
        id: `blocked_oil_tool_${cp.id}`,
        stepId: step.id,
        checkpointId: cp.id,
        kind: 'blocked_action',
        mode: formatBuildModeLabel(a.buildMode),
        stepName: step.shortName,
        faultTitle: `Wrong Tool for Lubrication: ${cp.label}`,
        mechanicalConsequence: `Selected ${getToolLabel(a.selectedTool)} instead of ${getToolLabel(cp.recommendedOil)}. Oiling ${cp.label} requires an oiler applicator tip to meter clean micro-drops.`,
        amplitudeImpactDeg: 0,
        rateImpactSecPerDay: 0,
        resolved: false,
      }
      set({
        assembly: {
          ...a,
          mistakesCount: a.mistakesCount + 1,
          diagnostics: upsertDiagnostic(a.diagnostics, oilToolDiag),
          feedback: {
            type: 'error',
            message: `Select ${getToolLabel(cp.recommendedOil)} to lubricate ${cp.label}.`,
            nonce: a.feedback.nonce + 1,
          },
        },
      })
      return
    }

    tickAudioEngine.triggerOilDrop(s.soundEnabled)
    const isCorrectOil = a.selectedTool === cp.recommendedOil
    const nextOiled = a.oiledCheckpointIds.includes(cp.id)
      ? a.oiledCheckpointIds
      : [...a.oiledCheckpointIds, cp.id]
    const nextOilApps = { ...a.oilApplications, [cp.id]: a.selectedTool }

    // Resolve any prior dry, wrong-oil, or blocked diagnostic on this point; log wrong-oil if mismatched!
    let nextDiagnostics = a.diagnostics.map((d) =>
      d.checkpointId === cp.id &&
      (d.kind === 'dry_oil' ||
        d.kind === 'wrong_oil' ||
        d.kind === 'blocked_action')
        ? { ...d, resolved: true }
        : d,
    )

    if (!isCorrectOil) {
      nextDiagnostics = upsertDiagnostic(nextDiagnostics, {
        id: `wrong_oil_${cp.id}`,
        stepId: step.id,
        checkpointId: cp.id,
        kind: 'wrong_oil',
        mode: formatBuildModeLabel(a.buildMode),
        stepName: step.shortName,
        faultTitle: `Wrong Oil Viscosity on ${cp.label}`,
        mechanicalConsequence: cp.wrongOilConsequence,
        amplitudeImpactDeg: cp.wrongOilAmplitudePenaltyDeg,
        rateImpactSecPerDay: cp.wrongOilRatePenaltySecPerDay,
        resolved: false,
      })
    }

    const nextHealth = computeMovementHealth(
      a.installedPartIds,
      nextOilApps,
      nextDiagnostics,
      calId,
    )

    set({
      assembly: {
        ...a,
        oiledCheckpointIds: nextOiled,
        oilApplications: nextOilApps,
        mistakesCount: isCorrectOil ? a.mistakesCount : a.mistakesCount + 1,
        diagnostics: nextDiagnostics,
        movementHealth: nextHealth,
        lastToolAction: {
          kind: 'oil',
          pos: cp.jewelPos,
          colorHex: a.selectedTool === 'oiler_light' ? '#4BAFA7' : '#F59E0B',
          nonce: (a.lastToolAction?.nonce ?? 0) + 1,
        },
        feedback: {
          type: isCorrectOil ? 'ok' : 'warn',
          message: isCorrectOil
            ? `Applied ${getToolLabel(cp.recommendedOil)} to ${cp.label}.`
            : `Wrong viscosity! Used ${getToolLabel(a.selectedTool)} instead of ${getToolLabel(cp.recommendedOil)} on ${cp.label}.`,
          nonce: a.feedback.nonce + 1,
        },
      },
    })
  },

  attemptTightenScrew: (screwId) => {
    const s = get()
    const a = s.assembly
    const calId = s.activeCaliberId
    const calSteps = getAssemblyStepsForCaliber(calId)
    const step = calSteps.find((st) => st.screwCheckpoint?.id === screwId)
    const sc = step?.screwCheckpoint
    if (!step || !sc) return

    if (a.selectedTool !== 'screwdriver') {
      tickAudioEngine.triggerErrorThud(s.soundEnabled)
      const screwToolDiag: AssemblyDiagnostic = {
        id: `blocked_screw_tool_${sc.id}`,
        stepId: step.id,
        checkpointId: sc.id,
        kind: 'blocked_action',
        mode: formatBuildModeLabel(a.buildMode),
        stepName: step.shortName,
        faultTitle: `Wrong Tool for Fastener: ${sc.label}`,
        mechanicalConsequence: `Selected ${getToolLabel(a.selectedTool)} instead of the Screwdriver. Turning bridge screws without a fitted screwdriver blade risks slipping and marring bridges.`,
        amplitudeImpactDeg: 0,
        rateImpactSecPerDay: 0,
        resolved: false,
      }
      set({
        assembly: {
          ...a,
          mistakesCount: a.mistakesCount + 1,
          diagnostics: upsertDiagnostic(a.diagnostics, screwToolDiag),
          feedback: {
            type: 'error',
            message: `Select the Screwdriver to tighten ${sc.label}.`,
            nonce: a.feedback.nonce + 1,
          },
        },
      })
      return
    }

    tickAudioEngine.triggerScrewTurn(s.soundEnabled)
    const nextScrewed = a.tightenedScrewIds.includes(sc.id)
      ? a.tightenedScrewIds
      : [...a.tightenedScrewIds, sc.id]
    const nextDiagnostics = a.diagnostics.map((d) =>
      d.checkpointId === sc.id &&
      (d.kind === 'loose_screw' || d.kind === 'blocked_action')
        ? { ...d, resolved: true }
        : d,
    )
    const nextHealth = computeMovementHealth(
      a.installedPartIds,
      a.oilApplications,
      nextDiagnostics,
      calId,
    )

    set({
      assembly: {
        ...a,
        tightenedScrewIds: nextScrewed,
        diagnostics: nextDiagnostics,
        movementHealth: nextHealth,
        lastToolAction: {
          kind: 'screw',
          pos: sc.screwPos,
          nonce: (a.lastToolAction?.nonce ?? 0) + 1,
        },
        feedback: {
          type: 'ok',
          message: `Tightened ${sc.label} flush.`,
          nonce: a.feedback.nonce + 1,
        },
      },
    })
  },

  stripAndFixDiagnostic: (diagnosticId) => {
    const s = get()
    const a = s.assembly
    const calId = s.activeCaliberId
    const calSteps = getAssemblyStepsForCaliber(calId)
    const diag = a.diagnostics.find((d) => d.id === diagnosticId)
    if (!diag) return

    const targetStep = getStepById(diag.stepId, calId)
    if (!targetStep) return

    const stripFromOrder =
      diag.kind === 'collision' ? targetStep.order : targetStep.order + 1
    const keptStepIds = a.installedPartIds.filter((id) => {
      const st = getStepById(id, calId)
      return st ? st.order < stripFromOrder : true
    })
    const keptSet = new Set(keptStepIds)

    const nextOilApps = { ...a.oilApplications }
    let nextOiled = a.oiledCheckpointIds.filter((cid) => {
      const owner = calSteps.find((st) => st.oilCheckpoint?.id === cid)
      return owner ? keptSet.has(owner.id) : false
    })
    if (diag.kind === 'wrong_oil' && diag.checkpointId) {
      nextOiled = nextOiled.filter((id) => id !== diag.checkpointId)
      delete nextOilApps[diag.checkpointId]
    }

    const nextScrewed = a.tightenedScrewIds.filter((sid) => {
      const owner = calSteps.find((st) => st.screwCheckpoint?.id === sid)
      return owner ? keptSet.has(owner.id) : false
    })

    const nextDiagnostics = a.diagnostics.map((d) =>
      d.id === diagnosticId || !keptSet.has(d.stepId)
        ? { ...d, resolved: true }
        : d,
    )

    const recommendedTool: AssemblyToolId =
      diag.kind === 'loose_screw'
        ? 'screwdriver'
        : targetStep.oilCheckpoint?.recommendedOil ?? 'tweezers'

    set({
      assembly: {
        ...a,
        installedPartIds: keptStepIds,
        oiledCheckpointIds: nextOiled,
        oilApplications: nextOilApps,
        tightenedScrewIds: nextScrewed,
        diagnostics: nextDiagnostics,
        benchRunning: keptSet.has(getOperationalStepId(calId)) ? a.benchRunning : false,
        cameraSide: targetStep.side,
        selectedTool: recommendedTool,
        movementHealth: computeMovementHealth(
          keptStepIds,
          nextOilApps,
          nextDiagnostics,
          calId,
        ),
        feedback: {
          type: 'ok',
          message:
            diag.kind === 'collision'
              ? 'Stripped Balance Cock — now install Pallet Fork & Pallet Cock first.'
              : `Stripped covering layers over ${targetStep.shortName}. Apply ${getToolLabel(recommendedTool)} on the exposed point.`,
          nonce: a.feedback.nonce + 1,
        },
      },
    })
  },

  clearDiagnosticsLog: () =>
    set((s) => ({
      assembly: {
        ...s.assembly,
        diagnostics: s.assembly.diagnostics.filter(
          (d) => !d.resolved && d.kind !== 'blocked_action',
        ),
      },
    })),

  toggleBenchRunning: () =>
    set((s) => {
      if (!s.assembly.movementHealth.isOperational) return s
      const nextRunning = !s.assembly.benchRunning
      if (nextRunning && s.soundEnabled) {
        tickAudioEngine.unlock()
      }
      return {
        powerReservePct:
          nextRunning && s.powerReservePct < 20 ? 85 : s.powerReservePct,
        assembly: {
          ...s.assembly,
          benchRunning: nextRunning,
        },
      }
    }),

  setBenchRunning: (benchRunning) =>
    set((s) => ({
      assembly: {
        ...s.assembly,
        benchRunning: s.assembly.movementHealth.isOperational ? benchRunning : false,
      },
    })),

  setBenchCameraSide: (cameraSide) =>
    set((s) => ({
      assembly: {
        ...s.assembly,
        cameraSide,
      },
    })),

  setInspectedStepId: (inspectedStepId) =>
    set((s) => ({
      assembly: {
        ...s.assembly,
        inspectedStepId,
      },
    })),

  setReplayActive: (replayActive) =>
    set((s) => ({
      assembly: {
        ...s.assembly,
        replayActive,
      },
    })),

  applyReplayStep: (stepId) => {
    const s = get()
    const calId = s.activeCaliberId
    const calSteps = getAssemblyStepsForCaliber(calId)
    const step = getStepById(stepId, calId)
    if (!step) return
    const a = s.assembly
    if (a.installedPartIds.includes(stepId)) return
    const nextInstalled = [...a.installedPartIds, stepId]
    const nextOiled = [...a.oiledCheckpointIds]
    const nextOilApps = { ...a.oilApplications }
    const nextScrewed = [...a.tightenedScrewIds]
    if (step.oilCheckpoint && !nextOiled.includes(step.oilCheckpoint.id)) {
      nextOiled.push(step.oilCheckpoint.id)
      nextOilApps[step.oilCheckpoint.id] = step.oilCheckpoint.recommendedOil
    }
    if (step.screwCheckpoint && !nextScrewed.includes(step.screwCheckpoint.id)) {
      nextScrewed.push(step.screwCheckpoint.id)
    }
    tickAudioEngine.triggerSeatClick(s.soundEnabled)
    set({
      assembly: {
        ...a,
        installedPartIds: nextInstalled,
        oiledCheckpointIds: nextOiled,
        oilApplications: nextOilApps,
        tightenedScrewIds: nextScrewed,
        cameraSide: step.side,
        inspectedStepId: step.id,
        movementHealth: computeMovementHealth(nextInstalled, nextOilApps, a.diagnostics, calId),
        lastSeatEvent: {
          stepId: step.id,
          pos: step.targetPos,
          nonce: (a.lastSeatEvent?.nonce ?? 0) + 1,
        },
        feedback: {
          type: 'ok',
          message: `Replaying Step ${step.order}/${calSteps.length}: ${step.shortName}`,
          nonce: a.feedback.nonce + 1,
        },
      },
    })
  },

  tickBenchTimer: (deltaSeconds) =>
    set((s) => {
      if (!s.assembly.timerRunning || s.activeTab !== 'build') return s
      return {
        assembly: {
          ...s.assembly,
          elapsedSeconds: s.assembly.elapsedSeconds + clamp(deltaSeconds, 0, 1),
        },
      }
    }),

  toggleBenchTimer: () =>
    set((s) => ({
      assembly: {
        ...s.assembly,
        timerRunning: !s.assembly.timerRunning,
      },
    })),

  undoLastStep: () =>
    set((s) => {
      const a = s.assembly
      const minKeep =
        a.buildPreset === 'ten_min_service'
          ? getTenMinServicePreinstalledIds(s.activeCaliberId).length
          : 0
      if (a.installedPartIds.length <= minKeep) return s

      const removedId = a.installedPartIds[a.installedPartIds.length - 1]
      const calId = s.activeCaliberId
      const nextInstalled = a.installedPartIds.slice(0, -1)
      const removedStep = getStepById(removedId, calId)

      const nextOilApps = { ...a.oilApplications }
      let nextOiled = [...a.oiledCheckpointIds]
      if (removedStep?.oilCheckpoint) {
        nextOiled = nextOiled.filter((id) => id !== removedStep.oilCheckpoint!.id)
        delete nextOilApps[removedStep.oilCheckpoint.id]
      }
      let nextScrewed = [...a.tightenedScrewIds]
      if (removedStep?.screwCheckpoint) {
        nextScrewed = nextScrewed.filter((id) => id !== removedStep.screwCheckpoint!.id)
      }
      const nextDiagnostics = a.diagnostics.filter((d) => d.stepId !== removedId)
      const nextStep = getNextValidSteps(nextInstalled, calId)[0]

      return {
        assembly: {
          ...a,
          installedPartIds: nextInstalled,
          oiledCheckpointIds: nextOiled,
          oilApplications: nextOilApps,
          tightenedScrewIds: nextScrewed,
          diagnostics: nextDiagnostics,
          benchRunning: nextInstalled.includes(getOperationalStepId(calId))
            ? a.benchRunning
            : false,
          cameraSide: nextStep?.side ?? 'movement',
          selectedTool:
            a.buildMode === 'guided' && nextStep
              ? nextStep.requiredTool
              : a.selectedTool,
          selectedTrayPartId:
            a.buildMode === 'guided' && nextStep ? nextStep.id : null,
          movementHealth: computeMovementHealth(
            nextInstalled,
            nextOilApps,
            nextDiagnostics,
            calId,
          ),
          feedback: {
            type: 'ok',
            message: `Removed ${removedStep?.shortName ?? removedId}.`,
            nonce: a.feedback.nonce + 1,
          },
        },
      }
    }),

  resetAssembly: () =>
    set((s) => ({
      assembly: createInitialAssemblySlice(
        s.assembly.buildMode,
        s.assembly.buildPreset,
        s.activeCaliberId,
      ),
    })),

  autoCompleteRemaining: () =>
    set((s) => {
      const a = s.assembly
      const calId = s.activeCaliberId
      const calSteps = getAssemblyStepsForCaliber(calId)
      const nextInstalled = [...a.installedPartIds]
      const nextOiled = [...a.oiledCheckpointIds]
      const nextOilApps = { ...a.oilApplications }
      const nextScrewed = [...a.tightenedScrewIds]

      // Remove any collision blocker if present
      const resolvedDiagnostics = a.diagnostics.map((d) => ({ ...d, resolved: true }))

      for (const step of calSteps) {
        if (!nextInstalled.includes(step.id)) {
          nextInstalled.push(step.id)
        }
        if (step.oilCheckpoint && !nextOiled.includes(step.oilCheckpoint.id)) {
          nextOiled.push(step.oilCheckpoint.id)
          nextOilApps[step.oilCheckpoint.id] = step.oilCheckpoint.recommendedOil
        }
        if (step.screwCheckpoint && !nextScrewed.includes(step.screwCheckpoint.id)) {
          nextScrewed.push(step.screwCheckpoint.id)
        }
      }

      tickAudioEngine.triggerSeatClick(s.soundEnabled)

      return {
        assembly: {
          ...a,
          installedPartIds: nextInstalled,
          oiledCheckpointIds: nextOiled,
          oilApplications: nextOilApps,
          tightenedScrewIds: nextScrewed,
          diagnostics: resolvedDiagnostics,
          timerRunning: false,
          replayActive: false,
          cameraSide: 'movement',
          inspectedStepId: 'case_caseback',
          selectedTrayPartId: null,
          movementHealth: computeMovementHealth(
            nextInstalled,
            nextOilApps,
            resolvedDiagnostics,
            calId,
          ),
          feedback: {
            type: 'ok',
            message: `All ${calSteps.length} ${findCaliber(calId).shortName} sub-assemblies completed and lubricated.`,
            nonce: a.feedback.nonce + 1,
          },
        },
      }
    }),

  // ---------------------------------------------------------------------------
  // Phase 3: Custom Design Studio Actions
  // ---------------------------------------------------------------------------

  updateDesign: (partial) =>
    set((s) => {
      const next: DesignStateSlice = { ...s.design, ...partial }
      let nextBeatRate: BeatRateVph = s.beatRateVph
      let nextCaliber: CaliberId = s.selectedCaliber
      let nextActiveCaliberId: LearnableCaliberId = s.activeCaliberId
      let nextLiftAngle = s.timegrapher.liftAngleDeg
      let nextHorizon = s.timegrapher.reserveHorizonHours

      if (partial.compatibleOnly === true) {
        const curCase = findCase(next.caseId)
        const curMov = findMovement(next.movementId)
        next.handPostFamily = curMov.handPostFamily
        if (curMov.handPostsMm.seconds === null) next.showSecondsHand = false
        if (!curCase.supportsBezel && !curCase.supportsTachymeter) {
          next.bezelId = 'bezel_smooth'
        }
        if (!curCase.supportsChapterRing) {
          next.chapterRingId = 'ring_none'
        }
        if (findStrap(next.strapId).widthMm !== curCase.lugWidthMm) {
          next.strapId =
            curCase.lugWidthMm === 19
              ? 'strap_espresso_19'
              : curCase.lugWidthMm === 22
                ? 'strap_observatory_22'
                : 'strap_black_leather'
        }
        if (curCase.shape === 'rectangular' && curMov.shape === 'round') {
          next.movementId = 'cb_q02'
          next.dialSizeProfile = curCase.id === 'case_rect_25' ? 'rect_19_6' : 'rect_21_6'
          next.handPostFamily = 'quartz'
          next.showSecondsHand = false
          nextCaliber = 'rect_quartz_compact'
        }
      }

      if (partial.showDateWindow === false) {
        next.showDateMagnifier = false
      }

      if (partial.movementId) {
        const m = findMovement(partial.movementId)
        const cal = findCaliber(m.id)
        if (m.beatRateVph === 28800) {
          nextBeatRate = 28800
          nextCaliber = 'high_beat_28800'
        } else if (m.beatRateVph === 25200) {
          nextBeatRate = 25200
          nextCaliber = 'cb_216a'
        } else if (m.beatRateVph === 21600) {
          nextBeatRate = 21600
          nextCaliber = 'cb_216a'
        } else {
          nextCaliber = 'rect_quartz_compact'
        }

        if (cal.id !== 'cb_q02') {
          nextActiveCaliberId = cal.id as LearnableCaliberId
          nextLiftAngle = cal.liftAngleDeg || 52
          nextHorizon =
            cal.id === 'cb_160r' || cal.id === 'cb_eg72' ? 168 : 48
        }

        // In Compatible Only mode, align hand posts, seconds toggle, and caliber defaults
        if (next.compatibleOnly) {
          next.handPostFamily = m.handPostFamily
          next.showSecondsHand =
            m.id === 'cb_160r' || m.id === 'cb_ot4'
              ? false
              : m.handPostsMm.seconds !== null
          if (!m.isMechanical || m.id === 'cb_ot4') {
            next.showDateWindow = m.id === 'cb_q10' || m.id === 'cb_eg72' ? next.showDateWindow : false
            if (!m.isMechanical) next.showDateMagnifier = false
          }
          if (!s.hasCustomDialText) {
            next.dialText = {
              ...next.dialText,
              line1: 'CALIBREBENCH',
              line2: deriveDefaultDialTextLine2(m.id),
            }
          }
          next.autoMatchNotice = `Synced ${cal.shortName} · ${cal.reserveLabel} & ${m.handPostFamily.toUpperCase()} posts`
        }
      }

      // In Compatible Only mode, keep dial profile, calibre, bezel, date & strap cleanly matched when switching case
      if (partial.caseId && next.compatibleOnly) {
        const c = findCase(partial.caseId)
        const currentStrap = findStrap(next.strapId)
        const ensureLugStrap = (targetWidth: number, preferred: StrapCatalogId): StrapCatalogId =>
          currentStrap.widthMm === targetWidth ? next.strapId : preferred

        if (c.id === 'case_rect_25') {
          next.dialSizeProfile = 'rect_19_6'
          next.movementId = 'cb_q02'
          next.handPostFamily = 'quartz'
          next.showSecondsHand = false
          next.showDateWindow = false
          next.showDateMagnifier = false
          next.bezelId = 'bezel_smooth'
          next.chapterRingId = 'ring_none'
          next.strapId = 'strap_espresso_19'
          nextCaliber = 'rect_quartz_compact'
          if (
            next.dialId === 'open_heart_onyx' ||
            next.dialId === 'aventurine_cosmos' ||
            next.dialId === 'panda_chrono_white' ||
            next.dialId === 'frosted_drift'
          ) {
            next.dialId = 'champagne_gilt'
          }
          next.handShape = 'dauphine'
          if (!s.hasCustomDialText) {
            next.dialText = { ...next.dialText, line1: 'CALIBREBENCH', line2: deriveDefaultDialTextLine2('cb_q02') }
          }
          next.autoMatchNotice = 'Auto-matched Brancard 19.6×24.4 dial, Slim Quartz & 19 mm strap'
        } else if (c.id === 'case_rect_28') {
          next.dialSizeProfile = 'rect_21_6'
          next.movementId = 'cb_q02'
          next.handPostFamily = 'quartz'
          next.showSecondsHand = false
          next.showDateWindow = false
          next.showDateMagnifier = false
          next.bezelId = 'bezel_smooth'
          next.chapterRingId = 'ring_none'
          next.strapId = ensureLugStrap(20, 'strap_black_leather')
          nextCaliber = 'rect_quartz_compact'
          if (
            next.dialId === 'open_heart_onyx' ||
            next.dialId === 'aventurine_cosmos' ||
            next.dialId === 'panda_chrono_white' ||
            next.dialId === 'frosted_drift'
          ) {
            next.dialId = 'oxblood_lacquer'
          }
          if (!s.hasCustomDialText) {
            next.dialText = { ...next.dialText, line1: 'CALIBREBENCH', line2: deriveDefaultDialTextLine2('cb_q02') }
          }
          next.autoMatchNotice = 'Auto-matched Brancard Large dial, Slim Quartz & 20 mm strap'
        } else if (c.id === 'case_observatory_47') {
          next.dialSizeProfile = 'round_36_0'
          next.movementId = 'cb_ot4'
          next.handPostFamily = 'cb_std'
          next.dialId = 'aventurine_cosmos'
          next.indexStyle = 'sterile'
          next.showSecondsHand = false
          next.showDateWindow = false
          next.showDateMagnifier = false
          next.bezelId = 'bezel_smooth'
          next.chapterRingId = 'ring_none'
          next.strapId = 'strap_observatory_22'
          nextBeatRate = 21600
          nextCaliber = 'cb_216a'
          nextActiveCaliberId = 'cb_ot4'
          nextLiftAngle = 52
          nextHorizon = 48
          if (!s.hasCustomDialText) {
            next.dialText = { ...next.dialText, line1: 'CALIBREBENCH', line2: deriveDefaultDialTextLine2('cb_ot4') }
          }
          next.autoMatchNotice = 'Auto-matched Observatory 36 mm Aventurine stage, CB-OT4 & 22 mm strap'
        } else if (c.id === 'case_quartz_field_38') {
          next.dialSizeProfile = 'round_28_5'
          next.movementId = 'cb_q10'
          next.handPostFamily = 'quartz'
          next.showSecondsHand = true
          next.showDateMagnifier = false
          next.bezelId = 'bezel_smooth'
          next.chapterRingId = 'ring_none'
          next.strapId = ensureLugStrap(20, 'strap_black_leather')
          if (
            next.dialId === 'aventurine_cosmos' ||
            next.dialId === 'open_heart_onyx' ||
            next.dialId === 'panda_chrono_white'
          ) {
            next.dialId = 'matte_black'
          }
          nextCaliber = 'cb_216a'
          nextActiveCaliberId = 'cb_q10'
          nextHorizon = 48
          if (!s.hasCustomDialText) {
            next.dialText = { ...next.dialText, line1: 'CALIBREBENCH', line2: deriveDefaultDialTextLine2('cb_q10') }
          }
          next.autoMatchNotice = 'Auto-matched Slim Quartz 38 mm, CB-Q10 & 1.20/0.70 mm posts'
        } else if (c.id === 'case_panda_chrono_39') {
          next.dialSizeProfile = 'round_28_5'
          next.movementId = 'cb_hc5'
          next.handPostFamily = 'cb_std'
          next.showSecondsHand = true
          next.showDateWindow = false
          next.showDateMagnifier = false
          next.bezelId = 'bezel_tachymeter'
          next.chapterRingId = 'ring_none'
          next.dialId = 'panda_chrono_white'
          next.strapId = ensureLugStrap(20, 'strap_steel_bracelet')
          nextCaliber = 'cb_216a'
          nextActiveCaliberId = 'cb_hc5'
          nextHorizon = 48
          if (!s.hasCustomDialText) {
            next.dialText = { ...next.dialText, line1: 'CALIBREBENCH', line2: deriveDefaultDialTextLine2('cb_hc5') }
          }
          next.autoMatchNotice = 'Auto-matched Racing Panda Chrono 39 mm, CB-HC5 & Tachymeter Bezel'
        } else if (c.id === 'case_mirror_40') {
          next.dialSizeProfile = 'round_28_5'
          next.movementId = 'cb_eg72'
          next.handPostFamily = 'cb_std'
          next.showSecondsHand = true
          next.showDateMagnifier = false
          next.bezelId = 'bezel_smooth'
          next.chapterRingId = 'ring_none'
          next.dialId = 'frosted_drift'
          next.strapId = ensureLugStrap(20, 'strap_steel_bracelet')
          nextCaliber = 'cb_216a'
          nextActiveCaliberId = 'cb_eg72'
          nextHorizon = 168
          if (!s.hasCustomDialText) {
            next.dialText = { ...next.dialText, line1: 'CALIBREBENCH', line2: deriveDefaultDialTextLine2('cb_eg72') }
          }
          next.autoMatchNotice = 'Auto-matched Mirror-Bevel 40 mm, CB-EG72 & Frosted Drift Dial'
        } else if (c.id === 'case_ultrathin_38') {
          next.dialSizeProfile = 'round_28_5'
          next.movementId = 'cb_33u'
          next.handPostFamily = 'cb_std'
          next.showSecondsHand = true
          next.showDateMagnifier = false
          next.bezelId = 'bezel_smooth'
          next.chapterRingId = 'ring_none'
          next.strapId = ensureLugStrap(20, 'strap_black_leather')
          if (next.dialId === 'aventurine_cosmos' || next.dialId === 'panda_chrono_white') {
            next.dialId = 'porcelain_white'
          }
          nextBeatRate = 28800
          nextCaliber = 'high_beat_28800'
          nextActiveCaliberId = 'cb_33u'
          nextLiftAngle = 50
          nextHorizon = 48
          if (!s.hasCustomDialText) {
            next.dialText = { ...next.dialText, line1: 'CALIBREBENCH', line2: deriveDefaultDialTextLine2('cb_33u') }
          }
          next.autoMatchNotice = 'Auto-matched 3.3 mm Ultra-Thin CB-33U calibre & 20 mm dress strap'
        } else if (c.id === 'case_fluted_40') {
          next.dialSizeProfile = 'round_28_5'
          const curMov = findMovement(next.movementId)
          const fitsFluted =
            curMov.shape === 'round' &&
            !curMov.isOrbitalTourbillon &&
            !curMov.isChronograph &&
            curMov.engineType !== 'quartz' &&
            (curMov.diameterMm ?? 30) + 0.6 <= (c.cavityDiameterMm ?? 30.2)
          if (!fitsFluted) {
            next.movementId = 'cb_288'
          }
          const finalMov = findMovement(next.movementId)
          const finalCal = findCaliber(finalMov.id)
          next.handPostFamily = finalMov.handPostFamily
          next.showSecondsHand = finalMov.handPostsMm.seconds !== null
          next.bezelId = 'bezel_fluted'
          next.chapterRingId = 'ring_none'
          next.strapId = ensureLugStrap(20, 'strap_five_link')
          if (next.dialId === 'aventurine_cosmos' || next.dialId === 'panda_chrono_white') {
            next.dialId = 'sunburst_champagne_fluted'
          }
          nextBeatRate =
            finalMov.beatRateVph === 28800
              ? 28800
              : finalMov.beatRateVph === 25200
                ? 25200
                : 21600
          nextCaliber = nextBeatRate === 28800 ? 'high_beat_28800' : 'cb_216a'
          if (finalCal.id !== 'cb_q02') {
            nextActiveCaliberId = finalCal.id as LearnableCaliberId
            nextLiftAngle = finalCal.liftAngleDeg || 52
            nextHorizon = finalCal.id === 'cb_160r' || finalCal.id === 'cb_eg72' ? 168 : 48
          }
          next.dialText = { ...next.dialText, line2: 'CHRONOMETER 28,800' }
          next.autoMatchNotice = `Auto-matched 72-Flute Bezel, ${finalCal.shortName} & ${c.lugWidthMm} mm strap`
        } else if (c.id === 'case_wave_diver_41') {
          next.dialSizeProfile = 'round_28_5'
          const curMov = findMovement(next.movementId)
          const fitsWaveDiver =
            curMov.shape === 'round' &&
            !curMov.isOrbitalTourbillon &&
            !curMov.isChronograph &&
            curMov.engineType !== 'quartz' &&
            (curMov.diameterMm ?? 30) + 0.6 <= (c.cavityDiameterMm ?? 31.2)
          if (!fitsWaveDiver) {
            next.movementId = 'cb_252'
          }
          const finalMov = findMovement(next.movementId)
          const finalCal = findCaliber(finalMov.id)
          next.handPostFamily = finalMov.handPostFamily
          next.showSecondsHand = finalMov.handPostsMm.seconds !== null
          if (next.bezelId === 'bezel_fluted' || next.bezelId === 'bezel_tachymeter') {
            next.bezelId = 'bezel_dive_black'
          }
          next.strapId = ensureLugStrap(20, 'strap_steel_bracelet')
          if (next.dialId === 'aventurine_cosmos' || next.dialId === 'panda_chrono_white') {
            next.dialId = 'wave_diver_blue'
          }
          nextBeatRate =
            finalMov.beatRateVph === 28800
              ? 28800
              : finalMov.beatRateVph === 25200
                ? 25200
                : 21600
          nextCaliber = nextBeatRate === 28800 ? 'high_beat_28800' : 'cb_216a'
          if (finalCal.id !== 'cb_q02') {
            nextActiveCaliberId = finalCal.id as LearnableCaliberId
            nextLiftAngle = finalCal.liftAngleDeg || 52
            nextHorizon = finalCal.id === 'cb_160r' || finalCal.id === 'cb_eg72' ? 168 : 48
          }
          next.autoMatchNotice = `Auto-matched Scalloped Diver 41 mm, ${finalCal.shortName} & 20 mm strap`
        } else if (c.id === 'case_atelier_40') {
          next.dialSizeProfile = 'round_28_5'
          const curMov = findMovement(next.movementId)
          const fitsAtelier =
            curMov.shape === 'round' && !curMov.isOrbitalTourbillon && !curMov.isChronograph && curMov.engineType !== 'quartz'
          if (!fitsAtelier) {
            next.movementId = 'cb_160r'
          }
          const finalMov = findMovement(next.movementId)
          const finalCal = findCaliber(finalMov.id)
          next.handPostFamily = finalMov.handPostFamily
          next.showSecondsHand = finalMov.id === 'cb_160r' ? false : true
          next.bezelId = 'bezel_smooth'
          next.chapterRingId = 'ring_none'
          next.strapId = ensureLugStrap(20, 'strap_black_leather')
          if (next.dialId === 'aventurine_cosmos' || next.dialId === 'panda_chrono_white') {
            next.dialId = 'guilloche_silver'
          }
          nextBeatRate =
            finalMov.beatRateVph === 28800
              ? 28800
              : finalMov.beatRateVph === 25200
                ? 25200
                : 21600
          nextCaliber = nextBeatRate === 28800 ? 'high_beat_28800' : 'cb_216a'
          if (finalCal.id !== 'cb_q02') {
            nextActiveCaliberId = finalCal.id as LearnableCaliberId
            nextLiftAngle = finalCal.liftAngleDeg || 52
            nextHorizon = finalCal.id === 'cb_160r' || finalCal.id === 'cb_eg72' ? 168 : 48
          }
          next.autoMatchNotice = `Auto-matched Haute Horlogerie 40 mm, ${finalCal.shortName} & 20 mm strap`
        } else {
          // case_field_40 or case_dress_36
          next.dialSizeProfile = 'round_28_5'
          const curMov = findMovement(next.movementId)
          const calOd = curMov.diameterMm ?? 99
          const fitsStd =
            curMov.shape === 'round' &&
            !curMov.isOrbitalTourbillon &&
            !curMov.isChronograph &&
            curMov.engineType !== 'quartz' &&
            calOd + 0.6 <= (c.cavityDiameterMm ?? 28.4)
          if (!fitsStd) {
            next.movementId = 'cb_216'
          }
          const finalMov = findMovement(next.movementId)
          const finalCal = findCaliber(finalMov.id)
          next.handPostFamily = finalMov.handPostFamily
          next.showSecondsHand = true
          nextBeatRate =
            finalMov.beatRateVph === 28800
              ? 28800
              : finalMov.beatRateVph === 25200
                ? 25200
                : 21600
          nextCaliber = nextBeatRate === 28800 ? 'high_beat_28800' : 'cb_216a'
          if (finalCal.id !== 'cb_q02') {
            nextActiveCaliberId = finalCal.id as LearnableCaliberId
            nextLiftAngle = finalCal.liftAngleDeg || 52
            nextHorizon = finalCal.id === 'cb_160r' || finalCal.id === 'cb_eg72' ? 168 : 48
          }
          next.strapId = ensureLugStrap(c.lugWidthMm, 'strap_black_leather')
          if (!c.supportsBezel) next.bezelId = 'bezel_smooth'
          else if (next.bezelId === 'bezel_tachymeter') next.bezelId = 'bezel_dive_black'
          if (!c.supportsChapterRing) next.chapterRingId = 'ring_none'
          if (next.dialId === 'aventurine_cosmos' || next.dialId === 'panda_chrono_white') {
            next.dialId = 'sunburst_blue'
          }
          if (!s.hasCustomDialText) {
            next.dialText = { ...next.dialText, line1: 'CALIBREBENCH', line2: deriveDefaultDialTextLine2(finalMov.id) }
          }
          next.autoMatchNotice = `Auto-matched Round 28.5 mm dial, ${finalCal.shortName} & ${c.lugWidthMm} mm strap`
        }
      }

      const caliberChanged = nextActiveCaliberId !== s.activeCaliberId
      const validFocusIds = getSubsystemIdsForCaliber(nextActiveCaliberId)
      const nextFocusSubsystem: FocusSubsystem =
        caliberChanged && !validFocusIds.includes(s.focusSubsystem)
          ? 'overview'
          : s.focusSubsystem
      const movementChanged = next.movementId !== s.design.movementId
      if ((caliberChanged || movementChanged) && !s.hasCustomDialText) {
        next.dialText = {
          ...next.dialText,
          line1: 'CALIBREBENCH',
          line2: deriveDefaultDialTextLine2(next.movementId),
        }
      }
      return {
        beatRateVph: nextBeatRate,
        selectedCaliber: nextCaliber,
        activeCaliberId: nextActiveCaliberId,
        selectedPartId: caliberChanged ? null : s.selectedPartId,
        focusSubsystem: nextFocusSubsystem,
        chronoRunning: caliberChanged ? false : s.chronoRunning,
        chronoElapsedSeconds: caliberChanged ? 0 : s.chronoElapsedSeconds,
        assembly: caliberChanged
          ? createInitialAssemblySlice(
              s.assembly.buildMode,
              s.assembly.buildPreset,
              nextActiveCaliberId,
            )
          : s.assembly,
        design: next,
        timegrapher: caliberChanged
          ? {
              ...s.timegrapher,
              liftAngleDeg: nextLiftAngle,
              reserveHorizonHours: nextHorizon,
              recordedPositions: {},
              simHour: 0,
            }
          : s.timegrapher,
      }
    }),

  updateLogoTransform: (partial) =>
    set((s) => ({
      design: {
        ...s.design,
        logoTransform: {
          ...s.design.logoTransform,
          ...partial,
        },
      },
    })),

  updateDialText: (partial) =>
    set((s) => ({
      hasCustomDialText:
        partial.line1 !== undefined || partial.line2 !== undefined
          ? true
          : s.hasCustomDialText,
      design: {
        ...s.design,
        dialText: {
          ...s.design.dialText,
          ...partial,
        },
      },
    })),

  applyDesignPreset: (presetId) => {
    const preset = DESIGN_PRESETS.find((p) => p.id === presetId) ?? DESIGN_PRESETS[0]
    const mov = findMovement(preset.movementId)
    const cal = findCaliber(mov.id)
    set((s) => {
      const nextBeatRate: BeatRateVph =
        mov.beatRateVph === 28800
          ? 28800
          : mov.beatRateVph === 25200
            ? 25200
            : 21600
      const nextActiveCaliberId: LearnableCaliberId =
        cal.id !== 'cb_q02'
          ? (cal.id as LearnableCaliberId)
          : s.activeCaliberId
      const caliberChanged = nextActiveCaliberId !== s.activeCaliberId

      return {
        beatRateVph: nextBeatRate,
        selectedCaliber:
          mov.id === 'cb_q02'
            ? 'rect_quartz_compact'
            : mov.beatRateVph === 28800
              ? 'high_beat_28800'
              : 'cb_216a',
        activeCaliberId: nextActiveCaliberId,
        selectedPartId: caliberChanged ? null : s.selectedPartId,
        focusSubsystem:
          caliberChanged &&
          !getSubsystemIdsForCaliber(nextActiveCaliberId).includes(s.focusSubsystem)
            ? 'overview'
            : s.focusSubsystem,
        handFinish: preset.handFinish,
        hasCustomHandFinish: true,
        hasCustomDialText: false,
        chronoRunning: false,
        chronoElapsedSeconds: 0,
        assembly: caliberChanged
          ? createInitialAssemblySlice(
              s.assembly.buildMode,
              s.assembly.buildPreset,
              nextActiveCaliberId,
            )
          : s.assembly,
        design: {
          ...s.design,
          caseId: preset.caseId,
          caseFinish: preset.caseFinish,
          movementId: preset.movementId,
          dialId: preset.dialId,
          dialSizeProfile: preset.dialSizeProfile,
          indexStyle: preset.indexStyle,
          showDateWindow: preset.showDateWindow,
          showDateMagnifier: Boolean(preset.showDateMagnifier),
          handShape: preset.handShape,
          handPostFamily: preset.handPostFamily,
          showSecondsHand: preset.showSecondsHand,
          bezelId: preset.bezelId,
          chapterRingId: preset.chapterRingId,
          strapId: preset.strapId,
          autoMatchNotice: null,
          dialText: {
            ...s.design.dialText,
            line1: 'CALIBREBENCH',
            line2: deriveDefaultDialTextLine2(mov.id),
          },
        },
        timegrapher: caliberChanged
          ? {
              ...s.timegrapher,
              liftAngleDeg: cal.liftAngleDeg || 52,
              reserveHorizonHours:
                cal.id === 'cb_160r' || cal.id === 'cb_eg72' ? 168 : 48,
              recordedPositions: {},
              simHour: 0,
            }
          : s.timegrapher,
      }
    })
  },

  randomizeDesign: () => {
    const preset =
      DESIGN_PRESETS[Math.floor(Math.random() * DESIGN_PRESETS.length)] ??
      DESIGN_PRESETS[0]
    get().applyDesignPreset(preset.id)
    set((s) => {
      const c = findCase(preset.caseId)
      const finishes: CaseFinishId[] = ['silver_brushed', 'gold_yg', 'rose_gold', 'black_pvd']
      const roundDials: DialFinishId[] = [
        'oxblood_lacquer',
        'sunburst_blue',
        'champagne_gilt',
        'matte_black',
        'forest_green',
        'porcelain_white',
        'waffle_slate',
        'wave_diver_blue',
        'guilloche_silver',
        'mirror_cobalt',
        'sunburst_champagne_fluted',
      ]
      return {
        design: {
          ...s.design,
          caseFinish:
            c.exteriorStyle === 'observatory_dome'
              ? Math.random() > 0.5
                ? 'rose_gold'
                : 'silver_brushed'
              : finishes[Math.floor(Math.random() * finishes.length)],
          dialId:
            c.exteriorStyle === 'observatory_dome'
              ? 'aventurine_cosmos'
              : c.shape === 'rectangular'
                ? (['champagne_gilt', 'oxblood_lacquer', 'porcelain_white', 'sunburst_blue'] as DialFinishId[])[
                    Math.floor(Math.random() * 4)
                  ]
                : roundDials[Math.floor(Math.random() * roundDials.length)],
          autoMatchNotice: `Randomized ${preset.label} configuration`,
        },
      }
    })
  },

  resetDesign: () =>
    set((s) => ({
      beatRateVph: 21600,
      selectedCaliber: 'cb_216a',
      activeCaliberId: 'cb_216',
      selectedPartId: s.activeCaliberId !== 'cb_216' ? null : s.selectedPartId,
      focusSubsystem:
        s.activeCaliberId !== 'cb_216' &&
        !getSubsystemIdsForCaliber('cb_216').includes(s.focusSubsystem)
          ? 'overview'
          : s.focusSubsystem,
      handFinish: 'rhodium_lume',
      hasCustomDialText: false,
      assembly:
        s.activeCaliberId !== 'cb_216'
          ? createInitialAssemblySlice(
              s.assembly.buildMode,
              s.assembly.buildPreset,
              'cb_216',
            )
          : s.assembly,
      design: createInitialDesignSlice(),
      timegrapher: {
        ...s.timegrapher,
        liftAngleDeg: 52,
        reserveHorizonHours: 48,
      },
    })),

  // ---------------------------------------------------------------------------
  // Phase 4: Test Lab Actions (Timegrapher, 48h Sim, 1:1 Wrist Fit)
  // ---------------------------------------------------------------------------

  setTestSubTab: (testSubTab) =>
    set((s) => ({
      timegrapher: { ...s.timegrapher, testSubTab },
    })),

  setTestPosition: (position) =>
    set((s) => ({
      timegrapher: { ...s.timegrapher, position },
    })),

  setLiftAngle: (deg) =>
    set((s) => ({
      timegrapher: {
        ...s.timegrapher,
        liftAngleDeg: clamp(Math.round(deg), 40, 60),
      },
    })),

  adjustRegulator: (offsetSecPerDay) =>
    set((s) => ({
      timegrapher: {
        ...s.timegrapher,
        regulatorOffsetSecPerDay: Number(clamp(offsetSecPerDay, -45, 45).toFixed(1)),
      },
    })),

  adjustStud: (offsetMs) =>
    set((s) => ({
      timegrapher: {
        ...s.timegrapher,
        studOffsetMs: Number(clamp(offsetMs, -2.0, 2.0).toFixed(1)),
      },
    })),

  setTimegrapherWindowSec: (timegrapherWindowSec) =>
    set((s) => ({
      timegrapher: { ...s.timegrapher, timegrapherWindowSec },
    })),

  setReserveHorizonHours: (reserveHorizonHours) =>
    set((s) => ({
      timegrapher: {
        ...s.timegrapher,
        reserveHorizonHours,
        simHour: clamp(s.timegrapher.simHour, 0, reserveHorizonHours),
      },
    })),

  recordCurrentPosition: () =>
    set((s) => {
      const base = deriveFaultAdjustedBaseline(s)
      const mov = findMovement(s.design.movementId)
      const activeVph: BeatRateVph =
        mov.beatRateVph === 28800
          ? 28800
          : mov.beatRateVph === 25200
            ? 25200
            : mov.beatRateVph === 21600
              ? 21600
              : s.beatRateVph
      const telemetry = computePositionTelemetry({
        movementId: mov.id,
        customBlueprint: s.customBlueprint,
        beatRateVph: activeVph,
        oilingQualityPct: base.oilingQualityPct,
        hasUnresolvedFaults: base.hasUnresolvedFaults,
        baseRateSecPerDay: base.baseRate,
        baseBeatErrorMs: base.baseBeatError,
        baseMaxAmplitudeDeg: base.baseMaxAmp,
        isOperational: base.isOperational,
        installedPartCount: s.assembly.installedPartIds.length,
        powerReservePct: s.powerReservePct,
        position: s.timegrapher.position,
        liftAngleDeg: s.timegrapher.liftAngleDeg,
        regulatorOffsetSecPerDay: s.timegrapher.regulatorOffsetSecPerDay,
        studOffsetMs: s.timegrapher.studOffsetMs,
      })
      return {
        timegrapher: {
          ...s.timegrapher,
          recordedPositions: {
            ...s.timegrapher.recordedPositions,
            [s.timegrapher.position]: {
              rateSecPerDay: telemetry.rateSecPerDay,
              beatErrorMs: telemetry.beatErrorMs,
              amplitudeDeg: telemetry.amplitudeDeg,
            },
          },
        },
      }
    }),

  runAllSixPositions: () =>
    set((s) => {
      const base = deriveFaultAdjustedBaseline(s)
      const mov = findMovement(s.design.movementId)
      const activeVph: BeatRateVph =
        mov.beatRateVph === 28800
          ? 28800
          : mov.beatRateVph === 25200
            ? 25200
            : mov.beatRateVph === 21600
              ? 21600
              : s.beatRateVph
      const recorded: Partial<Record<PositionCode, RecordedPositionEntry>> = {}
      for (const pos of ALL_POSITIONS) {
        const t = computePositionTelemetry({
          movementId: mov.id,
          customBlueprint: s.customBlueprint,
          beatRateVph: activeVph,
          oilingQualityPct: base.oilingQualityPct,
          hasUnresolvedFaults: base.hasUnresolvedFaults,
          baseRateSecPerDay: base.baseRate,
          baseBeatErrorMs: base.baseBeatError,
          baseMaxAmplitudeDeg: base.baseMaxAmp,
          isOperational: base.isOperational,
          installedPartCount: s.assembly.installedPartIds.length,
          powerReservePct: s.powerReservePct,
          position: pos,
          liftAngleDeg: s.timegrapher.liftAngleDeg,
          regulatorOffsetSecPerDay: s.timegrapher.regulatorOffsetSecPerDay,
          studOffsetMs: s.timegrapher.studOffsetMs,
        })
        recorded[pos] = {
          rateSecPerDay: t.rateSecPerDay,
          beatErrorMs: t.beatErrorMs,
          amplitudeDeg: t.amplitudeDeg,
        }
      }
      return {
        timegrapher: {
          ...s.timegrapher,
          recordedPositions: recorded,
        },
      }
    }),

  applyRegulationToMovement: () =>
    set((s) => {
      const base = deriveFaultAdjustedBaseline(s)
      const mov = findMovement(s.design.movementId)
      const activeVph: BeatRateVph =
        mov.beatRateVph === 28800
          ? 28800
          : mov.beatRateVph === 25200
            ? 25200
            : mov.beatRateVph === 21600
              ? 21600
              : s.beatRateVph
      const du = computePositionTelemetry({
        movementId: mov.id,
        customBlueprint: s.customBlueprint,
        beatRateVph: activeVph,
        oilingQualityPct: base.oilingQualityPct,
        hasUnresolvedFaults: base.hasUnresolvedFaults,
        baseRateSecPerDay: base.baseRate,
        baseBeatErrorMs: base.baseBeatError,
        baseMaxAmplitudeDeg: base.baseMaxAmp,
        isOperational: base.isOperational,
        installedPartCount: s.assembly.installedPartIds.length,
        powerReservePct: s.powerReservePct,
        position: 'DU',
        liftAngleDeg: s.timegrapher.liftAngleDeg,
        regulatorOffsetSecPerDay: s.timegrapher.regulatorOffsetSecPerDay,
        studOffsetMs: s.timegrapher.studOffsetMs,
      })
      const roundedRate = Math.round(du.rateSecPerDay)
      const roundedBe = Number(du.beatErrorMs.toFixed(1))
      return {
        timegrapher: {
          ...s.timegrapher,
          regulatedRateSecPerDay: roundedRate,
          beatErrorMs: roundedBe,
          regulationSaved: true,
        },
        assembly: {
          ...s.assembly,
          movementHealth: {
            ...s.assembly.movementHealth,
            simulatedRateSecPerDay: roundedRate,
            simulatedBeatErrorMs: roundedBe,
          },
        },
      }
    }),

  autoRegulateMovement: () =>
    set((s) => {
      const base = deriveFaultAdjustedBaseline(s)
      const nextRegOffset = Number(clamp(1 - base.baseRate, -45, 45).toFixed(1))
      const nextStudOffset = Number(clamp(0.1 - base.baseBeatError, -2.0, 2.0).toFixed(1))
      return {
        timegrapher: {
          ...s.timegrapher,
          regulatorOffsetSecPerDay: nextRegOffset,
          studOffsetMs: nextStudOffset,
        },
      }
    }),

  resetRegulation: () =>
    set((s) => {
      const base = deriveFaultAdjustedBaseline(s)
      const cal = findCaliber(s.design.movementId)
      return {
        timegrapher: {
          ...s.timegrapher,
          liftAngleDeg: cal.liftAngleDeg || 52,
          regulatorOffsetSecPerDay: 0,
          studOffsetMs: 0,
          regulatedRateSecPerDay: Math.round(base.baseRate),
          beatErrorMs: base.baseBeatError,
          regulationSaved: false,
          recordedPositions: {},
        },
        assembly: {
          ...s.assembly,
          movementHealth: {
            ...s.assembly.movementHealth,
            simulatedRateSecPerDay: Math.round(base.baseRate),
            simulatedBeatErrorMs: base.baseBeatError,
          },
        },
      }
    }),

  setActivityPreset: (activityPreset) =>
    set((s) => ({
      timegrapher: {
        ...s.timegrapher,
        activityPreset,
        hourlySchedule: buildHourlySchedule(activityPreset),
      },
    })),

  toggleScheduleHour: (hourIdx) =>
    set((s) => {
      const order: ActivityKind[] = ['sleep', 'desk', 'walk', 'active']
      const nextSchedule = [...s.timegrapher.hourlySchedule]
      const current = nextSchedule[hourIdx] ?? 'sleep'
      nextSchedule[hourIdx] = order[(order.indexOf(current) + 1) % order.length]
      return {
        timegrapher: {
          ...s.timegrapher,
          hourlySchedule: nextSchedule,
        },
      }
    }),

  setSimHour: (hour) =>
    set((s) => ({
      timegrapher: {
        ...s.timegrapher,
        simHour: clamp(hour, 0, s.timegrapher.reserveHorizonHours),
      },
    })),

  setSimPlaying: (simPlaying) =>
    set((s) => ({
      timegrapher: {
        ...s.timegrapher,
        simPlaying,
        simHour:
          simPlaying && s.timegrapher.simHour >= s.timegrapher.reserveHorizonHours
            ? 0
            : s.timegrapher.simHour,
      },
    })),

  setSimSpeed: (simSpeed) =>
    set((s) => ({
      timegrapher: { ...s.timegrapher, simSpeed },
    })),

  setWristSpecs: (specs) =>
    set((s) => ({
      timegrapher: {
        ...s.timegrapher,
        wristCircumferenceMm:
          specs.circumferenceMm !== undefined
            ? clamp(Math.round(specs.circumferenceMm), 135, 210)
            : s.timegrapher.wristCircumferenceMm,
        wristWidthOverrideMm:
          specs.widthOverrideMm !== undefined
            ? specs.widthOverrideMm
            : s.timegrapher.wristWidthOverrideMm,
        wristSkinTone: specs.skinTone ?? s.timegrapher.wristSkinTone,
        wristZoomMode: specs.zoomMode ?? s.timegrapher.wristZoomMode,
        cameraTryOnOpen:
          specs.cameraTryOnOpen !== undefined
            ? specs.cameraTryOnOpen
            : s.timegrapher.cameraTryOnOpen,
      },
    })),

  setScreenPxPerMm: (pxPerMm) => {
    const safeVal = Number(clamp(pxPerMm, 2.0, 12.0).toFixed(2))
    persistPxPerMm(safeVal)
    set((s) => ({
      timegrapher: {
        ...s.timegrapher,
        screenPxPerMm: safeVal,
      },
    }))
  },

  setCompareSilhouette: (compareSilhouetteId) =>
    set((s) => ({
      timegrapher: {
        ...s.timegrapher,
        compareSilhouetteId,
      },
    })),
  }
})
