/**
 * Unified Master Caliber Registry for WatchLab (Learn, Build, Design, Test).
 *
 * Includes 10 distinct horological machines:
 * - 6 Mechanical calibers (Seiko NH35, Omega 8900, Rolex 3235, JLC 899, F.P. Journe 1300.3, Jacob & Co. JCAM11)
 * - 3 Hybrid & Electronic calibers (Seiko Quartz 7N42, Seiko Meca-Quartz Chrono VK63, Grand Seiko Spring Drive 9R65)
 * - Compact Dress Quartz (for classic rectangular Tank fit testing)
 *
 * Note: Simplified gear train ratios, cavity allowances, and positional deltas
 * are representative horological showcase models (~).
 */

import type { BeatRateVph } from '../engine/kinematics'
import type { HandPostSpecId, SilhouetteShape } from './partsCatalog'

export type MechanicalCaliberId =
  | 'seiko_nh35'
  | 'omega_8900'
  | 'rolex_3235'
  | 'jlc_899'
  | 'fpj_1300_3'
  | 'jacob_jcam11'
  | 'gs_9r65'

export type LearnableCaliberId =
  | MechanicalCaliberId
  | 'seiko_7n42'
  | 'seiko_vk63'

export type MasterCaliberId = LearnableCaliberId | 'tank_quartz_slim'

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
    id: 'seiko_nh35',
    name: 'Seiko NH35 / NH35A',
    shortName: 'Seiko NH35',
    maison: 'Seiko (SII / TMI)',
    subtitle: '24-Jewel Bidirectional Magic Lever Workhorse',
    architectureLabel: 'Single Barrel · Magic Lever',
    signatureTech:
      'V-shaped twin-pawl Magic Lever riding an eccentric reduction cam, single-arm balance cock (1 screw), and Diashock protection.',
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
    specName: 'NH35 Standard Spec',
    toleranceSecPerDay: { min: -20, max: 40 },
    handPostsMm: { hour: 1.5, minute: 0.89, seconds: 0.21 },
    handPostFamily: 'nh35',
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
    id: 'omega_8900',
    name: 'Omega Calibre 8900',
    shortName: 'Omega 8900',
    maison: 'Omega (METAS)',
    subtitle: 'Co-Axial Master Chronometer · Twin Barrels · Si14 (~Rep.)',
    architectureLabel: 'Twin Series Barrels · Co-Axial',
    signatureTech:
      'Two meshing series barrels, 3-level radial Co-Axial escape wheel with 3-stone anchor fork, blackened twin-screw bridge & silicon Si14 hairspring at 25,200 vph.',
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
    specName: 'METAS Master Chronometer',
    toleranceSecPerDay: { min: 0, max: 5 },
    handPostsMm: { hour: 1.5, minute: 0.89, seconds: 0.21 },
    handPostFamily: 'nh35',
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
    id: 'rolex_3235',
    name: 'Rolex Calibre 3235',
    shortName: 'Rolex 3235',
    maison: 'Rolex (Superlative)',
    subtitle: 'Chronergy Lattice · Blue Parachrom Overcoil · 70h (~Rep.)',
    architectureLabel: 'Red Reversers · Chronergy',
    signatureTech:
      'Twin crimson anodized reversing wheels (no Magic Lever), openworked Chronergy lattice escapement, full traversing bridge & blue Parachrom hairspring with rising Breguet overcoil.',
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
    specName: 'Superlative Chronometer',
    toleranceSecPerDay: { min: -2, max: 2 },
    handPostsMm: { hour: 1.5, minute: 0.89, seconds: 0.21 },
    handPostFamily: 'nh35',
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
    id: 'jlc_899',
    name: 'Jaeger-LeCoultre Calibre 899',
    shortName: 'JLC 899',
    maison: 'Jaeger-LeCoultre',
    subtitle: 'Ultra-Thin 3.30 mm Manufacture · 22k Peripheral Rotor (~Rep.)',
    architectureLabel: '3.3 mm Ultra-Thin · Peripheral Rotor',
    signatureTech:
      'Compressed 3.30 mm stack (~45% thinner than standard calibers) with deeply skeletonized 22k rose-gold outer mass rotor & white ceramic ball-bearing center race.',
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
    specName: '1,000-Hour Control',
    toleranceSecPerDay: { min: -1, max: 6 },
    handPostsMm: { hour: 1.5, minute: 0.89, seconds: 0.21 },
    handPostFamily: 'nh35',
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
    id: 'fpj_1300_3',
    name: 'F.P. Journe Calibre 1300.3',
    shortName: 'F.P. Journe 1300.3',
    maison: 'F.P. Journe (Invenit)',
    subtitle: '18k Rose Gold Architecture · Off-Center 22k Rotor · 160h (~Rep.)',
    architectureLabel: '18k Rose Gold · 160h Octa',
    signatureTech:
      'Solid 18k rose-gold mainplate & circular-grained bridges, huge ~160h single barrel dominating half the caliber, off-center 22k guilloché rotor & straight-arm inertia-weight balance bridge.',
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
    specName: 'Chronomètre Precision',
    toleranceSecPerDay: { min: 0, max: 4 },
    handPostsMm: { hour: 1.5, minute: 0.89, seconds: 0.21 },
    handPostFamily: 'nh35',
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
    id: 'jacob_jcam11',
    name: 'Jacob & Co. Calibre JCAM11',
    shortName: 'Jacob JCAM11',
    maison: 'Jacob & Co. (Astronomia)',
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
    handPostFamily: 'nh35',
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
    id: 'seiko_7n42',
    name: 'Seiko Quartz Cal. 7N42',
    shortName: 'Seiko 7N42 Quartz',
    maison: 'Seiko Quartz',
    subtitle: '32,768 Hz Electronic Stepper · Copper Coil & PCB (~Rep.)',
    architectureLabel: 'Electronic 1 Hz Quartz',
    signatureTech:
      'Zero mainspring or balance wheel: silver-oxide cell powers a 32,768 Hz quartz canister & CMOS divider pulsing a wound copper coil to flip a 2-pole Lavet stepper rotor 180° every second (~±15 s/mo).',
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
    specName: 'Seiko 7N42 Quartz Spec',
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
    id: 'seiko_vk63',
    name: 'Seiko Meca-Quartz Cal. VK63',
    shortName: 'Seiko VK63 Chrono',
    maison: 'Seiko Meca-Quartz',
    subtitle: '1 Hz Quartz Time + 5 bps Mechanical Heart-Cam Chrono (~Rep.)',
    architectureLabel: 'Dual-Deck Meca-Quartz',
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
    specName: 'VK63 Meca-Quartz Chrono',
    toleranceSecPerDay: { min: -0.7, max: 0.7 },
    handPostsMm: { hour: 1.5, minute: 0.89, seconds: 0.21 },
    handPostFamily: 'nh35',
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
    id: 'gs_9r65',
    name: 'Grand Seiko Spring Drive Cal. 9R65',
    shortName: 'GS 9R65 Spring Drive',
    maison: 'Grand Seiko (Shinshu)',
    subtitle: 'Tri-Synchro Electromagnetic Glide · 0 dB Silent (~Rep.)',
    architectureLabel: 'Tri-Synchro · 8 rps Glide Wheel',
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
    specName: 'Tri-Synchro Silent Spec',
    toleranceSecPerDay: { min: -1, max: 1 },
    handPostsMm: { hour: 1.5, minute: 0.89, seconds: 0.21 },
    handPostFamily: 'nh35',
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
    id: 'tank_quartz_slim',
    name: 'Compact Dress Quartz',
    shortName: 'Dress Quartz',
    maison: 'CalibreBench Quartz Ref.',
    subtitle: 'Ultra-thin 2-hand Rectangular Quartz · 1 Hz pulse (~Rep.)',
    architectureLabel: '2-Hand 1 Hz Quartz',
    signatureTech:
      '32,768 Hz quartz crystal oscillator divided down to crisp 1 Hz stepping impulses for slim rectangular Tank cases (~3 yr cell life).',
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
  (c): c is LearnableCaliberSpec => c.id !== 'tank_quartz_slim',
)

export interface MechanicalCaliberSpec extends CaliberSpec {
  id: MechanicalCaliberId
}

export const MECHANICAL_CALIBERS: MechanicalCaliberSpec[] = CALIBER_REGISTRY.filter(
  (c): c is MechanicalCaliberSpec => c.isMechanical && c.id !== 'tank_quartz_slim',
)

export function findCaliber(id: string | undefined | null): CaliberSpec {
  return CALIBER_REGISTRY.find((c) => c.id === id) ?? CALIBER_REGISTRY[0]
}
