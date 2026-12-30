/**
 * Pure TypeScript schema & typed node-graph contract for the Custom Exterior Node & Code Builder.
 * Zero React or Three.js dependencies.
 * Strictly white-labeled under CalibreBench nomenclature.
 */

import type { CompatibilitySeverity } from '../engine/compatibility'

export type ExteriorSocketType =
  | 'palette'
  | 'texture'
  | 'geometry'
  | 'markers'
  | 'hands'
  | 'exterior'

export const EXTERIOR_SOCKET_META: Record<
  ExteriorSocketType,
  { type: ExteriorSocketType; label: string; colorHex: string }
> = {
  palette: { type: 'palette', label: 'Palette', colorHex: '#E2BE72' },
  texture: { type: 'texture', label: 'Texture', colorHex: '#AB70B6' },
  geometry: { type: 'geometry', label: 'Geometry', colorHex: '#7CC4FA' },
  markers: { type: 'markers', label: 'Markers', colorHex: '#34D399' },
  hands: { type: 'hands', label: 'Hands', colorHex: '#F06449' },
  exterior: { type: 'exterior', label: 'Exterior', colorHex: '#C8A96A' },
}

export type ExteriorCaseShape = 'round' | 'cushion' | 'octagonal' | 'brancard' | 'tonneau'
export type ExteriorLugStyle = 'tapered' | 'lyre' | 'crown_guard' | 'stepped_brancard' | 'integrated'
export type ExteriorFinishStyle = 'brushed' | 'polished' | 'satin' | 'matte_pvd' | 'ceramic'

export type ExteriorBezelStyle =
  | 'smooth'
  | 'stepped'
  | 'fluted'
  | 'coin_edge'
  | 'tachymeter'
  | 'dive_60'

export type ExteriorCrownStyle = 'fluted' | 'screw_down' | 'octagonal_cabochon' | 'slim_dress'

export type ExteriorDialTexture =
  | 'lacquer'
  | 'sunburst'
  | 'guilloche'
  | 'waves'
  | 'waffle'
  | 'frosted_drift'
  | 'radial_vignette'
  | 'open_heart'
  | 'panda_subdials'
  | 'matte_grain'

export type ExteriorIndexStyle = 'baton' | 'roman' | 'arabic' | 'dive_dot' | 'sector' | 'sterile'
export type ExteriorDateWindow = 'none' | '3h' | '6h'
export type ExteriorBrandingFont = 'serif' | 'sans' | 'script' | 'mono'
export type ExteriorHandStyle = 'sword' | 'baton' | 'dauphine' | 'leaf' | 'ring_pointer' | 'alpha'
export type ExteriorCounterpoiseStyle = 'circle' | 'taper' | 'spade' | 'none'

export type ExteriorStrapType =
  | 'leather'
  | 'suede'
  | 'canvas'
  | 'bracelet_3link'
  | 'bracelet_5link'
  | 'smooth_rubber'

export type ExteriorClaspStyle = 'tang' | 'butterfly' | 'deployant'
export type ExteriorCrystalStyle = 'flat' | 'domed' | 'box_dome'

export interface CustomExteriorSpec {
  version: 1
  name: string
  case: {
    shape: ExteriorCaseShape
    widthMm: number // 24 .. 47
    lugToLugMm: number // 32 .. 55
    thicknessMm: number // 6.0 .. 18.0
    cornerRadius: number // 0 .. 1
    lugStyle: ExteriorLugStyle
    lugWidthMm: number // 16 .. 24
    metalHex: string
    accentMetalHex: string
    finish: ExteriorFinishStyle
    metalness: number // 0 .. 1
    roughness: number // 0.08 .. 0.92
  }
  bezel: {
    style: ExteriorBezelStyle
    fluteCount: number // 24 .. 96
    widthScale: number // 0.5 .. 1.6
    colorHex: string
    insertColorHex: string
    lumePip: boolean
    markerHex: string
  }
  crown: {
    style: ExteriorCrownStyle
    diameterScale: number // 0.7 .. 1.4
    colorHex: string
    cabochonHex?: string
  }
  dial: {
    texture: ExteriorDialTexture
    primaryHex: string
    secondaryHex: string
    patternIntensity: number // 0 .. 1
    glossiness: number // 0 .. 1
    sunburstAngleDeg: number // 0 .. 360
    rehautHex: string
    showChapterTrack: boolean
  }
  indices: {
    style: ExteriorIndexStyle
    colorHex: string
    lumeHex: string
    lumeEnabled: boolean
    scale: number // 0.7 .. 1.3
    dateWindow: ExteriorDateWindow
    dateMagnifier: boolean
  }
  branding: {
    line1: string
    line2: string
    font: ExteriorBrandingFont
    colorHex: string
    size: number // 0.6 .. 1.6
    yOffset: number // -100 .. 100
    arc: number // -100 .. 100
    logoDataUrl?: string
  }
  hands: {
    style: ExteriorHandStyle
    hourMinHex: string
    secondsHex: string
    lumeHex: string
    showLume: boolean
    showSeconds: boolean
    widthScale: number // 0.7 .. 1.4
    counterpoise: ExteriorCounterpoiseStyle
  }
  strap: {
    type: ExteriorStrapType
    widthMm: number // 16 .. 24
    taperMm: number // 0 .. 4
    colorHex: string
    secondaryHex: string
    stitchHex: string
    showStitching: boolean
    claspFinishHex: string
    claspStyle: ExteriorClaspStyle
  }
  crystal: {
    style: ExteriorCrystalStyle
    domeHeightMm: number // 0 .. 4.0
    arTintHex: string
    opacity: number // 0.06 .. 0.22
  }
}

