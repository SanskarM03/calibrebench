/**
 * Pure Topological Exterior Graph Compiler & JSON Schema Validator.
 * Zero React imports, zero Three.js imports, zero `eval()`.
 *
 * Evaluates node graphs + JSON edits into a validated `CustomExteriorSpec`,
 * checks horology case-cavity / inner-height / lug-strap fit against the active
 * calibre (or custom Node Builder movement), and supports two-way sync back to nodes.
 */

import { findCaliber } from '../data/calibers'
import { EXTERIOR_NODE_CATALOG } from '../data/exteriorTemplates'
import type { CustomWatchBlueprint } from '../types/nodeGraph'
import type {
  CustomExteriorSpec,
  ExteriorBezelStyle,
  ExteriorBrandingFont,
  ExteriorCaseShape,
  ExteriorClaspStyle,
  ExteriorCounterpoiseStyle,
  ExteriorCrownStyle,
  ExteriorCrystalStyle,
  ExteriorDateWindow,
  ExteriorDiagnostic,
  ExteriorDialTexture,
  ExteriorEdge,
  ExteriorEvaluationResult,
  ExteriorFinishStyle,
  ExteriorGraphDocument,
  ExteriorHandStyle,
  ExteriorIndexStyle,
  ExteriorLugStyle,
  ExteriorNode,
  ExteriorNodeConfigMap,
  ExteriorPortDef,
  ExteriorSocketType,
  ExteriorStrapType,
} from '../types/exteriorGraph'
import type { CompatibilitySeverity } from './compatibility'

const VALID_SHAPES: readonly ExteriorCaseShape[] = ['round', 'cushion', 'octagonal', 'brancard', 'tonneau']
const VALID_LUGS: readonly ExteriorLugStyle[] = ['tapered', 'lyre', 'crown_guard', 'stepped_brancard', 'integrated']
const VALID_FINISHES: readonly ExteriorFinishStyle[] = ['brushed', 'polished', 'satin', 'matte_pvd', 'ceramic']
const VALID_BEZELS: readonly ExteriorBezelStyle[] = ['smooth', 'stepped', 'fluted', 'coin_edge', 'tachymeter', 'dive_60']
const VALID_CROWNS: readonly ExteriorCrownStyle[] = ['fluted', 'screw_down', 'octagonal_cabochon', 'slim_dress']
const VALID_TEXTURES: readonly ExteriorDialTexture[] = [
  'lacquer', 'sunburst', 'guilloche', 'waves', 'waffle',
  'frosted_drift', 'radial_vignette', 'open_heart', 'panda_subdials', 'matte_grain',
]
const VALID_INDICES: readonly ExteriorIndexStyle[] = ['baton', 'roman', 'arabic', 'dive_dot', 'sector', 'sterile']
const VALID_DATES: readonly ExteriorDateWindow[] = ['none', '3h', '6h']
const VALID_FONTS: readonly ExteriorBrandingFont[] = ['serif', 'sans', 'script', 'mono']
const VALID_HANDS: readonly ExteriorHandStyle[] = ['sword', 'baton', 'dauphine', 'leaf', 'ring_pointer', 'alpha']
const VALID_COUNTERPOISE: readonly ExteriorCounterpoiseStyle[] = ['circle', 'taper', 'spade', 'none']
const VALID_STRAPS: readonly ExteriorStrapType[] = [
  'leather', 'suede', 'canvas', 'bracelet_3link', 'bracelet_5link', 'smooth_rubber',
]
const VALID_CLASPS: readonly ExteriorClaspStyle[] = ['tang', 'butterfly', 'deployant']
const VALID_CRYSTALS: readonly ExteriorCrystalStyle[] = ['flat', 'domed', 'box_dome']

const HEX_RE = /^#[0-9a-fA-F]{6}$/

export function isExteriorPortCompatible(
  sourceType: ExteriorSocketType,
  targetPort: ExteriorPortDef,
): boolean {
  if (targetPort.accepts && targetPort.accepts.length > 0) {
    return targetPort.accepts.includes(sourceType)
  }
  return sourceType === targetPort.socketType
}

export function finishToPBR(finish: ExteriorFinishStyle): { metalness: number; roughness: number } {
  switch (finish) {
    case 'polished':
      return { metalness: 0.94, roughness: 0.14 }
    case 'satin':
      return { metalness: 0.84, roughness: 0.34 }
    case 'matte_pvd':
      return { metalness: 0.62, roughness: 0.48 }
    case 'ceramic':
      return { metalness: 0.24, roughness: 0.18 }
    default:
      return { metalness: 0.88, roughness: 0.26 }
  }
}

export function sanitizeHex(raw: unknown, fallback: string): { hex: string; valid: boolean } {
  if (typeof raw === 'string' && HEX_RE.test(raw.trim())) {
    return { hex: raw.trim().toUpperCase(), valid: true }
  }
  return { hex: fallback.toUpperCase(), valid: false }
}

