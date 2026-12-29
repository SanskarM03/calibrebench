/**
 * Unified Master Calibre Registry for CalibreBench (Learn, Build, Design, Test).
 *
 * Includes 10 original white-labeled CB-Series horological architectures:
 * - 6 Mechanical calibres (CB-216, CB-252, CB-288, CB-33U, CB-160R, CB-OT4)
 * - 3 Hybrid & Electronic calibres (CB-Q10 Stepper Quartz, CB-HC5 Hybrid Chrono, CB-EG72 EM-Glide)
 * - CB-Q02 Slim Rectangular Quartz (for classic slim Brancard dress case fit testing)
 *
 * Note: Simplified gear train ratios, cavity allowances, and positional deltas
 * are representative horological showcase models (~).
 */

import type { BeatRateVph } from '../engine/kinematics'
import { normalizeLegacyId } from '../utils/legacyMigration'
import type { HandPostSpecId, SilhouetteShape } from './partsCatalog'

export type MechanicalCaliberId =
  | 'cb_216'
  | 'cb_252'
  | 'cb_288'
  | 'cb_33u'
  | 'cb_160r'
  | 'cb_ot4'
  | 'cb_eg72'

export type LearnableCaliberId =
  | MechanicalCaliberId
  | 'cb_q10'
  | 'cb_hc5'

export type MasterCaliberId = LearnableCaliberId | 'cb_q02'

export type CaliberEngineType =
  | 'mechanical'
  | 'quartz'
  | 'meca_quartz'
  | 'spring_drive'

export type CaliberCategoryTag = 'AUTO' | 'MANUAL' | 'HYBRID' | 'QUARTZ'

export interface CaliberSpec {
  id: MasterCaliberId
  name: string
  shortName: string
  maison: string
  subtitle: string
  architectureLabel: string
  signatureTech: string
  categoryTag: CaliberCategoryTag
  engineType: CaliberEngineType
  shape: SilhouetteShape
  windingType: 'automatic' | 'manual' | 'quartz'
  isAutomatic: boolean
  isMechanical: boolean
  hasCenterSeconds: boolean
  isChronograph?: boolean
  isOrbitalTourbillon?: boolean
  isUltraThin?: boolean
  diameterMm?: number
  widthMm?: number
  lengthMm?: number
  heightMm: number
  beatRateVph: BeatRateVph | 18000 | 3600
  frequencyHz: number
  beatsPerSecond: number
  jewels: number
  powerReserveHours: number
  reserveLabel: string
  liftAngleDeg: number
  specName: string
  toleranceSecPerDay: { min: number; max: number }
  handPostsMm: { hour: number; minute: number; seconds: number | null }
  handPostFamily: HandPostSpecId
  stemHeightMm: number
  priceUsd: number
  priceInr: number
  specsApprox: boolean
  accentHex: string
  plateHex: string
  bridgeHex: string
  hairspringHex: string
  rotorHex: string
  escapeHex: string
}

