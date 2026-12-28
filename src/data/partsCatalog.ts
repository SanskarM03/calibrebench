/**
 * Curated horological parts catalog for Design Mode (Custom Studio).
 * Synced directly with `src/data/calibers.ts` (all 7 calibers), plus
 * Round Diver/Dress/Ultra-Thin/Haute-Horlogerie/Observatory Dome & Rectangular Tank cases.
 *
 * Note: Prices and non-NH35 case cavity specifications are representative showcase specs (~).
 */

import {
  CALIBER_REGISTRY,
  findCaliber,
  type CaliberEngineType,
  type MasterCaliberId,
} from './calibers'
import type { BeatRateVph } from '../engine/kinematics'

export type SilhouetteShape = 'round' | 'rectangular'
export type MovementCatalogId = MasterCaliberId
export type CaseCatalogId =
  | 'case_dress_36'
  | 'case_field_40'
  | 'case_omega_diver_41'
  | 'case_fluted_40'
  | 'case_ultrathin_38'
  | 'case_journe_40'
  | 'case_astronomia_47'
  | 'case_quartz_field_38'
  | 'case_panda_chrono_39'
  | 'case_zaratsu_40'
  | 'case_tank_classic'
  | 'case_tank_xl'
export type CaseFinishId = 'silver_brushed' | 'gold_yg' | 'rose_gold' | 'black_pvd'
export type DialFinishId =
  | 'oxblood_lacquer'
  | 'sunburst_blue'
  | 'champagne_gilt'
  | 'matte_black'
  | 'forest_green'
  | 'porcelain_white'
  | 'waffle_slate'
  | 'open_heart_onyx'
  | 'wave_diver_blue'
  | 'guilloche_silver'
  | 'chrome_bleu'
  | 'aventurine_cosmos'
  | 'sunburst_champagne_fluted'
  | 'panda_chrono_white'
  | 'snowflake_white'
export type DialSizeProfileId =
  | 'round_28_5'
  | 'round_36_0'
  | 'tank_classic_19_6'
  | 'tank_xl_21_6'
export type DialIndexStyle = 'baton' | 'roman' | 'arabic' | 'sterile'
export type HandShapeId = 'sword' | 'baton' | 'dauphine' | 'benz'
export type HandPostSpecId = 'nh35' | 'quartz'
export type BezelCatalogId =
  | 'bezel_smooth'
  | 'bezel_dive_black'
  | 'bezel_dive_green'
  | 'bezel_fluted'
  | 'bezel_tachymeter'
export type ChapterRingId = 'ring_none' | 'ring_brushed_steel' | 'ring_minute_track'
export type StrapCatalogId =
  | 'strap_black_leather'
  | 'strap_espresso_tank'
  | 'strap_tan_suede'
  | 'strap_steel_bracelet'
  | 'strap_jubilee_bracelet'
  | 'strap_olive_nato'
  | 'strap_observatory_22'

export interface MovementCatalogItem {
  id: MovementCatalogId
  name: string
  shortName: string
  subtitle: string
  engineType: CaliberEngineType
  shape: SilhouetteShape
  windingType: 'automatic' | 'manual' | 'quartz'
  isAutomatic: boolean
  isMechanical: boolean
  hasCenterSeconds: boolean
  isChronograph?: boolean
  isUltraThin?: boolean
  isOrbitalTourbillon?: boolean
  diameterMm?: number
  widthMm?: number
  lengthMm?: number
  heightMm: number
  beatRateVph: BeatRateVph | 18000 | 3600
  frequencyHz: number
  reserveLabel: string
  handPostsMm: { hour: number; minute: number; seconds: number | null }
  handPostFamily: HandPostSpecId
  stemHeightMm: number
  priceUsd: number
  priceInr: number
  specsApprox: boolean
}

export interface CaseCatalogItem {
  id: CaseCatalogId
  name: string
  subtitle: string
  shape: SilhouetteShape
  exteriorStyle:
    | 'round_std'
    | 'scalloped_diver'
    | 'fluted_classic'
    | 'ultrathin'
    | 'journe_dress'
    | 'observatory_dome'
    | 'quartz_slim'
    | 'chrono_panda'
    | 'zaratsu'
    | 'tank'
  diameterMm?: number
  widthMm?: number
  lengthMm?: number
  lugToLugMm: number
  thicknessMm: number
  innerHeightMm: number
  cavityDiameterMm?: number
  cavityWidthMm?: number
  cavityLengthMm?: number
  dialWindowMm?: number
  dialWindowWidthMm?: number
  dialWindowHeightMm?: number
  rehautInnerRadiusMm: number
  lugWidthMm: number
  crownStemOffsetMm: number
  supportsBezel: boolean
  supportsFlutedBezel?: boolean
  supportsTachymeter?: boolean
  supportsChapterRing: boolean
  hasExhibitionBack: boolean
  priceUsd: number
  priceInr: number
  specsApprox: boolean
}

export interface CaseFinishOption {
  id: CaseFinishId
  name: string
  hex: string
  metalness: number
  roughness: number
}