export function createDefaultExteriorSpec(): CustomExteriorSpec {
  return {
    version: 1,
    name: 'Custom Exterior Build',
    case: {
      shape: 'round',
      widthMm: 40.0,
      lugToLugMm: 47.2,
      thicknessMm: 11.8,
      cornerRadius: 0.35,
      lugStyle: 'tapered',
      lugWidthMm: 20,
      metalHex: '#D4DAE2',
      accentMetalHex: '#CBD5E1',
      finish: 'brushed',
      metalness: 0.88,
      roughness: 0.26,
    },
    bezel: {
      style: 'smooth',
      fluteCount: 72,
      widthScale: 1.0,
      colorHex: '#D4DAE2',
      insertColorHex: '#14171D',
      lumePip: false,
      markerHex: '#F8FAFC',
    },
    crown: {
      style: 'fluted',
      diameterScale: 1.0,
      colorHex: '#D4DAE2',
      cabochonHex: '#1D4ED8',
    },
    dial: {
      texture: 'sunburst',
      primaryHex: '#183A6B',
      secondaryHex: '#2E62AD',
      patternIntensity: 0.65,
      glossiness: 0.68,
      sunburstAngleDeg: 0,
      rehautHex: '#D4DAE2',
      showChapterTrack: true,
    },
    indices: {
      style: 'baton',
      colorHex: '#E8EEF5',
      lumeHex: '#A7F3D0',
      lumeEnabled: true,
      scale: 1.0,
      dateWindow: '3h',
      dateMagnifier: false,
    },
    branding: {
      line1: 'CALIBREBENCH',
      line2: 'ATELIER SERIES',
      font: 'serif',
      colorHex: '#E6E8EC',
      size: 1.0,
      yOffset: -36,
      arc: 0,
    },
    hands: {
      style: 'sword',
      hourMinHex: '#E8EEF5',
      secondsHex: '#F06449',
      lumeHex: '#BEE3F8',
      showLume: true,
      showSeconds: true,
      widthScale: 1.0,
      counterpoise: 'circle',
    },
    strap: {
      type: 'leather',
      widthMm: 20,
      taperMm: 2,
      colorHex: '#2A1D16',
      secondaryHex: '#473327',
      stitchHex: '#C8A96A',
      showStitching: true,
      claspFinishHex: '#D4DAE2',
      claspStyle: 'butterfly',
    },
    crystal: {
      style: 'domed',
      domeHeightMm: 1.1,
      arTintHex: '#93C5FD',
      opacity: 0.14,
    },
  }
}