export const CALIBER_REGISTRY: CaliberSpec[] = [
  {
    id: 'cb_216',
    name: 'CB-216 Standard Auto',
    shortName: 'CB-216',
    maison: 'CalibreBench Core Series',
    subtitle: '24-Jewel Bi-Directional Pawl Winding Workhorse',
    architectureLabel: 'Single Barrel · Twin-Pawl Lever',
    signatureTech:
      'V-shaped twin-pawl winding lever riding an eccentric reduction cam, single-arm balance cock (1 screw), and spring-jewel shock mount.',
    categoryTag: 'AUTO',
    engineType: 'mechanical',
    shape: 'round',
    windingType: 'automatic',
    isAutomatic: true,
    isMechanical: true,
    hasCenterSeconds: true,
    diameterMm: 27.4,
    heightMm: 5.32,
    beatRateVph: 21600,
    frequencyHz: 3,
    beatsPerSecond: 6,
    jewels: 24,
    powerReserveHours: 41,
    reserveLabel: '~41 h reserve',
    liftAngleDeg: 52,
    specName: 'CB-216 Standard Spec',
    toleranceSecPerDay: { min: -20, max: 40 },
    handPostsMm: { hour: 1.5, minute: 0.89, seconds: 0.21 },
    handPostFamily: 'cb_std',
    stemHeightMm: 2.3,
    priceUsd: 42,
    priceInr: 3500,
    specsApprox: false,
    accentHex: '#C8A96A',
    plateHex: '#B4BBC4',
    bridgeHex: '#C4CAD2',
    hairspringHex: '#7E8D9F',
    rotorHex: '#BFC5CE',
    escapeHex: '#CBD2DC',
  },
  {
    id: 'cb_252',
    name: 'CB-252 Twin-Barrel Dual-Impulse',
    shortName: 'CB-252',
    maison: 'CalibreBench Dual-Barrel',
    subtitle: 'Dual-Impulse 3-Tier · Twin Barrels · Silicon Hairspring (~Rep.)',
    architectureLabel: 'Twin Series Barrels · Dual-Impulse',
    signatureTech:
      'Two meshing series barrels, 3-level radial Dual-Impulse escape wheel with 3-stone anchor fork, blackened twin-screw bridge & non-magnetic silicon hairspring at 25,200 vph.',
    categoryTag: 'AUTO',
    engineType: 'mechanical',
    shape: 'round',
    windingType: 'automatic',
    isAutomatic: true,
    isMechanical: true,
    hasCenterSeconds: true,
    diameterMm: 30.0,
    heightMm: 5.5,
    beatRateVph: 25200,
    frequencyHz: 3.5,
    beatsPerSecond: 7,
    jewels: 39,
    powerReserveHours: 60,
    reserveLabel: '~60 h reserve',
    liftAngleDeg: 52,
    specName: 'Precision Dual-Barrel Spec',
    toleranceSecPerDay: { min: 0, max: 5 },
    handPostsMm: { hour: 1.5, minute: 0.89, seconds: 0.21 },
    handPostFamily: 'cb_std',
    stemHeightMm: 2.4,
    priceUsd: 460,
    priceInr: 38500,
    specsApprox: true,
    accentHex: '#7CC4FA',
    plateHex: '#BEC5CE',
    bridgeHex: '#D0D6DE',
    hairspringHex: '#1F242D',
    rotorHex: '#C8CFD8',
    escapeHex: '#E3C068',
  },
  {
    id: 'cb_288',
    name: 'CB-288 Overcoil Lattice',
    shortName: 'CB-288',
    maison: 'CalibreBench Chronometer Lab',
    subtitle: 'Hollow-Lattice Escapement · Blue Alloy Overcoil · 70h (~Rep.)',
    architectureLabel: 'Red Reversers · Hollow-Lattice',
    signatureTech:
      'Twin crimson anodized reversing wheels, openworked Hollow-Lattice escapement, full traversing bridge & blue alloy hairspring with rising Raised Overcoil.',
    categoryTag: 'AUTO',
    engineType: 'mechanical',
    shape: 'round',
    windingType: 'automatic',
    isAutomatic: true,
    isMechanical: true,
    hasCenterSeconds: true,
    diameterMm: 28.5,
    heightMm: 6.0,
    beatRateVph: 28800,
    frequencyHz: 4,
    beatsPerSecond: 8,
    jewels: 31,
    powerReserveHours: 70,
    reserveLabel: '~70 h reserve',
    liftAngleDeg: 52,
    specName: 'Chronometer Lab Spec',
    toleranceSecPerDay: { min: -2, max: 2 },
    handPostsMm: { hour: 1.5, minute: 0.89, seconds: 0.21 },
    handPostFamily: 'cb_std',
    stemHeightMm: 2.5,
    priceUsd: 520,
    priceInr: 43500,
    specsApprox: true,
    accentHex: '#E11D48',
    plateHex: '#C2C8D0',
    bridgeHex: '#CFD5DC',
    hairspringHex: '#2563EB',
    rotorHex: '#B6BEC9',
    escapeHex: '#E2E8F0',
  },
  {
    id: 'cb_33u',
    name: 'CB-33U Ultra-Thin Auto',
    shortName: 'CB-33U',
    maison: 'CalibreBench Slim Atelier',
    subtitle: 'Ultra-Thin 3.30 mm Architecture · 22k Peripheral Rotor (~Rep.)',
    architectureLabel: '3.3 mm Ultra-Thin · Peripheral Rotor',
    signatureTech:
      'Compressed 3.30 mm stack (~45% thinner than standard calibres) with deeply skeletonized 22k rose-gold outer mass rotor & white ceramic ball-bearing center race.',
    categoryTag: 'AUTO',
    engineType: 'mechanical',
    shape: 'round',
    windingType: 'automatic',
    isAutomatic: true,
    isMechanical: true,
    hasCenterSeconds: true,
    isUltraThin: true,
    diameterMm: 26.0,
    heightMm: 3.3,
    beatRateVph: 28800,
    frequencyHz: 4,
    beatsPerSecond: 8,
    jewels: 32,
    powerReserveHours: 70,
    reserveLabel: '~70 h reserve',
    liftAngleDeg: 50,
    specName: 'Multi-Day Lab Control',
    toleranceSecPerDay: { min: -1, max: 6 },
    handPostsMm: { hour: 1.5, minute: 0.89, seconds: 0.21 },
    handPostFamily: 'cb_std',
    stemHeightMm: 1.65,
    priceUsd: 490,
    priceInr: 41000,
    specsApprox: true,
    accentHex: '#DFB864',
    plateHex: '#CBD1DA',
    bridgeHex: '#D8DEE6',
    hairspringHex: '#94A3B8',
    rotorHex: '#DDA08E',
    escapeHex: '#E2E8F0',
  },
  {
    id: 'cb_160r',
    name: 'CB-160R Five-Day Rose-Gold',
    shortName: 'CB-160R',
    maison: 'CalibreBench Haute Atelier',
    subtitle: '18k Rose Gold Architecture · Off-Center 22k Rotor · 160h (~Rep.)',
    architectureLabel: '18k Rose Gold · 160h 5-Day',
    signatureTech:
      'Solid 18k rose-gold mainplate & circular-grained bridges, huge ~160h single barrel dominating half the calibre, off-center 22k guilloché rotor & straight-arm inertia-weight balance bridge.',
    categoryTag: 'AUTO',
    engineType: 'mechanical',
    shape: 'round',
    windingType: 'automatic',
    isAutomatic: true,
    isMechanical: true,
    hasCenterSeconds: false,
    diameterMm: 30.8,
    heightMm: 5.8,
    beatRateVph: 21600,
    frequencyHz: 3,
    beatsPerSecond: 6,
    jewels: 40,
    powerReserveHours: 160,
    reserveLabel: '~160 h (5+ days)',
    liftAngleDeg: 52,
    specName: 'Atelier Precision Spec',
    toleranceSecPerDay: { min: 0, max: 4 },
    handPostsMm: { hour: 1.5, minute: 0.89, seconds: 0.21 },
    handPostFamily: 'cb_std',
    stemHeightMm: 2.35,
    priceUsd: 680,
    priceInr: 56800,
    specsApprox: true,
    accentHex: '#DDA08E',
    plateHex: '#DDA08E',
    bridgeHex: '#E5AE9C',
    hairspringHex: '#64748B',
    rotorHex: '#E3C068',
    escapeHex: '#E2BE72',
  },
  {
    id: 'cb_ot4',
    name: 'CB-OT4 Orbital Tourbillon',
    shortName: 'CB-OT4',
    maison: 'CalibreBench Observatory',
    subtitle: 'Blued Titanium 4-Arm Orbital Flying Tourbillon (~Rep.)',
    architectureLabel: '4-Arm Orbital Tourbillon',
    signatureTech:
      'Deep blued-titanium star baseplate, dual manual barrels & a vertical central column carrying a 60s flying tourbillon cage, rotating Earth globe, crystal diamond & upright differential dial.',
    categoryTag: 'MANUAL',
    engineType: 'mechanical',
    shape: 'round',
    windingType: 'manual',
    isAutomatic: false,
    isMechanical: true,
    hasCenterSeconds: false,
    isOrbitalTourbillon: true,
    diameterMm: 36.0,
    heightMm: 13.5,
    beatRateVph: 21600,
    frequencyHz: 3,
    beatsPerSecond: 6,
    jewels: 42,
    powerReserveHours: 60,
    reserveLabel: '~60 h manual',
    liftAngleDeg: 52,
    specName: 'Orbital Tourbillon Spec',
    toleranceSecPerDay: { min: -3, max: 5 },
    handPostsMm: { hour: 1.5, minute: 0.89, seconds: 0.21 },
    handPostFamily: 'cb_std',
    stemHeightMm: 4.5,
    priceUsd: 950,
    priceInr: 79500,
    specsApprox: true,
    accentHex: '#60A5FA',
    plateHex: '#172554',
    bridgeHex: '#E3C068',
    hairspringHex: '#CBD5E1',
    rotorHex: '#E3C068',
    escapeHex: '#7CC4FA',
  },
  {
    id: 'cb_q10',
    name: 'CB-Q10 Stepper Quartz',
    shortName: 'CB-Q10 Quartz',
    maison: 'CalibreBench Electronic',
    subtitle: '32,768 Hz Electronic Stepper · Copper Coil & PCB (~Rep.)',
    architectureLabel: 'Electronic 1 Hz Quartz',
    signatureTech:
      'Zero mainspring or balance wheel: silver-oxide cell powers a 32,768 Hz quartz canister & CMOS divider pulsing a wound copper coil to flip a 2-pole stepper rotor 180° every second (~±15 s/mo).',
    categoryTag: 'QUARTZ',
    engineType: 'quartz',
    shape: 'round',
    windingType: 'quartz',
    isAutomatic: false,
    isMechanical: false,
    hasCenterSeconds: true,
    diameterMm: 25.6,
    heightMm: 2.6,
    beatRateVph: 3600,
    frequencyHz: 1,
    beatsPerSecond: 1,
    jewels: 1,
    powerReserveHours: 43800,
    reserveLabel: '~5 yr battery',
    liftAngleDeg: 0,
    specName: 'CB-Q10 Quartz Spec',
    toleranceSecPerDay: { min: -0.5, max: 0.5 },
    handPostsMm: { hour: 1.2, minute: 0.7, seconds: 0.17 },
    handPostFamily: 'quartz',
    stemHeightMm: 1.3,
    priceUsd: 24,
    priceInr: 2000,
    specsApprox: true,
    accentHex: '#10B981',
    plateHex: '#334155',
    bridgeHex: '#155E3A',
    hairspringHex: '#B87333',
    rotorHex: '#E2E8F0',
    escapeHex: '#B87333',
  },
  {
    id: 'cb_hc5',
    name: 'CB-HC5 Hybrid Chrono',
    shortName: 'CB-HC5 Chrono',
    maison: 'CalibreBench Hybrid Chrono',
    subtitle: '1 Hz Quartz Time + 5 bps Mechanical Heart-Cam Chrono (~Rep.)',
    architectureLabel: 'Dual-Deck Hybrid Chrono',
    signatureTech:
      'Two stacked worlds: electronic 1 Hz quartz base (dual copper coils & PCB) coupled to a mechanical steel chronograph deck with operating lever, 3 heart-shaped reset cams & instant hammer snap-back at 5 bps.',
    categoryTag: 'HYBRID',
    engineType: 'meca_quartz',
    shape: 'round',
    windingType: 'quartz',
    isAutomatic: false,
    isMechanical: false,
    hasCenterSeconds: true,
    isChronograph: true,
    diameterMm: 30.8,
    heightMm: 5.1,
    beatRateVph: 18000,
    frequencyHz: 2.5,
    beatsPerSecond: 5,
    jewels: 0,
    powerReserveHours: 26280,
    reserveLabel: '~3 yr battery',
    liftAngleDeg: 0,
    specName: 'CB-HC5 Hybrid Mechanical Chrono',
    toleranceSecPerDay: { min: -0.7, max: 0.7 },
    handPostsMm: { hour: 1.5, minute: 0.89, seconds: 0.21 },
    handPostFamily: 'cb_std',
    stemHeightMm: 2.3,
    priceUsd: 38,
    priceInr: 3200,
    specsApprox: true,
    accentHex: '#F06449',
    plateHex: '#475569',
    bridgeHex: '#CBD5E1',
    hairspringHex: '#B87333',
    rotorHex: '#E2E8F0',
    escapeHex: '#94A3B8',
  },
  {
    id: 'cb_eg72',
    name: 'CB-EG72 Silent EM-Glide',
    shortName: 'CB-EG72 EM-Glide',
    maison: 'CalibreBench Linear Studio',
    subtitle: 'Triple-Mode EM Regulator · 8 rps Glide Wheel · 0 dB Silent (~Rep.)',
    architectureLabel: 'EM-Glide Drive · 8 rps Wheel',
    signatureTech:
      'Zero battery and zero ticking escapement: 72h mainspring torque spins a one-way Glide Wheel at 8 rev/s inside a crescent copper stator coil inducing µW current to regulate its own silent magnetic brake (~±1 s/d).',
    categoryTag: 'HYBRID',
    engineType: 'spring_drive',
    shape: 'round',
    windingType: 'automatic',
    isAutomatic: true,
    isMechanical: true,
    hasCenterSeconds: true,
    diameterMm: 30.0,
    heightMm: 5.8,
    beatRateVph: 28800,
    frequencyHz: 8,
    beatsPerSecond: 0,
    jewels: 30,
    powerReserveHours: 72,
    reserveLabel: '~72 h reserve',
    liftAngleDeg: 0,
    specName: 'Triple-Mode EM Silent Spec',
    toleranceSecPerDay: { min: -1, max: 1 },
    handPostsMm: { hour: 1.5, minute: 0.89, seconds: 0.21 },
    handPostFamily: 'cb_std',
    stemHeightMm: 2.4,
    priceUsd: 720,
    priceInr: 60000,
    specsApprox: true,
    accentHex: '#38BDF8',
    plateHex: '#CFD6DF',
    bridgeHex: '#DCE2EA',
    hairspringHex: '#B87333',
    rotorHex: '#C5CCD6',
    escapeHex: '#38BDF8',
  },
  {
    id: 'cb_q02',
    name: 'CB-Q02 Slim Rectangular Quartz',
    shortName: 'CB-Q02 Quartz',
    maison: 'CalibreBench Quartz Ref.',
    subtitle: 'Ultra-thin 2-hand Rectangular Quartz · 1 Hz pulse (~Rep.)',
    architectureLabel: '2-Hand 1 Hz Quartz',
    signatureTech:
      '32,768 Hz quartz crystal oscillator divided down to crisp 1 Hz stepping impulses for slim rectangular Brancard cases (~3 yr cell life).',
    categoryTag: 'QUARTZ',
    engineType: 'quartz',
    shape: 'rectangular',
    windingType: 'quartz',
    isAutomatic: false,
    isMechanical: false,
    hasCenterSeconds: false,
    widthMm: 18.0,
    lengthMm: 21.0,
    heightMm: 2.6,
    beatRateVph: 3600,
    frequencyHz: 0.5,
    beatsPerSecond: 1,
    jewels: 4,
    powerReserveHours: 26280,
    reserveLabel: '~3 yr battery',
    liftAngleDeg: 0,
    specName: 'Quartz Monthly Tolerance',
    toleranceSecPerDay: { min: -0.5, max: 0.5 },
    handPostsMm: { hour: 1.2, minute: 0.7, seconds: null },
    handPostFamily: 'quartz',
    stemHeightMm: 1.15,
    priceUsd: 22,
    priceInr: 1800,
    specsApprox: true,
    accentHex: '#10B981',
    plateHex: '#9CA3AF',
    bridgeHex: '#B8BEC7',
    hairspringHex: '#10B981',
    rotorHex: '#9CA3AF',
    escapeHex: '#9CA3AF',
  },
]