export interface DialCatalogItem {
  id: DialFinishId
  name: string
  subtitle: string
  baseHex: string
  accentHex: string
  textureKind:
    | 'lacquer'
    | 'sunburst'
    | 'satin'
    | 'matte'
    | 'enamel'
    | 'waffle'
    | 'open_heart'
    | 'wave'
    | 'guilloche'
    | 'chrome_blue'
    | 'aventurine'
    | 'panda_chrono'
    | 'snowflake'
  supportedShapes: SilhouetteShape[]
  priceUsd: number
  priceInr: number
}

export interface DialSizeProfile {
  id: DialSizeProfileId
  label: string
  shape: SilhouetteShape
  diameterMm?: number
  widthMm?: number
  heightMm?: number
}

export interface HandShapeItem {
  id: HandShapeId
  name: string
  subtitle: string
  hourLengthMm: number
  minuteLengthMm: number
  secondsLengthMm: number
  priceUsd: number
  priceInr: number
}

export interface BezelCatalogItem {
  id: BezelCatalogId
  name: string
  style: 'smooth' | 'dive' | 'fluted' | 'tachymeter'
  insertHex: string
  accentHex: string
  priceUsd: number
  priceInr: number
}

export interface ChapterRingItem {
  id: ChapterRingId
  name: string
  ringHex: string
  hasTicks: boolean
  priceUsd: number
  priceInr: number
}

export interface StrapCatalogItem {
  id: StrapCatalogId
  name: string
  material: 'leather' | 'suede' | 'steel' | 'jubilee' | 'nato'
  widthMm: number
  primaryHex: string
  stitchHex: string
  priceUsd: number
  priceInr: number
}

export const MOVEMENT_CATALOG: MovementCatalogItem[] = CALIBER_REGISTRY.map((c) => ({
  id: c.id,
  name: c.name,
  shortName: c.shortName,
  subtitle: c.subtitle,
  engineType: c.engineType,
  shape: c.shape,
  windingType: c.windingType,
  isAutomatic: c.isAutomatic,
  isMechanical: c.isMechanical,
  hasCenterSeconds: c.hasCenterSeconds,
  isChronograph: c.isChronograph,
  isUltraThin: c.isUltraThin,
  isOrbitalTourbillon: c.isOrbitalTourbillon,
  diameterMm: c.diameterMm,
  widthMm: c.widthMm,
  lengthMm: c.lengthMm,
  heightMm: c.heightMm,
  beatRateVph: c.beatRateVph,
  frequencyHz: c.frequencyHz,
  reserveLabel: c.reserveLabel,
  handPostsMm: c.handPostsMm,
  handPostFamily: c.handPostFamily,
  stemHeightMm: c.stemHeightMm,
  priceUsd: c.priceUsd,
  priceInr: c.priceInr,
  specsApprox: c.specsApprox,
}))