export function validateExteriorSpec(raw: unknown): {
  spec: CustomExteriorSpec | null
  diagnostics: ExteriorDiagnostic[]
} {
  const diagnostics: ExteriorDiagnostic[] = []
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    diagnostics.push({
      id: 'schema_root',
      severity: 'error',
      fieldPath: '$',
      title: 'Invalid Exterior Schema Root',
      detail: 'Exterior recipe JSON must be a top-level object.',
    })
    return { spec: null, diagnostics }
  }

  const d = raw as Record<string, unknown>
  const base = createDefaultExteriorSpec()

  const checkEnum = <T extends string>(
    val: unknown,
    allowed: readonly T[],
    fallback: T,
    fieldPath: string,
  ): T => {
    if (typeof val === 'string' && allowed.includes(val as T)) {
      return val as T
    }
    if (val !== undefined) {
      diagnostics.push({
        id: `enum_${fieldPath}`,
        severity: 'error',
        fieldPath,
        title: `Invalid enum on ${fieldPath}`,
        detail: `${fieldPath}: "${String(val)}" is invalid. Expected one of: ${allowed.join(' | ')}.`,
      })
    }
    return fallback
  }

  const checkNum = (
    val: unknown,
    min: number,
    max: number,
    fallback: number,
    fieldPath: string,
    unit = '',
  ): number => {
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      if (val !== undefined) {
        diagnostics.push({
          id: `num_${fieldPath}`,
          severity: 'error',
          fieldPath,
          title: `Non-numeric value on ${fieldPath}`,
          detail: `${fieldPath}: expected finite number between ${min} and ${max}${unit ? ` ${unit}` : ''}.`,
        })
      }
      return fallback
    }
    if (val < min || val > max) {
      diagnostics.push({
        id: `bounds_${fieldPath}`,
        severity: 'error',
        fieldPath,
        title: `${fieldPath} out of range`,
        detail: `${fieldPath}: ${val}${unit ? ` ${unit}` : ''} exceeds valid bounds [${min}..${max}${unit ? ` ${unit}` : ''}].`,
      })
      return Math.max(min, Math.min(max, val))
    }
    return val
  }

  const checkHex = (val: unknown, fallback: string, fieldPath: string): string => {
    if (val === undefined) return fallback
    const res = sanitizeHex(val, fallback)
    if (!res.valid) {
      diagnostics.push({
        id: `hex_${fieldPath}`,
        severity: 'error',
        fieldPath,
        title: `Invalid hex color at ${fieldPath}`,
        detail: `${fieldPath}: "${String(val)}" must be a 6-digit hex color like #C8A96A.`,
      })
    }
    return res.hex
  }

  const rawCase = (d.case && typeof d.case === 'object' ? d.case : {}) as Record<string, unknown>
  const rawBezel = (d.bezel && typeof d.bezel === 'object' ? d.bezel : {}) as Record<string, unknown>
  const rawCrown = (d.crown && typeof d.crown === 'object' ? d.crown : {}) as Record<string, unknown>
  const rawDial = (d.dial && typeof d.dial === 'object' ? d.dial : {}) as Record<string, unknown>
  const rawIndices = (d.indices && typeof d.indices === 'object' ? d.indices : {}) as Record<string, unknown>
  const rawBranding = (d.branding && typeof d.branding === 'object' ? d.branding : {}) as Record<string, unknown>
  const rawHands = (d.hands && typeof d.hands === 'object' ? d.hands : {}) as Record<string, unknown>
  const rawStrap = (d.strap && typeof d.strap === 'object' ? d.strap : {}) as Record<string, unknown>
  const rawCrystal = (d.crystal && typeof d.crystal === 'object' ? d.crystal : {}) as Record<string, unknown>

  const finish = checkEnum(rawCase.finish, VALID_FINISHES, base.case.finish, 'case.finish')
  const defaultPbr = finishToPBR(finish)

  const spec: CustomExteriorSpec = {
    version: 1,
    name: typeof d.name === 'string' && d.name.trim() ? d.name.trim().slice(0, 48) : base.name,
    case: {
      shape: checkEnum(rawCase.shape, VALID_SHAPES, base.case.shape, 'case.shape'),
      widthMm: checkNum(rawCase.widthMm, 24, 47, base.case.widthMm, 'case.widthMm', 'mm'),
      lugToLugMm: checkNum(rawCase.lugToLugMm, 32, 55, base.case.lugToLugMm, 'case.lugToLugMm', 'mm'),
      thicknessMm: checkNum(rawCase.thicknessMm, 6, 18, base.case.thicknessMm, 'case.thicknessMm', 'mm'),
      cornerRadius: checkNum(rawCase.cornerRadius, 0, 1, base.case.cornerRadius, 'case.cornerRadius'),
      lugStyle: checkEnum(rawCase.lugStyle, VALID_LUGS, base.case.lugStyle, 'case.lugStyle'),
      lugWidthMm: checkNum(rawCase.lugWidthMm, 16, 24, base.case.lugWidthMm, 'case.lugWidthMm', 'mm'),
      metalHex: checkHex(rawCase.metalHex, base.case.metalHex, 'case.metalHex'),
      accentMetalHex: checkHex(rawCase.accentMetalHex, base.case.accentMetalHex, 'case.accentMetalHex'),
      finish,
      metalness: checkNum(rawCase.metalness, 0, 1, defaultPbr.metalness, 'case.metalness'),
      roughness: checkNum(rawCase.roughness, 0.08, 0.92, defaultPbr.roughness, 'case.roughness'),
    },
    bezel: {
      style: checkEnum(rawBezel.style, VALID_BEZELS, base.bezel.style, 'bezel.style'),
      fluteCount: Math.round(checkNum(rawBezel.fluteCount, 24, 96, base.bezel.fluteCount, 'bezel.fluteCount')),
      widthScale: checkNum(rawBezel.widthScale, 0.5, 1.6, base.bezel.widthScale, 'bezel.widthScale'),
      colorHex: checkHex(rawBezel.colorHex, base.bezel.colorHex, 'bezel.colorHex'),
      insertColorHex: checkHex(rawBezel.insertColorHex, base.bezel.insertColorHex, 'bezel.insertColorHex'),
      lumePip: typeof rawBezel.lumePip === 'boolean' ? rawBezel.lumePip : base.bezel.lumePip,
      markerHex: checkHex(rawBezel.markerHex, base.bezel.markerHex, 'bezel.markerHex'),
    },
    crown: {
      style: checkEnum(rawCrown.style, VALID_CROWNS, base.crown.style, 'crown.style'),
      diameterScale: checkNum(rawCrown.diameterScale, 0.7, 1.4, base.crown.diameterScale, 'crown.diameterScale'),
      colorHex: checkHex(rawCrown.colorHex, base.crown.colorHex, 'crown.colorHex'),
      cabochonHex:
        rawCrown.cabochonHex !== undefined
          ? checkHex(rawCrown.cabochonHex, base.crown.cabochonHex ?? '#1D4ED8', 'crown.cabochonHex')
          : base.crown.cabochonHex,
    },
    dial: {
      texture: checkEnum(rawDial.texture, VALID_TEXTURES, base.dial.texture, 'dial.texture'),
      primaryHex: checkHex(rawDial.primaryHex, base.dial.primaryHex, 'dial.primaryHex'),
      secondaryHex: checkHex(rawDial.secondaryHex, base.dial.secondaryHex, 'dial.secondaryHex'),
      patternIntensity: checkNum(rawDial.patternIntensity, 0, 1, base.dial.patternIntensity, 'dial.patternIntensity'),
      glossiness: checkNum(rawDial.glossiness, 0, 1, base.dial.glossiness, 'dial.glossiness'),
      sunburstAngleDeg: checkNum(rawDial.sunburstAngleDeg, 0, 360, base.dial.sunburstAngleDeg, 'dial.sunburstAngleDeg', '°'),
      rehautHex: checkHex(rawDial.rehautHex, base.dial.rehautHex, 'dial.rehautHex'),
      showChapterTrack:
        typeof rawDial.showChapterTrack === 'boolean'
          ? rawDial.showChapterTrack
          : base.dial.showChapterTrack,
    },
    indices: {
      style: checkEnum(rawIndices.style, VALID_INDICES, base.indices.style, 'indices.style'),
      colorHex: checkHex(rawIndices.colorHex, base.indices.colorHex, 'indices.colorHex'),
      lumeHex: checkHex(rawIndices.lumeHex, base.indices.lumeHex, 'indices.lumeHex'),
      lumeEnabled:
        typeof rawIndices.lumeEnabled === 'boolean'
          ? rawIndices.lumeEnabled
          : base.indices.lumeEnabled,
      scale: checkNum(rawIndices.scale, 0.7, 1.3, base.indices.scale, 'indices.scale'),
      dateWindow: checkEnum(rawIndices.dateWindow, VALID_DATES, base.indices.dateWindow, 'indices.dateWindow'),
      dateMagnifier:
        typeof rawIndices.dateMagnifier === 'boolean'
          ? rawIndices.dateMagnifier
          : base.indices.dateMagnifier,
    },
    branding: {
      line1: typeof rawBranding.line1 === 'string' ? rawBranding.line1.slice(0, 28) : base.branding.line1,
      line2: typeof rawBranding.line2 === 'string' ? rawBranding.line2.slice(0, 32) : base.branding.line2,
      font: checkEnum(rawBranding.font, VALID_FONTS, base.branding.font, 'branding.font'),
      colorHex: checkHex(rawBranding.colorHex, base.branding.colorHex, 'branding.colorHex'),
      size: checkNum(rawBranding.size, 0.6, 1.6, base.branding.size, 'branding.size'),
      yOffset: checkNum(rawBranding.yOffset, -100, 100, base.branding.yOffset, 'branding.yOffset'),
      arc: checkNum(rawBranding.arc, -100, 100, base.branding.arc, 'branding.arc'),
      logoDataUrl:
        typeof rawBranding.logoDataUrl === 'string' && rawBranding.logoDataUrl.startsWith('data:image/')
          ? rawBranding.logoDataUrl
          : undefined,
    },
    hands: {
      style: checkEnum(rawHands.style, VALID_HANDS, base.hands.style, 'hands.style'),
      hourMinHex: checkHex(rawHands.hourMinHex, base.hands.hourMinHex, 'hands.hourMinHex'),
      secondsHex: checkHex(rawHands.secondsHex, base.hands.secondsHex, 'hands.secondsHex'),
      lumeHex: checkHex(rawHands.lumeHex, base.hands.lumeHex, 'hands.lumeHex'),
      showLume: typeof rawHands.showLume === 'boolean' ? rawHands.showLume : base.hands.showLume,
      showSeconds: typeof rawHands.showSeconds === 'boolean' ? rawHands.showSeconds : base.hands.showSeconds,
      widthScale: checkNum(rawHands.widthScale, 0.7, 1.4, base.hands.widthScale, 'hands.widthScale'),
      counterpoise: checkEnum(rawHands.counterpoise, VALID_COUNTERPOISE, base.hands.counterpoise, 'hands.counterpoise'),
    },
    strap: {
      type: checkEnum(rawStrap.type, VALID_STRAPS, base.strap.type, 'strap.type'),
      widthMm: checkNum(rawStrap.widthMm, 16, 24, base.strap.widthMm, 'strap.widthMm', 'mm'),
      taperMm: checkNum(rawStrap.taperMm, 0, 4, base.strap.taperMm, 'strap.taperMm', 'mm'),
      colorHex: checkHex(rawStrap.colorHex, base.strap.colorHex, 'strap.colorHex'),
      secondaryHex: checkHex(rawStrap.secondaryHex, base.strap.secondaryHex, 'strap.secondaryHex'),
      stitchHex: checkHex(rawStrap.stitchHex, base.strap.stitchHex, 'strap.stitchHex'),
      showStitching:
        typeof rawStrap.showStitching === 'boolean'
          ? rawStrap.showStitching
          : base.strap.showStitching,
      claspFinishHex: checkHex(rawStrap.claspFinishHex, base.strap.claspFinishHex, 'strap.claspFinishHex'),
      claspStyle: checkEnum(rawStrap.claspStyle, VALID_CLASPS, base.strap.claspStyle, 'strap.claspStyle'),
    },
    crystal: {
      style: checkEnum(rawCrystal.style, VALID_CRYSTALS, base.crystal.style, 'crystal.style'),
      domeHeightMm: checkNum(rawCrystal.domeHeightMm, 0, 4, base.crystal.domeHeightMm, 'crystal.domeHeightMm', 'mm'),
      arTintHex: checkHex(rawCrystal.arTintHex, base.crystal.arTintHex, 'crystal.arTintHex'),
      opacity: checkNum(rawCrystal.opacity, 0.06, 0.22, base.crystal.opacity, 'crystal.opacity'),
    },
  }

  return {
    spec: diagnostics.some((x) => x.severity === 'error') ? null : spec,
    diagnostics,
  }
}