export interface LearnableCaliberSpec extends CaliberSpec {
  id: LearnableCaliberId
}

export const SHOWCASE_CALIBERS: LearnableCaliberSpec[] = CALIBER_REGISTRY.filter(
  (c): c is LearnableCaliberSpec => c.id !== 'cb_q02',
)

export interface MechanicalCaliberSpec extends CaliberSpec {
  id: MechanicalCaliberId
}

export const MECHANICAL_CALIBERS: MechanicalCaliberSpec[] = CALIBER_REGISTRY.filter(
  (c): c is MechanicalCaliberSpec => c.isMechanical && c.id !== 'cb_q02',
)

export function formatJewels(count: number): string {
  return `${count} ${count === 1 ? 'Jewel' : 'Jewels'}`
}

export function findCaliber(id: string | undefined | null): CaliberSpec {
  const normalized = normalizeLegacyId(id)
  return CALIBER_REGISTRY.find((c) => c.id === normalized) ?? CALIBER_REGISTRY[0]
}

export type FocusSubsystemId =
  | 'overview'
  | 'power'
  | 'gears'
  | 'escapement'
  | 'balance'
  | 'keyless'
  | 'automatic'
  | 'power_cell'
  | 'ic_crystal'
  | 'coil_stator'
  | 'pulse_train'
  | 'quartz_base'
  | 'chrono_deck'
  | 'heart_cams'
  | 'em_glide'
  | 'dial'