export const CASE_CATALOG: CaseCatalogItem[] = [
  {
    id: 'case_omega_diver_41',
    name: 'Scalloped Diver 41 mm',
    subtitle: 'Helium escape valve (10h) · Scalloped bezel · Twisted lyre lugs',
    shape: 'round',
    exteriorStyle: 'scalloped_diver',
    diameterMm: 41.0,
    lugToLugMm: 48.0,
    thicknessMm: 13.2,
    innerHeightMm: 8.4,
    cavityDiameterMm: 31.2,
    dialWindowMm: 28.8,
    rehautInnerRadiusMm: 14.2,
    lugWidthMm: 20,
    crownStemOffsetMm: 2.4,
    supportsBezel: true,
    supportsChapterRing: true,
    hasExhibitionBack: true,
    priceUsd: 310,
    priceInr: 25900,
    specsApprox: true,
  },
  {
    id: 'case_fluted_40',
    name: 'Fluted Classic 40 mm',
    subtitle: 'Machined 72-flute light-catching bezel · Jubilee/Oyster fit',
    shape: 'round',
    exteriorStyle: 'fluted_classic',
    diameterMm: 40.0,
    lugToLugMm: 47.5,
    thicknessMm: 11.8,
    innerHeightMm: 7.6,
    cavityDiameterMm: 30.2,
    dialWindowMm: 28.6,
    rehautInnerRadiusMm: 14.0,
    lugWidthMm: 20,
    crownStemOffsetMm: 2.5,
    supportsBezel: false,
    supportsFlutedBezel: true,
    supportsChapterRing: false,
    hasExhibitionBack: true,
    priceUsd: 340,
    priceInr: 28400,
    specsApprox: true,
  },
  {
    id: 'case_ultrathin_38',
    name: 'Ultra-Thin Dress 38 mm',
    subtitle: 'Razor-slim 8.2 mm dress case (4.8 mm cavity · JLC 899 ref)',
    shape: 'round',
    exteriorStyle: 'ultrathin',
    diameterMm: 38.0,
    lugToLugMm: 44.2,
    thicknessMm: 8.2,
    innerHeightMm: 4.8,
    cavityDiameterMm: 28.0,
    dialWindowMm: 28.5,
    rehautInnerRadiusMm: 13.8,
    lugWidthMm: 20,
    crownStemOffsetMm: 1.65,
    supportsBezel: false,
    supportsChapterRing: false,
    hasExhibitionBack: true,
    priceUsd: 290,
    priceInr: 24200,
    specsApprox: true,
  },
  {
    id: 'case_journe_40',
    name: 'Haute Horlogerie 40 mm',
    subtitle: 'Slim domed dress profile · Wide exhibition back · 20 mm lugs',
    shape: 'round',
    exteriorStyle: 'journe_dress',
    diameterMm: 40.0,
    lugToLugMm: 46.8,
    thicknessMm: 10.6,
    innerHeightMm: 7.2,
    cavityDiameterMm: 31.6,
    dialWindowMm: 28.8,
    rehautInnerRadiusMm: 14.5,
    lugWidthMm: 20,
    crownStemOffsetMm: 2.35,
    supportsBezel: false,
    supportsChapterRing: false,
    hasExhibitionBack: true,
    priceUsd: 440,
    priceInr: 36800,
    specsApprox: true,
  },
  {
    id: 'case_astronomia_47',
    name: 'Sapphire Observatory Dome 47 mm',
    subtitle: 'High-domed sapphire dome · Openworked lugs · Full 3D orbital stage',
    shape: 'round',
    exteriorStyle: 'observatory_dome',
    diameterMm: 47.0,
    lugToLugMm: 53.5,
    thicknessMm: 21.0,
    innerHeightMm: 16.5,
    cavityDiameterMm: 38.0,
    dialWindowMm: 36.0,
    rehautInnerRadiusMm: 17.5,
    lugWidthMm: 22,
    crownStemOffsetMm: 4.5,
    supportsBezel: false,
    supportsChapterRing: false,
    hasExhibitionBack: true,
    priceUsd: 780,
    priceInr: 65000,
    specsApprox: true,
  },
  {
    id: 'case_quartz_field_38',
    name: 'Slim Field Quartz 38 mm',
    subtitle: 'Ultra-slim 7.6 mm profile (4.4 mm cavity · Seiko 7N42 fit)',
    shape: 'round',
    exteriorStyle: 'quartz_slim',
    diameterMm: 38.0,
    lugToLugMm: 44.8,
    thicknessMm: 7.6,
    innerHeightMm: 4.4,
    cavityDiameterMm: 26.8,
    dialWindowMm: 28.5,
    rehautInnerRadiusMm: 13.7,
    lugWidthMm: 20,
    crownStemOffsetMm: 1.3,
    supportsBezel: false,
    supportsChapterRing: false,
    hasExhibitionBack: false,
    priceUsd: 48,
    priceInr: 4000,
    specsApprox: true,
  },
  {
    id: 'case_panda_chrono_39',
    name: 'Racing Chrono 39 mm',
    subtitle: 'Fixed Ceramic Tachymeter · Dual 2h/4h Chrono Pushers (VK63)',
    shape: 'round',
    exteriorStyle: 'chrono_panda',
    diameterMm: 39.0,
    lugToLugMm: 46.5,
    thicknessMm: 12.2,
    innerHeightMm: 7.8,
    cavityDiameterMm: 31.8,
    dialWindowMm: 28.5,
    rehautInnerRadiusMm: 13.8,
    lugWidthMm: 20,
    crownStemOffsetMm: 2.3,
    supportsBezel: false,
    supportsTachymeter: true,
    supportsChapterRing: false,
    hasExhibitionBack: false,
    priceUsd: 118,
    priceInr: 9900,
    specsApprox: true,
  },
  {
    id: 'case_zaratsu_40',
    name: 'Zaratsu Heritage 40 mm',
    subtitle: 'Sharp mirror-beveled Zaratsu facets · Spring Drive Exhibition Back',
    shape: 'round',
    exteriorStyle: 'zaratsu',
    diameterMm: 40.5,
    lugToLugMm: 46.6,
    thicknessMm: 12.5,
    innerHeightMm: 8.0,
    cavityDiameterMm: 31.2,
    dialWindowMm: 28.6,
    rehautInnerRadiusMm: 14.0,
    lugWidthMm: 20,
    crownStemOffsetMm: 2.4,
    supportsBezel: false,
    supportsChapterRing: false,
    hasExhibitionBack: true,
    priceUsd: 495,
    priceInr: 41500,
    specsApprox: true,
  },
  {
    id: 'case_field_40',
    name: 'Round Diver / Field 40 mm',
    subtitle: 'Rotating bezel insert + Chapter ring · Exhibition back',
    shape: 'round',
    exteriorStyle: 'round_std',
    diameterMm: 40.0,
    lugToLugMm: 47.2,
    thicknessMm: 12.6,
    innerHeightMm: 8.2,
    cavityDiameterMm: 29.2,
    dialWindowMm: 28.5,
    rehautInnerRadiusMm: 13.7,
    lugWidthMm: 20,
    crownStemOffsetMm: 2.3,
    supportsBezel: true,
    supportsChapterRing: true,
    hasExhibitionBack: true,
    priceUsd: 85,
    priceInr: 7100,
    specsApprox: true,
  },
  {
    id: 'case_dress_36',
    name: 'Round Dress 36 mm',
    subtitle: 'Clean stepped bezel · Exhibition back · 20 mm lugs',
    shape: 'round',
    exteriorStyle: 'round_std',
    diameterMm: 36.0,
    lugToLugMm: 43.5,
    thicknessMm: 10.4,
    innerHeightMm: 7.6,
    cavityDiameterMm: 28.4,
    dialWindowMm: 28.5,
    rehautInnerRadiusMm: 13.5,
    lugWidthMm: 20,
    crownStemOffsetMm: 2.4,
    supportsBezel: false,
    supportsChapterRing: false,
    hasExhibitionBack: true,
    priceUsd: 65,
    priceInr: 5400,
    specsApprox: true,
  },
  {
    id: 'case_tank_classic',
    name: 'Rectangular Tank 25.5 × 33.7 mm',
    subtitle: 'Slim gadrooned brancards · 19 mm lugs · Cabochon crown',
    shape: 'rectangular',
    exteriorStyle: 'tank',
    widthMm: 25.5,
    lengthMm: 33.7,
    lugToLugMm: 33.7,
    thicknessMm: 6.6,
    innerHeightMm: 4.6,
    cavityWidthMm: 21.2,
    cavityLengthMm: 26.8,
    dialWindowWidthMm: 19.6,
    dialWindowHeightMm: 24.4,
    rehautInnerRadiusMm: 9.6,
    lugWidthMm: 19,
    crownStemOffsetMm: 1.15,
    supportsBezel: false,
    supportsChapterRing: false,
    hasExhibitionBack: false,
    priceUsd: 58,
    priceInr: 4800,
    specsApprox: true,
  },
  {
    id: 'case_tank_xl',
    name: 'Rectangular Tank Large 28 × 38 mm',
    subtitle: 'Bold rectangular silhouette · 20 mm lugs · Cabochon crown',
    shape: 'rectangular',
    exteriorStyle: 'tank',
    widthMm: 28.0,
    lengthMm: 38.0,
    lugToLugMm: 38.0,
    thicknessMm: 8.8,
    innerHeightMm: 6.5,
    cavityWidthMm: 23.8,
    cavityLengthMm: 29.0,
    dialWindowWidthMm: 21.6,
    dialWindowHeightMm: 27.0,
    rehautInnerRadiusMm: 10.6,
    lugWidthMm: 20,
    crownStemOffsetMm: 1.2,
    supportsBezel: false,
    supportsChapterRing: false,
    hasExhibitionBack: false,
    priceUsd: 74,
    priceInr: 6200,
    specsApprox: true,
  },
]