export function serializeExteriorSpecCode(spec: CustomExteriorSpec): string {
  const clean: Record<string, unknown> = {
    version: 1,
    name: spec.name,
    case: spec.case,
    bezel: spec.bezel,
    crown: spec.crown,
    dial: spec.dial,
    indices: spec.indices,
    branding: {
      ...spec.branding,
      ...(spec.branding.logoDataUrl ? { logoDataUrl: spec.branding.logoDataUrl } : {}),
    },
    hands: spec.hands,
    strap: spec.strap,
    crystal: spec.crystal,
  }
  return JSON.stringify(clean, null, 2)
}

function elevateSeverity(
  map: Record<string, CompatibilitySeverity>,
  id: string | undefined,
  sev: CompatibilitySeverity,
): void {
  if (!id) return
  const cur = map[id] ?? 'ok'
  if (cur === 'error' || sev === 'error') map[id] = 'error'
  else if (cur === 'warning' || sev === 'warning') map[id] = 'warning'
  else map[id] = 'ok'
}

export function evaluateExteriorGraph(
  doc: ExteriorGraphDocument,
  activeCaliberId: string,
  customBlueprint?: CustomWatchBlueprint | null,
): ExteriorEvaluationResult {
  const byId = new Map<string, ExteriorNode>(doc.nodes.map((n) => [n.id, n]))
  const diagnostics: ExteriorDiagnostic[] = []
  const brokenEdgeIds = new Set<string>()
  const nodeStatus: Record<string, CompatibilitySeverity> = {}
  for (const n of doc.nodes) nodeStatus[n.id] = 'ok'

  const pushDiag = (d: ExteriorDiagnostic) => {
    diagnostics.push(d)
    if (d.edgeId) brokenEdgeIds.add(d.edgeId)
    elevateSeverity(nodeStatus, d.nodeId, d.severity)
  }

  // 1. Validate edges & collect clean connections
  const adj = new Map<string, ExteriorEdge[]>()
  const inEdgesByNode = new Map<string, ExteriorEdge[]>()

  for (const edge of doc.edges) {
    const src = byId.get(edge.sourceNodeId)
    const dst = byId.get(edge.targetNodeId)
    if (!src || !dst) {
      brokenEdgeIds.add(edge.id)
      continue
    }
    const srcDef = EXTERIOR_NODE_CATALOG[src.kind]
    const dstDef = EXTERIOR_NODE_CATALOG[dst.kind]
    const srcPort = srcDef.outputs.find((p) => p.id === edge.sourcePortId)
    const dstPort = dstDef.inputs.find((p) => p.id === edge.targetPortId)
    if (!srcPort || !dstPort) {
      pushDiag({
        id: `invalid_port_${edge.id}`,
        severity: 'error',
        nodeId: dst.id,
        edgeId: edge.id,
        title: 'Invalid Exterior Port',
        detail: `${srcDef.title} port mismatches ${dstDef.title}.`,
      })
      continue
    }
    if (!isExteriorPortCompatible(srcPort.socketType, dstPort)) {
      pushDiag({
        id: `socket_mismatch_${edge.id}`,
        severity: 'error',
        nodeId: dst.id,
        edgeId: edge.id,
        title: `Incompatible Wire (${srcDef.title} → ${dstDef.title})`,
        detail: `${srcPort.label} (${srcPort.socketType}) cannot drive ${dstPort.label} (${dstPort.socketType}).`,
        fixHint: `Reconnect ${dstDef.title} → ${dstPort.label} to a matching ${dstPort.socketType} node.`,
      })
      elevateSeverity(nodeStatus, src.id, 'error')
      continue
    }

    const outList = adj.get(src.id) ?? []
    outList.push(edge)
    adj.set(src.id, outList)

    const inList = inEdgesByNode.get(dst.id) ?? []
    inList.push(edge)
    inEdgesByNode.set(dst.id, inList)
  }

  // 2. DFS Cycle Check
  const state = new Map<string, 0 | 1 | 2>()
  const visitCycle = (nid: string) => {
    state.set(nid, 1)
    for (const e of adj.get(nid) ?? []) {
      const st = state.get(e.targetNodeId) ?? 0
      if (st === 1) {
        pushDiag({
          id: `cycle_${e.id}`,
          severity: 'error',
          nodeId: e.targetNodeId,
          edgeId: e.id,
          title: 'Circular Exterior Link',
          detail: 'Exterior graph loops back onto itself cleanly remove the cyclic edge.',
        })
      } else if (st === 0) {
        visitCycle(e.targetNodeId)
      }
    }
    state.set(nid, 2)
  }
  for (const n of doc.nodes) {
    if ((state.get(n.id) ?? 0) === 0) visitCycle(n.id)
  }

  // 3. Resolve terminal Exterior Output
  const outNode = doc.nodes.find((n) => n.kind === 'exterior_output')
  const activeEdgeIds: string[] = []
  const spec = createDefaultExteriorSpec()

  if (!outNode) {
    pushDiag({
      id: 'missing_output',
      severity: 'error',
      title: 'Missing Exterior Output Node',
      detail: 'Add an Exterior Output node to compile the watch exterior.',
    })
  } else {
    spec.name = (outNode.config as ExteriorNodeConfigMap['exterior_output']).name || 'Custom Exterior'
    const outInEdges = inEdgesByNode.get(outNode.id) ?? []
    const getInputSource = (portId: string): ExteriorNode | null => {
      const e = outInEdges.find((x) => x.targetPortId === portId && !brokenEdgeIds.has(x.id))
      if (!e) return null
      activeEdgeIds.push(e.id)
      return byId.get(e.sourceNodeId) ?? null
    }

    const resolveUpstreamPalette = (
      nodeId: string,
      inputPortId: string,
    ): ExteriorNodeConfigMap['color_swatch'] | null => {
      const e = (inEdgesByNode.get(nodeId) ?? []).find(
        (x) => x.targetPortId === inputPortId && !brokenEdgeIds.has(x.id),
      )
      if (!e) return null
      const src = byId.get(e.sourceNodeId)
      if (!src || src.kind !== 'color_swatch') return null
      activeEdgeIds.push(e.id)
      return src.config as ExteriorNodeConfigMap['color_swatch']
    }

    // Case
    const caseNode = getInputSource('caseIn')
    if (caseNode && caseNode.kind === 'case_builder') {
      const cfg = caseNode.config as ExteriorNodeConfigMap['case_builder']
      const upPal = resolveUpstreamPalette(caseNode.id, 'paletteIn')
      const finish = upPal?.finish ?? cfg.finish
      const pbr = finishToPBR(finish)
      spec.case = {
        shape: cfg.shape,
        widthMm: cfg.widthMm,
        lugToLugMm: cfg.lugToLugMm,
        thicknessMm: cfg.thicknessMm,
        cornerRadius: cfg.cornerRadius,
        lugStyle: cfg.lugStyle,
        lugWidthMm: cfg.lugWidthMm,
        metalHex: upPal?.hex ?? cfg.metalHex,
        accentMetalHex: upPal?.accentHex ?? cfg.accentMetalHex,
        finish,
        metalness: pbr.metalness,
        roughness: pbr.roughness,
      }
    } else {
      pushDiag({
        id: 'missing_case_wire',
        severity: 'warning',
        nodeId: outNode.id,
        title: 'Case Input Unwired (Using Default 40 mm)',
        detail: 'Connect a Case Builder node into Exterior Output → Case to customise silhouette.',
      })
    }

    // Bezel & Crown
    const bezNode = getInputSource('bezelCrownIn')
    if (bezNode && bezNode.kind === 'bezel_crown') {
      const cfg = bezNode.config as ExteriorNodeConfigMap['bezel_crown']
      const upPal = resolveUpstreamPalette(bezNode.id, 'paletteIn')
      spec.bezel = {
        style: cfg.bezelStyle,
        fluteCount: cfg.fluteCount,
        widthScale: cfg.widthScale,
        colorHex: upPal?.hex ?? cfg.bezelHex,
        insertColorHex: upPal?.accentHex ?? cfg.insertHex,
        lumePip: cfg.lumePip,
        markerHex: cfg.markerHex,
      }
      spec.crown = {
        style: cfg.crownStyle,
        diameterScale: cfg.crownScale,
        colorHex: upPal?.hex ?? cfg.crownHex,
        cabochonHex: cfg.cabochonHex,
      }
    }

    // Dial Surface (accepts color_swatch OR two_tone_gradient -> toneIn)
    const dialNode = getInputSource('dialIn')
    if (dialNode && dialNode.kind === 'dial_surface') {
      const cfg = dialNode.config as ExteriorNodeConfigMap['dial_surface']
      let pHex = cfg.primaryHex
      let sHex = cfg.secondaryHex
      const toneEdge = (inEdgesByNode.get(dialNode.id) ?? []).find(
        (x) => x.targetPortId === 'toneIn' && !brokenEdgeIds.has(x.id),
      )
      if (toneEdge) {
        const toneSrc = byId.get(toneEdge.sourceNodeId)
        if (toneSrc?.kind === 'color_swatch') {
          activeEdgeIds.push(toneEdge.id)
          const pal = toneSrc.config as ExteriorNodeConfigMap['color_swatch']
          pHex = pal.hex
          sHex = pal.accentHex
        } else if (toneSrc?.kind === 'two_tone_gradient') {
          activeEdgeIds.push(toneEdge.id)
          const grad = toneSrc.config as ExteriorNodeConfigMap['two_tone_gradient']
          const c1 = resolveUpstreamPalette(toneSrc.id, 'primaryIn')
          const c2 = resolveUpstreamPalette(toneSrc.id, 'secondaryIn')
          pHex = c1?.hex ?? grad.primaryHex
          sHex = c2?.hex ?? grad.secondaryHex
        }
      }
      spec.dial = {
        texture: cfg.texture,
        primaryHex: pHex,
        secondaryHex: sHex,
        patternIntensity: cfg.patternIntensity,
        glossiness: cfg.glossiness,
        sunburstAngleDeg: cfg.sunburstAngleDeg,
        rehautHex: cfg.rehautHex,
        showChapterTrack: cfg.showChapterTrack,
      }
    } else {
      pushDiag({
        id: 'missing_dial_wire',
        severity: 'warning',
        nodeId: outNode.id,
        title: 'Dial Surface Unwired (Using Default Cobalt)',
        detail: 'Connect a Dial Surface node into Exterior Output → Dial Surface.',
      })
    }

    // Indices & Date
    const idxNode = getInputSource('indicesIn')
    if (idxNode && idxNode.kind === 'indices_date') {
      const cfg = idxNode.config as ExteriorNodeConfigMap['indices_date']
      const upPal = resolveUpstreamPalette(idxNode.id, 'paletteIn')
      spec.indices = {
        style: cfg.style,
        colorHex: upPal?.hex ?? cfg.colorHex,
        lumeHex: upPal?.accentHex ?? cfg.lumeHex,
        lumeEnabled: cfg.lumeEnabled,
        scale: cfg.scale,
        dateWindow: cfg.dateWindow,
        dateMagnifier: cfg.dateMagnifier,
      }
    }

    // Dial Branding & Logo
    const brNode = getInputSource('brandingIn')
    if (brNode && brNode.kind === 'dial_branding') {
      const cfg = brNode.config as ExteriorNodeConfigMap['dial_branding']
      spec.branding = {
        line1: cfg.line1,
        line2: cfg.line2,
        font: cfg.font,
        colorHex: cfg.colorHex,
        size: cfg.size,
        yOffset: cfg.yOffset,
        arc: cfg.arc,
        logoDataUrl: cfg.logoDataUrl || undefined,
      }
    }

    // Hands Designer
    const hndNode = getInputSource('handsIn')
    if (hndNode && hndNode.kind === 'hands_designer') {
      const cfg = hndNode.config as ExteriorNodeConfigMap['hands_designer']
      const upPal = resolveUpstreamPalette(hndNode.id, 'paletteIn')
      spec.hands = {
        style: cfg.style,
        hourMinHex: upPal?.hex ?? cfg.hourMinHex,
        secondsHex: upPal?.accentHex ?? cfg.secondsHex,
        lumeHex: cfg.lumeHex,
        showLume: cfg.showLume,
        showSeconds: cfg.showSeconds,
        widthScale: cfg.widthScale,
        counterpoise: cfg.counterpoise,
      }
    }

    // Strap & Clasp
    const strNode = getInputSource('strapIn')
    if (strNode && strNode.kind === 'strap_clasp') {
      const cfg = strNode.config as ExteriorNodeConfigMap['strap_clasp']
      const upPal = resolveUpstreamPalette(strNode.id, 'paletteIn')
      spec.strap = {
        type: cfg.type,
        widthMm: cfg.widthMm,
        taperMm: cfg.taperMm,
        colorHex: upPal?.hex ?? cfg.colorHex,
        secondaryHex: upPal?.accentHex ?? cfg.secondaryHex,
        stitchHex: cfg.stitchHex,
        showStitching: cfg.showStitching,
        claspFinishHex: cfg.claspFinishHex,
        claspStyle: cfg.claspStyle,
      }
    }

    // Sapphire Crystal
    const cryNode = getInputSource('crystalIn')
    if (cryNode && cryNode.kind === 'sapphire_crystal') {
      const cfg = cryNode.config as ExteriorNodeConfigMap['sapphire_crystal']
      spec.crystal = {
        style: cfg.style,
        domeHeightMm: cfg.domeHeightMm,
        arTintHex: cfg.arTintHex,
        opacity: cfg.opacity,
      }
    }
  }

  // 4. Re-validate compiled spec ranges cleanly
  const { diagnostics: schemaDiags } = validateExteriorSpec(spec)
  for (const d of schemaDiags) pushDiag(d)

  // 5. Calibre compatibility checks (cavity bore, inner ceiling vs calibre height, lug vs strap)
  const cal = findCaliber(activeCaliberId)
  const movDiaMm = customBlueprint ? customBlueprint.estimatedDiameterMm : cal.diameterMm ?? 21.0
  const movHeightMm = customBlueprint ? customBlueprint.estimatedHeightMm : cal.heightMm
  const innerWidthMm = Number((spec.case.widthMm - (spec.case.shape === 'brancard' ? 4.4 : 8.2)).toFixed(1))
  const innerHeightMm = Number((spec.case.thicknessMm - (spec.case.thicknessMm < 8.0 ? 2.4 : 4.0) + spec.crystal.domeHeightMm * 0.4).toFixed(1))
  const neededStackMm = Number((movHeightMm + 0.4 + (spec.hands.showSeconds ? 1.45 : 0.9)).toFixed(2))
  const fitsSlimRectProfile =
    spec.case.shape === 'brancard' &&
    spec.case.widthMm >= 25.0 &&
    spec.case.thicknessMm >= 6.4

  const cavityOk = innerWidthMm >= movDiaMm + 0.4
  if (!cavityOk) {
    pushDiag({
      id: 'ext_cavity_fit',
      severity: fitsSlimRectProfile ? 'warning' : 'error',
      nodeId: byId.get(doc.nodes.find((n) => n.kind === 'case_builder')?.id ?? '')?.id,
      fieldPath: 'case.widthMm',
      title: fitsSlimRectProfile
        ? 'Slim Rectangular Case (Requires CB-Q02 Quartz)'
        : 'Case Inner Cavity Too Narrow for Active Calibre',
      detail: fitsSlimRectProfile
        ? `Cavity (${innerWidthMm} mm) validly houses Slim Rectangular Quartz (CB-Q02); active calibre ${customBlueprint?.name ?? cal.shortName} is Ø ${movDiaMm.toFixed(1)} mm.`
        : `Estimated cavity width (${innerWidthMm} mm) is narrower than ${customBlueprint?.name ?? cal.shortName} (${movDiaMm.toFixed(1)} mm).`,
      fixHint: fitsSlimRectProfile
        ? 'Valid with Slim Rectangular Quartz, or widen Brancard case above 32 mm.'
        : 'Increase case widthMm or switch Learn/Design calibre to Slim Quartz.',
    })
  }

  const heightOk = innerHeightMm >= neededStackMm
  if (!heightOk) {
    pushDiag({
      id: 'ext_stack_height',
      severity: fitsSlimRectProfile ? 'warning' : 'error',
      nodeId: byId.get(doc.nodes.find((n) => n.kind === 'case_builder')?.id ?? '')?.id,
      fieldPath: 'case.thicknessMm',
      title: fitsSlimRectProfile
        ? 'Ultra-Slim Stack (Pairs With 2.6 mm Quartz Core)'
        : 'Vertical Stack Overflow (Hands Touch Crystal)',
      detail: fitsSlimRectProfile
        ? `Inner ceiling (${innerHeightMm} mm) matches slim 2-hand quartz (~3.9 mm stack) rather than taller ${customBlueprint?.name ?? cal.shortName} (~${neededStackMm} mm).`
        : `Calibre + dial + hands (~${neededStackMm} mm) exceeds inner ceiling (${innerHeightMm} mm).`,
      fixHint: 'Increase case thicknessMm or raise Crystal domeHeightMm.',
    })
  }

  const lugDelta = Math.abs(spec.strap.widthMm - spec.case.lugWidthMm)
  const lugStrapOk = lugDelta === 0
  if (lugDelta >= 2) {
    pushDiag({
      id: 'ext_lug_strap_err',
      severity: 'error',
      nodeId: doc.nodes.find((n) => n.kind === 'strap_clasp')?.id,
      fieldPath: 'strap.widthMm',
      title: 'Strap Width Mismatches Case Lugs',
      detail: `Strap (${spec.strap.widthMm} mm) differs from Case Lug Width (${spec.case.lugWidthMm} mm) by ${lugDelta} mm.`,
      fixHint: `Match strap.widthMm to ${spec.case.lugWidthMm} mm.`,
    })
  } else if (lugDelta > 0) {
    pushDiag({
      id: 'ext_lug_strap_warn',
      severity: 'warning',
      nodeId: doc.nodes.find((n) => n.kind === 'strap_clasp')?.id,
      fieldPath: 'strap.widthMm',
      title: 'Minor 1 mm Strap Gap',
      detail: `Strap (${spec.strap.widthMm} mm) has ${lugDelta} mm tolerance delta vs lugs (${spec.case.lugWidthMm} mm).`,
      fixHint: `Match strap.widthMm to ${spec.case.lugWidthMm} mm.`,
    })
  }

  const hasErr = diagnostics.some((d) => d.severity === 'error')
  const hasWarn = diagnostics.some((d) => d.severity === 'warning')
  const estimatedUsd =
    (spec.case.shape === 'brancard' ? 145 : spec.case.shape === 'octagonal' ? 210 : 165) +
    (spec.bezel.style === 'fluted' ? 65 : spec.bezel.style === 'dive_60' ? 45 : 20) +
    (spec.strap.type.startsWith('bracelet') ? 95 : 42) +
    cal.priceUsd

  return {
    status: hasErr ? 'error' : hasWarn ? 'warning' : 'valid',
    spec,
    codeJson: serializeExteriorSpecCode(spec),
    diagnostics,
    activeEdgeIds,
    brokenEdgeIds: Array.from(brokenEdgeIds),
    nodeStatus,
    fitSummary: {
      cavityOk,
      heightOk,
      lugStrapOk,
      estimatedInnerWidthMm: innerWidthMm,
      estimatedInnerHeightMm: innerHeightMm,
      estimatedUsd,
      estimatedInr: Math.round(estimatedUsd * 83.5),
    },
  }
}

