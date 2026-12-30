/**
 * Typed horological node-graph data model for the CalibreBench Node Builder.
 * Zero React / Three.js imports; strictly typed socket connections and compiled blueprint types.
 */

import type { CaliberEngineType } from '../data/calibers'
import type {
  CaseCatalogId,
  CaseFinishId,
  DialFinishId,
  DialIndexStyle,
  HandPostSpecId,
  HandShapeId,
  StrapCatalogId,
} from '../data/partsCatalog'
import type { BeatRateVph } from '../engine/kinematics'
import type { HandFinishId } from '../store/watchStore'

export type NodeSocketType =
  | 'torque'
  | 'electric'
  | 'rotation'
  | 'timebase'
  | 'chrono'
  | 'exterior'

export const SOCKET_META: Record<
  NodeSocketType,
  { type: NodeSocketType; label: string; colorHex: string; unitHint: string }
> = {
  torque: {
    type: 'torque',
    label: 'Torque',
    colorHex: '#E75B55',
    unitHint: 'Mechanical mainspring torque',
  },
  electric: {
    type: 'electric',
    label: 'Electric',
    colorHex: '#34D399',
    unitHint: '1.55V cell output (~yr)',
  },
  rotation: {
    type: 'rotation',
    label: 'Rotation',
    colorHex: '#E48850',
    unitHint: 'Driven angular velocity & ratio chain',
  },
  timebase: {
    type: 'timebase',
    label: 'Timebase',
    colorHex: '#4BAFA7',
    unitHint: 'Regulated impulse (vph / Hz / EM-Glide)',
  },
  chrono: {
    type: 'chrono',
    label: 'Chrono',
    colorHex: '#AB70B6',
    unitHint: 'Chronograph deck & heart-cam telemetry',
  },
  exterior: {
    type: 'exterior',
    label: 'Exterior',
    colorHex: '#C8A96A',
    unitHint: 'Case, dial & hand stack descriptor',
  },
}

export type NodeCategory = 'power' | 'drive' | 'regulator' | 'exterior' | 'output'

export type NodeKind =
  | 'mainspring_barrel'
  | 'coin_battery'
  | 'winding_rotor'
  | 'gear_stage'
  | 'hybrid_chrono_deck'
  | 'mechanical_escapement'
  | 'balance_hairspring'
  | 'em_glide_regulator'
  | 'quartz_ic_stepper'
  | 'orbital_tourbillon_cage'
  | 'case_silhouette'
  | 'dial_and_hands'
  | 'watch_output'

export interface NodePortDef {
  id: string
  label: string
  direction: 'in' | 'out'
  socketType: NodeSocketType
  /** Optional extra compatible socket types (e.g. Gear Stage accepts torque OR rotation) */
  accepts?: NodeSocketType[]
  optional?: boolean
}

export interface NodeConfigMap {
  mainspring_barrel: {
    count: 1 | 2
    reserveHours: number
    barrelDiameterMm: number
    finish: 'steel' | 'rose_gold' | 'brass'
  }
  coin_battery: {
    chemistry: 'silver_oxide'
    lifeYears: number
  }
  winding_rotor: {
    style: 'stamped' | 'skeleton_22k' | 'offcenter_guilloche'
    reversingType: 'twin_pawl' | 'red_reversers'
  }
  gear_stage: {
    driverTeeth: number
    pinionTeeth: number
    material: 'brass' | 'steel' | 'rose_gold'
  }
  hybrid_chrono_deck: {
    pushers: 'start_stop_reset'
    subCounters: 2 | 3
  }
  mechanical_escapement: {
    escapementType: 'lever_15t' | 'dual_impulse_3tier' | 'hollow_lattice'
    bridgeColor: 'rhodium' | 'blackened' | 'rose_gold'
  }
  balance_hairspring: {
    beatRateVph: BeatRateVph | 18000
    hairspring: 'flat_steel' | 'black_silicon' | 'blue_overcoil'
    bridge: 'single_cock' | 'full_traversing'
  }
  em_glide_regulator: {
    brakeMode: 'silent_0db'
    glideSpeedRps: number
  }
  quartz_ic_stepper: {
    crystalHz: 32768
    stepMode: '1hz_deadbeat' | '5bps_chrono'
  }
  orbital_tourbillon_cage: {
    cagePeriodSec: 60 | 120
    carrySatellites: boolean
  }
  case_silhouette: {
    caseId: CaseCatalogId
    finish: CaseFinishId
  }
  dial_and_hands: {
    dialId: DialFinishId
    indexStyle: DialIndexStyle
    handShape: HandShapeId
    handFinish: HandFinishId
    showSecondsHand: boolean
  }
  watch_output: {
    label: string
  }
}

export interface WatchNode<K extends NodeKind = NodeKind> {
  id: string
  kind: K
  position: { x: number; y: number }
  collapsed?: boolean
  config: NodeConfigMap[K]
}

export interface WatchEdge {
  id: string
  sourceNodeId: string
  sourcePortId: string
  targetNodeId: string
  targetPortId: string
}

export interface NodeGraphDocument {
  version: 1
  templateId: string
  nodes: WatchNode[]
  edges: WatchEdge[]
}

export type DiagnosticSeverity = 'error' | 'warning' | 'ok'

export interface NodeDiagnostic {
  id: string
  severity: DiagnosticSeverity
  nodeId?: string
  edgeId?: string
  title: string
  detail: string
  fixHint?: string
}