export const CASE_FINISH_OPTIONS: CaseFinishOption[] = [
  { id: 'silver_brushed', name: 'Brushed Steel', hex: '#D4DAE2', metalness: 0.86, roughness: 0.28 },
  { id: 'gold_yg', name: 'Yellow Gold', hex: '#E3C068', metalness: 0.88, roughness: 0.24 },
  { id: 'rose_gold', name: 'Rose Gold', hex: '#DDA08E', metalness: 0.84, roughness: 0.26 },
  { id: 'black_pvd', name: 'Matte PVD Black', hex: '#2C3038', metalness: 0.65, roughness: 0.42 },
]

export const DIAL_CATALOG: DialCatalogItem[] = [
  {
    id: 'wave_diver_blue',
    name: 'Laser-Engraved Wave Blue',
    subtitle: 'Undulating ocean wave grooves on cobalt',
    baseHex: '#0F3B78',
    accentHex: '#2563EB',
    textureKind: 'wave',
    supportedShapes: ['round', 'rectangular'],
    priceUsd: 68,
    priceInr: 5700,
  },
  {
    id: 'sunburst_champagne_fluted',
    name: 'Sunburst Champagne Dress',
    subtitle: 'Warm luminous gold radial sheen',
    baseHex: '#DFBE76',
    accentHex: '#F7E5B4',
    textureKind: 'sunburst',
    supportedShapes: ['round', 'rectangular'],
    priceUsd: 64,
    priceInr: 5300,
  },
  {
    id: 'guilloche_silver',
    name: 'Clous de Paris Guilloché',
    subtitle: 'Silver hobnail · Sub-sec & 160h arc',
    baseHex: '#E5E7EB',
    accentHex: '#FFFFFF',
    textureKind: 'guilloche',
    supportedShapes: ['round', 'rectangular'],
    priceUsd: 92,
    priceInr: 7700,
  },
  {
    id: 'chrome_bleu',
    name: 'Tantalum Chrome Blue',
    subtitle: 'Electric mirror-finish cobalt dress',
    baseHex: '#1D4ED8',
    accentHex: '#60A5FA',
    textureKind: 'chrome_blue',
    supportedShapes: ['round', 'rectangular'],
    priceUsd: 84,
    priceInr: 7000,
  },
  {
    id: 'aventurine_cosmos',
    name: 'Starry Aventurine Celestial',
    subtitle: 'Deep midnight indigo w/ starlight',
    baseHex: '#0B122B',
    accentHex: '#1E3A8A',
    textureKind: 'aventurine',
    supportedShapes: ['round', 'rectangular'],
    priceUsd: 115,
    priceInr: 9600,
  },
  {
    id: 'sunburst_blue',
    name: 'Sunburst Cobalt Blue',
    subtitle: 'Anisotropic radial brushed blue',
    baseHex: '#183A6B',
    accentHex: '#2C5EA8',
    textureKind: 'sunburst',
    supportedShapes: ['round', 'rectangular'],
    priceUsd: 34,
    priceInr: 2800,
  },
  {
    id: 'oxblood_lacquer',
    name: 'Oxblood Lacquer',
    subtitle: 'Deep burgundy radial gloss vignette',
    baseHex: '#5A1320',
    accentHex: '#8C2336',
    textureKind: 'lacquer',
    supportedShapes: ['round', 'rectangular'],
    priceUsd: 38,
    priceInr: 3200,
  },
  {
    id: 'champagne_gilt',
    name: 'Champagne Gilt Satin',
    subtitle: 'Warm vertical-brushed dress tone',
    baseHex: '#DFC89D',
    accentHex: '#F0DFBA',
    textureKind: 'satin',
    supportedShapes: ['round', 'rectangular'],
    priceUsd: 36,
    priceInr: 3000,
  },
  {
    id: 'matte_black',
    name: 'Matte Instrument Black',
    subtitle: 'Low-glare field/tool finish',
    baseHex: '#16181D',
    accentHex: '#242830',
    textureKind: 'matte',
    supportedShapes: ['round', 'rectangular'],
    priceUsd: 28,
    priceInr: 2300,
  },
  {
    id: 'forest_green',
    name: 'Sunburst Emerald Green',
    subtitle: 'Rich British racing green sheen',
    baseHex: '#173E31',
    accentHex: '#25644F',
    textureKind: 'sunburst',
    supportedShapes: ['round', 'rectangular'],
    priceUsd: 36,
    priceInr: 3000,
  },
  {
    id: 'porcelain_white',
    name: 'Porcelain Enamel',
    subtitle: 'Crisp warm cream/white enamel look',
    baseHex: '#F2EFE9',
    accentHex: '#FFFFFF',
    textureKind: 'enamel',
    supportedShapes: ['round', 'rectangular'],
    priceUsd: 35,
    priceInr: 2900,
  },
  {
    id: 'waffle_slate',
    name: 'Guilloché Waffle Slate',
    subtitle: 'Procedural clous-de-Paris micro-grid',
    baseHex: '#2D3440',
    accentHex: '#434E60',
    textureKind: 'waffle',
    supportedShapes: ['round', 'rectangular'],
    priceUsd: 44,
    priceInr: 3700,
  },
  {
    id: 'panda_chrono_white',
    name: 'Panda Chrono White/Black',
    subtitle: 'Silver-white w/ 3 contrasting dark subdials (3/6/9)',
    baseHex: '#F3F4F6',
    accentHex: '#181A1F',
    textureKind: 'panda_chrono',
    supportedShapes: ['round'],
    priceUsd: 46,
    priceInr: 3850,
  },
  {
    id: 'snowflake_white',
    name: 'Snowflake Ice-Frost',
    subtitle: 'Shinshu ice-drift grain + 72h reserve fan (7-8h)',
    baseHex: '#F5F7FA',
    accentHex: '#DCE4EE',
    textureKind: 'snowflake',
    supportedShapes: ['round'],
    priceUsd: 88,
    priceInr: 7400,
  },
  {
    id: 'open_heart_onyx',
    name: 'Open-Heart Onyx',
    subtitle: '6 o’clock balance window (Round Auto only)',
    baseHex: '#14161B',
    accentHex: '#232730',
    textureKind: 'open_heart',
    supportedShapes: ['round'],
    priceUsd: 48,
    priceInr: 4000,
  },
]