export type ExteriorNodeCategory =
  | 'color'
  | 'casework'
  | 'dial'
  | 'hands_strap'
  | 'output'

export type ExteriorNodeKind =
  | 'color_swatch'
  | 'two_tone_gradient'
  | 'case_builder'
  | 'bezel_crown'
  | 'dial_surface'
  | 'indices_date'
  | 'dial_branding'
  | 'hands_designer'
  | 'strap_clasp'
  | 'sapphire_crystal'
  | 'exterior_output'

export interface ExteriorPortDef {
  id: string
  label: string
  socketType: ExteriorSocketType
  accepts?: ExteriorSocketType[]
}

export interface ExteriorNodeConfigMap {
  color_swatch: {
    label: string
    hex: string
    accentHex: string
    finish: ExteriorFinishStyle
  }
  two_tone_gradient: {
    primaryHex: string
    secondaryHex: string
    angleDeg: number
    radialMode: 'radial' | 'linear' | 'vignette'
  }
  case_builder: {
    shape: ExteriorCaseShape
    widthMm: number
    lugToLugMm: number
    thicknessMm: number
    cornerRadius: number
    lugStyle: ExteriorLugStyle
    lugWidthMm: number
    metalHex: string
    accentMetalHex: string
    finish: ExteriorFinishStyle
  }
  bezel_crown: {
    bezelStyle: ExteriorBezelStyle
    fluteCount: number
    widthScale: number
    bezelHex: string
    insertHex: string
    lumePip: boolean
    markerHex: string
    crownStyle: ExteriorCrownStyle
    crownScale: number
    crownHex: string
    cabochonHex: string
  }
  dial_surface: {
    texture: ExteriorDialTexture
    primaryHex: string
    secondaryHex: string
    patternIntensity: number
    glossiness: number
    sunburstAngleDeg: number
    rehautHex: string
    showChapterTrack: boolean
  }
  indices_date: {
    style: ExteriorIndexStyle
    colorHex: string
    lumeHex: string
    lumeEnabled: boolean
    scale: number
    dateWindow: ExteriorDateWindow
    dateMagnifier: boolean
  }
  dial_branding: {
    line1: string
    line2: string
    font: ExteriorBrandingFont
    colorHex: string
    size: number
    yOffset: number
    arc: number
    logoDataUrl: string
  }
  hands_designer: {
    style: ExteriorHandStyle
    hourMinHex: string
    secondsHex: string
    lumeHex: string
    showLume: boolean
    showSeconds: boolean
    widthScale: number
    counterpoise: ExteriorCounterpoiseStyle
  }
  strap_clasp: {
    type: ExteriorStrapType
    widthMm: number
    taperMm: number
    colorHex: string
    secondaryHex: string
    stitchHex: string
    showStitching: boolean
    claspFinishHex: string
    claspStyle: ExteriorClaspStyle
  }
  sapphire_crystal: {
    style: ExteriorCrystalStyle
    domeHeightMm: number
    arTintHex: string
    opacity: number
  }
  exterior_output: {
    name: string
  }
}

export interface ExteriorNode<K extends ExteriorNodeKind = ExteriorNodeKind> {
  id: string
  kind: K
  position: { x: number; y: number }
  collapsed?: boolean
  config: ExteriorNodeConfigMap[K]
}

export interface ExteriorEdge {
  id: string
  sourceNodeId: string
  sourcePortId: string
  targetNodeId: string
  targetPortId: string
}

export interface ExteriorGraphDocument {
  version: 1
  templateId: string
  nodes: ExteriorNode[]
  edges: ExteriorEdge[]
}

export interface ExteriorDiagnostic {
  id: string
  severity: CompatibilitySeverity
  nodeId?: string
  edgeId?: string
  fieldPath?: string
  title: string
  detail: string
  fixHint?: string
}

export interface ExteriorEvaluationResult {
  status: 'valid' | 'warning' | 'error'
  spec: CustomExteriorSpec
  codeJson: string
  diagnostics: ExteriorDiagnostic[]
  activeEdgeIds: string[]
  brokenEdgeIds: string[]
  nodeStatus: Record<string, CompatibilitySeverity>
  fitSummary: {
    cavityOk: boolean
    heightOk: boolean
    lugStrapOk: boolean
    estimatedInnerWidthMm: number
    estimatedInnerHeightMm: number
    estimatedUsd: number
    estimatedInr: number
  }
}