/**
 * Two-way sync helper: applies a validated `CustomExteriorSpec` from the JSON Code Editor
 * cleanly back onto existing node configs without dropping user node layouts or wires.
 */
export function applyExteriorSpecToGraph(
  doc: ExteriorGraphDocument,
  spec: CustomExteriorSpec,
): ExteriorGraphDocument {
  const nextNodes = doc.nodes.map((node): ExteriorNode => {
    switch (node.kind) {
      case 'exterior_output':
        return {
          ...node,
          config: { name: spec.name },
        }
      case 'case_builder':
        return {
          ...node,
          config: {
            shape: spec.case.shape,
            widthMm: spec.case.widthMm,
            lugToLugMm: spec.case.lugToLugMm,
            thicknessMm: spec.case.thicknessMm,
            cornerRadius: spec.case.cornerRadius,
            lugStyle: spec.case.lugStyle,
            lugWidthMm: spec.case.lugWidthMm,
            metalHex: spec.case.metalHex,
            accentMetalHex: spec.case.accentMetalHex,
            finish: spec.case.finish,
          },
        }
      case 'bezel_crown':
        return {
          ...node,
          config: {
            bezelStyle: spec.bezel.style,
            fluteCount: spec.bezel.fluteCount,
            widthScale: spec.bezel.widthScale,
            bezelHex: spec.bezel.colorHex,
            insertHex: spec.bezel.insertColorHex,
            lumePip: spec.bezel.lumePip,
            markerHex: spec.bezel.markerHex,
            crownStyle: spec.crown.style,
            crownScale: spec.crown.diameterScale,
            crownHex: spec.crown.colorHex,
            cabochonHex: spec.crown.cabochonHex ?? '#1D4ED8',
          },
        }
      case 'dial_surface':
        return {
          ...node,
          config: {
            texture: spec.dial.texture,
            primaryHex: spec.dial.primaryHex,
            secondaryHex: spec.dial.secondaryHex,
            patternIntensity: spec.dial.patternIntensity,
            glossiness: spec.dial.glossiness,
            sunburstAngleDeg: spec.dial.sunburstAngleDeg,
            rehautHex: spec.dial.rehautHex,
            showChapterTrack: spec.dial.showChapterTrack,
          },
        }
      case 'indices_date':
        return {
          ...node,
          config: {
            style: spec.indices.style,
            colorHex: spec.indices.colorHex,
            lumeHex: spec.indices.lumeHex,
            lumeEnabled: spec.indices.lumeEnabled,
            scale: spec.indices.scale,
            dateWindow: spec.indices.dateWindow,
            dateMagnifier: spec.indices.dateMagnifier,
          },
        }
      case 'dial_branding':
        return {
          ...node,
          config: {
            line1: spec.branding.line1,
            line2: spec.branding.line2,
            font: spec.branding.font,
            colorHex: spec.branding.colorHex,
            size: spec.branding.size,
            yOffset: spec.branding.yOffset,
            arc: spec.branding.arc,
            logoDataUrl: spec.branding.logoDataUrl ?? '',
          },
        }
      case 'hands_designer':
        return {
          ...node,
          config: {
            style: spec.hands.style,
            hourMinHex: spec.hands.hourMinHex,
            secondsHex: spec.hands.secondsHex,
            lumeHex: spec.hands.lumeHex,
            showLume: spec.hands.showLume,
            showSeconds: spec.hands.showSeconds,
            widthScale: spec.hands.widthScale,
            counterpoise: spec.hands.counterpoise,
          },
        }
      case 'strap_clasp':
        return {
          ...node,
          config: {
            type: spec.strap.type,
            widthMm: spec.strap.widthMm,
            taperMm: spec.strap.taperMm,
            colorHex: spec.strap.colorHex,
            secondaryHex: spec.strap.secondaryHex,
            stitchHex: spec.strap.stitchHex,
            showStitching: spec.strap.showStitching,
            claspFinishHex: spec.strap.claspFinishHex,
            claspStyle: spec.strap.claspStyle,
          },
        }
      case 'sapphire_crystal':
        return {
          ...node,
          config: {
            style: spec.crystal.style,
            domeHeightMm: spec.crystal.domeHeightMm,
            arTintHex: spec.crystal.arTintHex,
            opacity: spec.crystal.opacity,
          },
        }
      default:
        return node
    }
  })

  const outNode = doc.nodes.find((n) => n.kind === 'exterior_output')
  const incomingByTarget = new Map<string, ExteriorEdge[]>()
  for (const e of doc.edges) {
    const arr = incomingByTarget.get(e.targetNodeId) ?? []
    arr.push(e)
    incomingByTarget.set(e.targetNodeId, arr)
  }

  // Track palette / gradient updates derived from wired target nodes so upstream swatches also sync
  const swatchOverrides = new Map<string, Partial<ExteriorNodeConfigMap['color_swatch']>>()
  const gradOverrides = new Map<string, Partial<ExteriorNodeConfigMap['two_tone_gradient']>>()

  if (outNode) {
    for (const e of incomingByTarget.get(outNode.id) ?? []) {
      const targetNode = nextNodes.find((n) => n.id === e.sourceNodeId)
      if (!targetNode) continue
      const upstream = incomingByTarget.get(targetNode.id) ?? []
      for (const ue of upstream) {
        if (targetNode.kind === 'case_builder' && ue.targetPortId === 'paletteIn') {
          swatchOverrides.set(ue.sourceNodeId, {
            hex: spec.case.metalHex,
            accentHex: spec.case.accentMetalHex,
            finish: spec.case.finish,
          })
        } else if (targetNode.kind === 'bezel_crown' && ue.targetPortId === 'paletteIn') {
          swatchOverrides.set(ue.sourceNodeId, {
            hex: spec.bezel.colorHex,
            accentHex: spec.bezel.insertColorHex,
          })
        } else if (targetNode.kind === 'dial_surface' && ue.targetPortId === 'toneIn') {
          swatchOverrides.set(ue.sourceNodeId, {
            hex: spec.dial.primaryHex,
            accentHex: spec.dial.secondaryHex,
          })
          gradOverrides.set(ue.sourceNodeId, {
            primaryHex: spec.dial.primaryHex,
            secondaryHex: spec.dial.secondaryHex,
          })
        } else if (targetNode.kind === 'indices_date' && ue.targetPortId === 'paletteIn') {
          swatchOverrides.set(ue.sourceNodeId, {
            hex: spec.indices.colorHex,
            accentHex: spec.indices.lumeHex,
          })
        } else if (targetNode.kind === 'hands_designer' && ue.targetPortId === 'paletteIn') {
          swatchOverrides.set(ue.sourceNodeId, {
            hex: spec.hands.hourMinHex,
            accentHex: spec.hands.secondsHex,
          })
        } else if (targetNode.kind === 'strap_clasp' && ue.targetPortId === 'paletteIn') {
          swatchOverrides.set(ue.sourceNodeId, {
            hex: spec.strap.colorHex,
            accentHex: spec.strap.secondaryHex,
          })
        }
      }
    }
  }

  return {
    ...doc,
    nodes: nextNodes.map((n) => {
      if (n.kind === 'color_swatch' && swatchOverrides.has(n.id)) {
        return { ...n, config: { ...n.config, ...swatchOverrides.get(n.id) } }
      }
      if (n.kind === 'two_tone_gradient' && gradOverrides.has(n.id)) {
        return { ...n, config: { ...n.config, ...gradOverrides.get(n.id) } }
      }
      return n
    }),
  }
}