export const DIAL_SIZE_PROFILES: DialSizeProfile[] = [
  { id: 'round_28_5', label: 'Round 28.5 mm', shape: 'round', diameterMm: 28.5 },
  { id: 'round_36_0', label: 'Observatory 36.0 mm', shape: 'round', diameterMm: 36.0 },
  {
    id: 'tank_classic_19_6',
    label: 'Tank 19.6 × 24.4 mm',
    shape: 'rectangular',
    widthMm: 19.6,
    heightMm: 24.4,
  },
  {
    id: 'tank_xl_21_6',
    label: 'Tank XL 21.6 × 27.0 mm',
    shape: 'rectangular',
    widthMm: 21.6,
    heightMm: 27.0,
  },
]

export const HAND_SHAPE_CATALOG: HandShapeItem[] = [
  {
    id: 'sword',
    name: 'Faceted Sword',
    subtitle: 'Sport / diver tapered blade',
    hourLengthMm: 6.8,
    minuteLengthMm: 10.6,
    secondsLengthMm: 11.6,
    priceUsd: 18,
    priceInr: 1500,
  },
  {
    id: 'baton',
    name: 'Architectural Baton',
    subtitle: 'Clean parallel stick with crisp lume bar',
    hourLengthMm: 6.6,
    minuteLengthMm: 10.2,
    secondsLengthMm: 11.4,
    priceUsd: 16,
    priceInr: 1350,
  },
  {
    id: 'dauphine',
    name: 'Dress Dauphine',
    subtitle: 'Sharp triangular bevels for dress & Tank',
    hourLengthMm: 5.8,
    minuteLengthMm: 8.8,
    secondsLengthMm: 9.2,
    priceUsd: 20,
    priceInr: 1700,
  },
  {
    id: 'benz',
    name: 'Cathedral / Explorer',
    subtitle: 'High-legibility diver silhouette',
    hourLengthMm: 6.9,
    minuteLengthMm: 10.8,
    secondsLengthMm: 11.8,
    priceUsd: 22,
    priceInr: 1850,
  },
]