export interface ComputedGearStage {
  nodeId: string
  index: number
  driverTeeth: number
  pinionTeeth: number
  stageRatio: number
  cumulativeRatio: number
  rpmAt1x: number
  material: 'brass' | 'steel' | 'rose_gold'
}

export interface CustomWatchBlueprint {
  id: string
  name: string
  sourceTemplateId: string
  engineType: CaliberEngineType
  isMechanical: boolean
  isQuartz: boolean
  isMecaQuartz: boolean
  isHybridChrono: boolean
  isSpringDrive: boolean
  isEMGlide: boolean
  hasBattery: boolean
  hasQuartzIC: boolean
  hasCoilStator: boolean
  batteryLifeYr: number | null
  stepMode: '1hz_deadbeat' | '5bps_chrono' | null
  hasBarrel: boolean
  hasRotor: boolean
  hasEscapement: boolean
  hasBalance: boolean
  connectedNodeKinds: NodeKind[]
  windingType: 'automatic' | 'manual' | 'quartz'
  rotorStyle: 'stamped' | 'skeleton_22k' | 'offcenter_guilloche' | null
  reversingType: 'twin_pawl' | 'red_reversers' | null
  barrelCount: 0 | 1 | 2
  barrelDiameterMm: number
  barrelFinish: 'steel' | 'rose_gold' | 'brass'
  powerReserveHours: number
  batteryLifeYears: number | null
  escapementType: 'lever_15t' | 'dual_impulse_3tier' | 'hollow_lattice' | null
  bridgeColor: 'rhodium' | 'blackened' | 'rose_gold'
  hairspringType: 'flat_steel' | 'black_silicon' | 'blue_overcoil' | null
  balanceBridgeType: 'single_cock' | 'full_traversing' | null
  hasTourbillon: boolean
  tourbillonPeriodSec: number | null
  tourbillonSatellites: boolean
  hasChrono: boolean
  chronoSubCounters: 2 | 3
  quartzStepMode: '1hz_deadbeat' | '5bps_chrono' | null
  isSilentGlide: boolean
  glideRps: number
  beatRateVph: BeatRateVph | 18000 | 3600
  frequencyHz: number
  beatsPerSecond: number
  liftAngleDeg: number
  toleranceSecPerDay: { min: number; max: number }
  totalReductionRatio: number
  stages: ComputedGearStage[]
  estimatedDiameterMm: number
  estimatedHeightMm: number
  estimatedTotalParts: number
  caseId: CaseCatalogId
  caseFinish: CaseFinishId
  dialId: DialFinishId
  indexStyle: DialIndexStyle
  handShape: HandShapeId
  handFinish: HandFinishId
  handPostFamily: HandPostSpecId
  showSecondsHand: boolean
  strapId: StrapCatalogId
  generatedCode: string
}

export interface GraphEvaluationResult {
  status: 'valid' | 'warning' | 'error'
  blueprint: CustomWatchBlueprint | null
  /** Live partial preview spec for 3D scene rendering even while user is halfway through wiring */
  previewSpec: CustomWatchBlueprint
  generatedCode: string
  diagnostics: NodeDiagnostic[]
  activeEdgeIds: string[]
  brokenEdgeIds: string[]
  nodeStatus: Record<string, DiagnosticSeverity>
  computedStages: ComputedGearStage[]
  metrics: {
    estimatedTotalParts: number
    estimatedThicknessMm: number
    estimatedDiameterMm: number
    calculatedBeatLabel: string
    totalGearRatioLabel: string
  }
}

export interface MovementRecipeSpec {
  version: 1
  name: string
  template: string
  winding: {
    type: 'automatic' | 'manual'
    rotorStyle?: 'stamped' | 'skeleton_22k' | 'offcenter_guilloche'
    reversingType?: 'twin_pawl' | 'red_reversers'
  } | null
  power:
    | {
        kind: 'mainspring'
        count: 1 | 2
        reserveHours: number
        barrelDiameterMm: number
        finish: 'steel' | 'rose_gold' | 'brass'
      }
    | {
        kind: 'battery'
        chemistry: 'silver_oxide'
        lifeYears: 3 | 5
      }
  gearStages: Array<{
    driverTeeth: number
    pinionTeeth: number
    material: 'brass' | 'steel' | 'rose_gold'
  }>
  chronoDeck: {
    pushers: 'start_stop_reset'
    subCounters: 2 | 3
  } | null
  regulator:
    | {
        kind: 'mechanical'
        escapementType: 'lever_15t' | 'dual_impulse_3tier' | 'hollow_lattice'
        bridgeColor: 'rhodium' | 'blackened' | 'rose_gold'
        beatRateVph: BeatRateVph | 18000
        hairspring: 'flat_steel' | 'black_silicon' | 'blue_overcoil'
        balanceBridge: 'single_cock' | 'full_traversing'
        tourbillon: {
          cagePeriodSec: 60 | 120
          satellites: boolean
        } | null
      }
    | {
        kind: 'em_glide'
        brakeMode: 'silent_0db'
        glideSpeedRps: number
      }
    | {
        kind: 'quartz_ic'
        crystalHz: 32768
        stepMode: '1hz_deadbeat' | '5bps_chrono'
      }
  case: {
    caseId: CaseCatalogId
    finish: CaseFinishId
  }
  dialHands: {
    dialId: DialFinishId
    indexStyle: DialIndexStyle
    handShape: HandShapeId
    handFinish: HandFinishId
    showSecondsHand: boolean
  }
}