export interface SubsystemTabDef {
  id: FocusSubsystemId
  label: string
}

const MECHANICAL_TABS: SubsystemTabDef[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'power', label: 'Power' },
  { id: 'gears', label: 'Gears' },
  { id: 'escapement', label: 'Escapement' },
  { id: 'balance', label: 'Balance' },
  { id: 'keyless', label: 'Keyless' },
  { id: 'automatic', label: 'Automatic' },
]

const QUARTZ_TABS: SubsystemTabDef[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'power_cell', label: 'Power Cell' },
  { id: 'ic_crystal', label: 'IC & Crystal' },
  { id: 'coil_stator', label: 'Coil & Stator' },
  { id: 'pulse_train', label: 'Pulse Train' },
  { id: 'keyless', label: 'Keyless' },
  { id: 'dial', label: 'Dial' },
]

const HYBRID_CHRONO_TABS: SubsystemTabDef[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'power_cell', label: 'Power Cell' },
  { id: 'quartz_base', label: 'Quartz Base' },
  { id: 'chrono_deck', label: 'Chrono Deck' },
  { id: 'heart_cams', label: 'Heart Cams' },
  { id: 'keyless', label: 'Keyless' },
  { id: 'dial', label: 'Dial' },
]

const EM_GLIDE_TABS: SubsystemTabDef[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'power', label: 'Power' },
  { id: 'gears', label: 'Gears' },
  { id: 'em_glide', label: 'EM-Glide' },
  { id: 'automatic', label: 'Automatic' },
  { id: 'keyless', label: 'Keyless' },
  { id: 'dial', label: 'Dial' },
]

export function getSubsystemTabsForCaliber(caliberId: string): SubsystemTabDef[] {
  const cal = findCaliber(caliberId)
  if (cal.engineType === 'quartz') return QUARTZ_TABS
  if (cal.engineType === 'meca_quartz') return HYBRID_CHRONO_TABS
  if (cal.engineType === 'spring_drive') return EM_GLIDE_TABS
  return MECHANICAL_TABS
}

export function getSubsystemIdsForCaliber(caliberId: string): FocusSubsystemId[] {
  return getSubsystemTabsForCaliber(caliberId).map((t) => t.id)
}