export const BEZEL_CATALOG: BezelCatalogItem[] = [
  { id: 'bezel_smooth', name: 'Smooth Polished Bezel', style: 'smooth', insertHex: '#D4DAE2', accentHex: '#EEF2F6', priceUsd: 14, priceInr: 1200 },
  { id: 'bezel_dive_black', name: 'Dive 60-Min (Black)', style: 'dive', insertHex: '#1B1F26', accentHex: '#E8EEF5', priceUsd: 26, priceInr: 2200 },
  { id: 'bezel_dive_green', name: 'Dive Ceramic (Green)', style: 'dive', insertHex: '#195E47', accentHex: '#E8EEF5', priceUsd: 28, priceInr: 2350 },
  { id: 'bezel_fluted', name: '72-Flute Dress Bezel', style: 'fluted', insertHex: '#E3C068', accentHex: '#F3E3B3', priceUsd: 45, priceInr: 3800 },
  { id: 'bezel_tachymeter', name: 'Ceramic Tachymeter 400 UPH', style: 'tachymeter', insertHex: '#15181E', accentHex: '#F8FAFC', priceUsd: 34, priceInr: 2850 },
]

export const CHAPTER_RING_CATALOG: ChapterRingItem[] = [
  { id: 'ring_none', name: 'Clean Rehaut (None)', ringHex: '#9CA3AF', hasTicks: false, priceUsd: 0, priceInr: 0 },
  { id: 'ring_brushed_steel', name: 'Brushed Steel Rehaut', ringHex: '#CBD5E1', hasTicks: false, priceUsd: 10, priceInr: 850 },
  { id: 'ring_minute_track', name: 'Minute Track Rehaut', ringHex: '#1F242D', hasTicks: true, priceUsd: 14, priceInr: 1200 },
]

export const STRAP_CATALOG: StrapCatalogItem[] = [
  { id: 'strap_steel_bracelet', name: 'Brushed 316L Oyster (20 mm)', material: 'steel', widthMm: 20, primaryHex: '#B8C0CA', stitchHex: '#E2E8F0', priceUsd: 45, priceInr: 3800 },
  { id: 'strap_jubilee_bracelet', name: '5-Link Jubilee Bracelet (20 mm)', material: 'jubilee', widthMm: 20, primaryHex: '#CBD5E1', stitchHex: '#F8FAFC', priceUsd: 58, priceInr: 4900 },
  { id: 'strap_black_leather', name: 'Black Alligator Butterfly (20 mm)', material: 'leather', widthMm: 20, primaryHex: '#1D1F24', stitchHex: '#3A3F4B', priceUsd: 28, priceInr: 2300 },
  { id: 'strap_espresso_tank', name: 'Espresso Leather Butterfly (19 mm)', material: 'leather', widthMm: 19, primaryHex: '#4A2C20', stitchHex: '#6F4736', priceUsd: 30, priceInr: 2500 },
  { id: 'strap_tan_suede', name: 'Tan Vintage Suede (20 mm)', material: 'suede', widthMm: 20, primaryHex: '#B68A59', stitchHex: '#DFC39D', priceUsd: 26, priceInr: 2200 },
  { id: 'strap_olive_nato', name: 'Olive Ribbed Canvas (20 mm)', material: 'nato', widthMm: 20, primaryHex: '#4A5540', stitchHex: '#6B7A5D', priceUsd: 18, priceInr: 1500 },
  { id: 'strap_observatory_22', name: 'Midnight Alligator Observatory (22 mm)', material: 'leather', widthMm: 22, primaryHex: '#17223B', stitchHex: '#3B5998', priceUsd: 65, priceInr: 5400 },
]

export type DesignPresetId =
  | 'omega_seamaster_8900'
  | 'rolex_datejust_3235'
  | 'jlc_ultrathin_899'
  | 'fpj_octa_1300_3'
  | 'jacob_astronomia_jcam11'
  | 'seiko_quartz_38'
  | 'seiko_vk63_panda'
  | 'gs_snowflake_9r65'
  | 'classic_tank'
  | 'nh35_diver_40'

export interface DesignPreset {
  id: DesignPresetId
  label: string
  caseId: CaseCatalogId
  caseFinish: CaseFinishId
  movementId: MovementCatalogId
  dialId: DialFinishId
  dialSizeProfile: DialSizeProfileId
  indexStyle: DialIndexStyle
  showDateWindow: boolean
  showCyclopsLens?: boolean
  handShape: HandShapeId
  handPostFamily: HandPostSpecId
  handFinish: 'rhodium_lume' | 'blued_steel' | 'gilt_gold' | 'coral_tip' | 'rose_gold' | 'obsidian_lume'
  showSecondsHand: boolean
  bezelId: BezelCatalogId
  chapterRingId: ChapterRingId
  strapId: StrapCatalogId
}

export const DESIGN_PRESETS: DesignPreset[] = [
  {
    id: 'omega_seamaster_8900',
    label: 'Omega Seamaster 8900',
    caseId: 'case_omega_diver_41',
    caseFinish: 'silver_brushed',
    movementId: 'omega_8900',
    dialId: 'wave_diver_blue',
    dialSizeProfile: 'round_28_5',
    indexStyle: 'baton',
    showDateWindow: true,
    showCyclopsLens: false,
    handShape: 'sword',
    handPostFamily: 'nh35',
    handFinish: 'rhodium_lume',
    showSecondsHand: true,
    bezelId: 'bezel_dive_black',
    chapterRingId: 'ring_minute_track',
    strapId: 'strap_steel_bracelet',
  },
  {
    id: 'rolex_datejust_3235',
    label: 'Rolex Datejust Fluted 3235',
    caseId: 'case_fluted_40',
    caseFinish: 'silver_brushed',
    movementId: 'rolex_3235',
    dialId: 'sunburst_champagne_fluted',
    dialSizeProfile: 'round_28_5',
    indexStyle: 'baton',
    showDateWindow: true,
    showCyclopsLens: true,
    handShape: 'baton',
    handPostFamily: 'nh35',
    handFinish: 'gilt_gold',
    showSecondsHand: true,
    bezelId: 'bezel_fluted',
    chapterRingId: 'ring_none',
    strapId: 'strap_jubilee_bracelet',
  },
  {
    id: 'jlc_ultrathin_899',
    label: 'JLC Ultra-Thin 899',
    caseId: 'case_ultrathin_38',
    caseFinish: 'rose_gold',
    movementId: 'jlc_899',
    dialId: 'porcelain_white',
    dialSizeProfile: 'round_28_5',
    indexStyle: 'baton',
    showDateWindow: false,
    showCyclopsLens: false,
    handShape: 'dauphine',
    handPostFamily: 'nh35',
    handFinish: 'gilt_gold',
    showSecondsHand: true,
    bezelId: 'bezel_smooth',
    chapterRingId: 'ring_none',
    strapId: 'strap_black_leather',
  },
  {
    id: 'fpj_octa_1300_3',
    label: 'F.P. Journe Octa 1300.3',
    caseId: 'case_journe_40',
    caseFinish: 'rose_gold',
    movementId: 'fpj_1300_3',
    dialId: 'guilloche_silver',
    dialSizeProfile: 'round_28_5',
    indexStyle: 'arabic',
    showDateWindow: true,
    showCyclopsLens: false,
    handShape: 'dauphine',
    handPostFamily: 'nh35',
    handFinish: 'blued_steel',
    showSecondsHand: false,
    bezelId: 'bezel_smooth',
    chapterRingId: 'ring_none',
    strapId: 'strap_black_leather',
  },
  {
    id: 'jacob_astronomia_jcam11',
    label: 'Jacob & Co. Astronomia',
    caseId: 'case_astronomia_47',
    caseFinish: 'rose_gold',
    movementId: 'jacob_jcam11',
    dialId: 'aventurine_cosmos',
    dialSizeProfile: 'round_36_0',
    indexStyle: 'sterile',
    showDateWindow: false,
    showCyclopsLens: false,
    handShape: 'dauphine',
    handPostFamily: 'nh35',
    handFinish: 'gilt_gold',
    showSecondsHand: false,
    bezelId: 'bezel_smooth',
    chapterRingId: 'ring_none',
    strapId: 'strap_observatory_22',
  },
  {
    id: 'classic_tank',
    label: 'Classic Dress Tank',
    caseId: 'case_tank_classic',
    caseFinish: 'gold_yg',
    movementId: 'tank_quartz_slim',
    dialId: 'champagne_gilt',
    dialSizeProfile: 'tank_classic_19_6',
    indexStyle: 'roman',
    showDateWindow: false,
    showCyclopsLens: false,
    handShape: 'dauphine',
    handPostFamily: 'quartz',
    handFinish: 'blued_steel',
    showSecondsHand: false,
    bezelId: 'bezel_smooth',
    chapterRingId: 'ring_none',
    strapId: 'strap_espresso_tank',
  },
  {
    id: 'nh35_diver_40',
    label: 'Seiko NH35 Diver 40',
    caseId: 'case_field_40',
    caseFinish: 'silver_brushed',
    movementId: 'seiko_nh35',
    dialId: 'sunburst_blue',
    dialSizeProfile: 'round_28_5',
    indexStyle: 'baton',
    showDateWindow: true,
    showCyclopsLens: false,
    handShape: 'sword',
    handPostFamily: 'nh35',
    handFinish: 'rhodium_lume',
    showSecondsHand: true,
    bezelId: 'bezel_dive_black',
    chapterRingId: 'ring_minute_track',
    strapId: 'strap_steel_bracelet',
  },
  {
    id: 'seiko_quartz_38',
    label: 'Seiko Classic Quartz 38',
    caseId: 'case_quartz_field_38',
    caseFinish: 'silver_brushed',
    movementId: 'seiko_7n42',
    dialId: 'matte_black',
    dialSizeProfile: 'round_28_5',
    indexStyle: 'baton',
    showDateWindow: true,
    showCyclopsLens: false,
    handShape: 'baton',
    handPostFamily: 'quartz',
    handFinish: 'rhodium_lume',
    showSecondsHand: true,
    bezelId: 'bezel_smooth',
    chapterRingId: 'ring_none',
    strapId: 'strap_black_leather',
  },
  {
    id: 'seiko_vk63_panda',
    label: 'Seiko VK63 Panda Chrono 39',
    caseId: 'case_panda_chrono_39',
    caseFinish: 'silver_brushed',
    movementId: 'seiko_vk63',
    dialId: 'panda_chrono_white',
    dialSizeProfile: 'round_28_5',
    indexStyle: 'baton',
    showDateWindow: false,
    showCyclopsLens: false,
    handShape: 'baton',
    handPostFamily: 'nh35',
    handFinish: 'coral_tip',
    showSecondsHand: true,
    bezelId: 'bezel_tachymeter',
    chapterRingId: 'ring_none',
    strapId: 'strap_steel_bracelet',
  },
  {
    id: 'gs_snowflake_9r65',
    label: 'Grand Seiko Snowflake 9R65',
    caseId: 'case_zaratsu_40',
    caseFinish: 'silver_brushed',
    movementId: 'gs_9r65',
    dialId: 'snowflake_white',
    dialSizeProfile: 'round_28_5',
    indexStyle: 'baton',
    showDateWindow: true,
    showCyclopsLens: false,
    handShape: 'dauphine',
    handPostFamily: 'nh35',
    handFinish: 'blued_steel',
    showSecondsHand: true,
    bezelId: 'bezel_smooth',
    chapterRingId: 'ring_none',
    strapId: 'strap_steel_bracelet',
  },
]

export function findCase(id: CaseCatalogId | string): CaseCatalogItem {
  return CASE_CATALOG.find((c) => c.id === id) ?? CASE_CATALOG[0]
}
export function findMovement(id: MovementCatalogId | string): MovementCatalogItem {
  const normalized =
    id === 'nh35_std' ? 'seiko_nh35' : id === 'nh35_hibeat' ? 'rolex_3235' : id
  const found = MOVEMENT_CATALOG.find((m) => m.id === normalized)
  if (found) return found
  const cal = findCaliber('seiko_nh35')
  return MOVEMENT_CATALOG.find((m) => m.id === cal.id) ?? MOVEMENT_CATALOG[0]
}
export function findDial(id: DialFinishId | string): DialCatalogItem {
  return DIAL_CATALOG.find((d) => d.id === id) ?? DIAL_CATALOG[0]
}
export function findDialSize(id: DialSizeProfileId | string): DialSizeProfile {
  return DIAL_SIZE_PROFILES.find((d) => d.id === id) ?? DIAL_SIZE_PROFILES[0]
}
export function findHandShape(id: HandShapeId | string): HandShapeItem {
  return HAND_SHAPE_CATALOG.find((h) => h.id === id) ?? HAND_SHAPE_CATALOG[0]
}
export function findStrap(id: StrapCatalogId | string): StrapCatalogItem {
  return STRAP_CATALOG.find((s) => s.id === id) ?? STRAP_CATALOG[0]
}
export function findCaseFinish(id: CaseFinishId | string): CaseFinishOption {
  return CASE_FINISH_OPTIONS.find((f) => f.id === id) ?? CASE_FINISH_OPTIONS[0]
}
export function findBezel(id: BezelCatalogId | string): BezelCatalogItem {
  return BEZEL_CATALOG.find((b) => b.id === id) ?? BEZEL_CATALOG[0]
}
export function findChapterRing(id: ChapterRingId | string): ChapterRingItem {
  return CHAPTER_RING_CATALOG.find((r) => r.id === id) ?? CHAPTER_RING_CATALOG[0]
}
