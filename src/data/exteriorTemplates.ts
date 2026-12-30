/**
 * CalibreBench Exterior Node Library Catalog (11 nodes), Layout Engine,
 * and 4 White-Label Starter Watch Exterior Templates.
 */

import type {
  ExteriorEdge,
  ExteriorGraphDocument,
  ExteriorNode,
  ExteriorNodeCategory,
  ExteriorNodeConfigMap,
  ExteriorNodeKind,
  ExteriorPortDef,
} from '../types/exteriorGraph'

export const EXTERIOR_CATEGORY_LABELS: Record<ExteriorNodeCategory, string> = {
  color: 'Colors & Palettes',
  casework: 'Casework & Crystal',
  dial: 'Dial & Typography',
  hands_strap: 'Hands & Straps',
  output: 'Compiler Sink',
}

export interface ExteriorNodeCatalogMeta<K extends ExteriorNodeKind = ExteriorNodeKind> {
  kind: K
  title: string
  subtitle: string
  category: ExteriorNodeCategory
  headerHex: string
  nonDeletable?: boolean
  inputs: ExteriorPortDef[]
  outputs: ExteriorPortDef[]
  defaultConfig: ExteriorNodeConfigMap[K]
}

export const EXTERIOR_NODE_CATALOG: {
  [K in ExteriorNodeKind]: ExteriorNodeCatalogMeta<K>
} = {
  color_swatch: {
    kind: 'color_swatch',
    title: 'Color Swatch',
    subtitle: 'Metal / pigment hex + surface finish',
    category: 'color',
    headerHex: '#B68938',
    inputs: [],
    outputs: [{ id: 'paletteOut', label: 'Palette', socketType: 'palette' }],
    defaultConfig: {
      label: 'Brushed Steel',
      hex: '#D4DAE2',
      accentHex: '#E2BE72',
      finish: 'brushed',
    },
  },
  two_tone_gradient: {
    kind: 'two_tone_gradient',
    title: 'Two-Tone Gradient',
    subtitle: 'Blend two palette colors cleanly',
    category: 'color',
    headerHex: '#7B4FA3',
    inputs: [
      { id: 'primaryIn', label: 'Primary Color', socketType: 'palette', optional: true } as ExteriorPortDef & { optional?: boolean },
      { id: 'secondaryIn', label: 'Secondary Color', socketType: 'palette', optional: true } as ExteriorPortDef & { optional?: boolean },
    ],
    outputs: [{ id: 'textureOut', label: 'Texture Colors', socketType: 'texture' }],
    defaultConfig: {
      primaryHex: '#183A6B',
      secondaryHex: '#2F65B2',
      angleDeg: 0,
      radialMode: 'radial',
    },
  },
  case_builder: {
    kind: 'case_builder',
    title: 'Case Builder',
    subtitle: 'Silhouette, lugs, metal & cavity geometry',
    category: 'casework',
    headerHex: '#2A72A6',
    inputs: [
      { id: 'paletteIn', label: 'Metal Palette', socketType: 'palette' },
    ],
    outputs: [{ id: 'caseOut', label: 'Case Geometry', socketType: 'geometry' }],
    defaultConfig: {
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
    },
  },
  bezel_crown: {
    kind: 'bezel_crown',
    title: 'Bezel & Crown',
    subtitle: 'Flutes, insert colors, pip & crown style',
    category: 'casework',
    headerHex: '#276A96',
    inputs: [
      { id: 'paletteIn', label: 'Trim Palette', socketType: 'palette' },
    ],
    outputs: [{ id: 'bezelCrownOut', label: 'Bezel & Crown', socketType: 'geometry' }],
    defaultConfig: {
      bezelStyle: 'smooth',
      fluteCount: 72,
      widthScale: 1.0,
      bezelHex: '#D4DAE2',
      insertHex: '#14171D',
      lumePip: false,
      markerHex: '#F8FAFC',
      crownStyle: 'fluted',
      crownScale: 1.0,
      crownHex: '#D4DAE2',
      cabochonHex: '#1D4ED8',
    },
  },
  dial_surface: {
    kind: 'dial_surface',
    title: 'Dial Surface',
    subtitle: 'Procedural lacquer, sunburst, waffle & more',
    category: 'dial',
    headerHex: '#73449C',
    inputs: [
      {
        id: 'toneIn',
        label: 'Palette / Grad',
        socketType: 'texture',
        accepts: ['palette', 'texture'],
      },
    ],
    outputs: [{ id: 'dialOut', label: 'Dial Surface', socketType: 'texture' }],
    defaultConfig: {
      texture: 'sunburst',
      primaryHex: '#183A6B',
      secondaryHex: '#2E62AD',
      patternIntensity: 0.65,
      glossiness: 0.68,
      sunburstAngleDeg: 0,
      rehautHex: '#D4DAE2',
      showChapterTrack: true,
    },
  },
  indices_date: {
    kind: 'indices_date',
    title: 'Indices & Date',
    subtitle: 'Hour markers, lume, 3h/6h date & magnifier',
    category: 'dial',
    headerHex: '#1F7A5D',
    inputs: [
      { id: 'paletteIn', label: 'Marker Palette', socketType: 'palette' },
    ],
    outputs: [{ id: 'markersOut', label: 'Indices', socketType: 'markers' }],
    defaultConfig: {
      style: 'baton',
      colorHex: '#E8EEF5',
      lumeHex: '#A7F3D0',
      lumeEnabled: true,
      scale: 1.0,
      dateWindow: '3h',
      dateMagnifier: false,
    },
  },
  dial_branding: {
    kind: 'dial_branding',
    title: 'Dial Typography & Logo',
    subtitle: 'Dial lines, font, arc curve & local PNG crest',
    category: 'dial',
    headerHex: '#206C54',
    inputs: [],
    outputs: [{ id: 'brandingOut', label: 'Branding', socketType: 'markers' }],
    defaultConfig: {
      line1: 'CALIBREBENCH',
      line2: 'ATELIER SERIES',
      font: 'serif',
      colorHex: '#E6E8EC',
      size: 1.0,
      yOffset: -36,
      arc: 0,
      logoDataUrl: '',
    },
  },
  hands_designer: {
    kind: 'hands_designer',
    title: 'Hands Designer',
    subtitle: 'Hand shapes, tail counterpoise & colors',
    category: 'hands_strap',
    headerHex: '#B64C35',
    inputs: [
      { id: 'paletteIn', label: 'Hands Palette', socketType: 'palette' },
    ],
    outputs: [{ id: 'handsOut', label: 'Hand Stack', socketType: 'hands' }],
    defaultConfig: {
      style: 'sword',
      hourMinHex: '#E8EEF5',
      secondsHex: '#F06449',
      lumeHex: '#BEE3F8',
      showLume: true,
      showSeconds: true,
      widthScale: 1.0,
      counterpoise: 'circle',
    },
  },
  strap_clasp: {
    kind: 'strap_clasp',
    title: 'Strap & Clasp',
    subtitle: 'Leather, suede, canvas, 3/5-link & rubber',
    category: 'hands_strap',
    headerHex: '#9C5A2C',
    inputs: [
      { id: 'paletteIn', label: 'Strap Palette', socketType: 'palette' },
    ],
    outputs: [{ id: 'strapOut', label: 'Strap & Clasp', socketType: 'geometry' }],
    defaultConfig: {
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
  },
  sapphire_crystal: {
    kind: 'sapphire_crystal',
    title: 'Sapphire Crystal',
    subtitle: 'Flat, domed, or box-dome lens & AR tint',
    category: 'casework',
    headerHex: '#356C91',
    inputs: [],
    outputs: [{ id: 'crystalOut', label: 'Crystal Lens', socketType: 'geometry' }],
    defaultConfig: {
      style: 'domed',
      domeHeightMm: 1.1,
      arTintHex: '#93c5fd',
      opacity: 0.14,
    },
  },
  exterior_output: {
    kind: 'exterior_output',
    title: 'Exterior Output',
    subtitle: 'Compiles exterior nodes, code & 3D fit check',
    category: 'output',
    headerHex: '#9A7B3E',
    nonDeletable: true,
    inputs: [
      { id: 'caseIn', label: 'Case', socketType: 'geometry' },
      { id: 'bezelCrownIn', label: 'Bezel & Crown', socketType: 'geometry' },
      { id: 'dialIn', label: 'Dial Surface', socketType: 'texture' },
      { id: 'indicesIn', label: 'Indices', socketType: 'markers' },
      { id: 'brandingIn', label: 'Branding', socketType: 'markers' },
      { id: 'handsIn', label: 'Hands', socketType: 'hands' },
      { id: 'strapIn', label: 'Strap', socketType: 'geometry' },
      { id: 'crystalIn', label: 'Crystal', socketType: 'geometry' },
    ],
    outputs: [],
    defaultConfig: {
      name: 'Custom Exterior Build',
    },
  },
}

export const EXTERIOR_ADDABLE_KINDS: ExteriorNodeKind[] = (
  Object.keys(EXTERIOR_NODE_CATALOG) as ExteriorNodeKind[]
).filter((k) => !EXTERIOR_NODE_CATALOG[k].nonDeletable)

let extUidCounter = 1

export function createExteriorNodeInstance<K extends ExteriorNodeKind>(
  kind: K,
  position: { x: number; y: number },
  configOverride?: Partial<ExteriorNodeConfigMap[K]>,
  idOverride?: string,
): ExteriorNode<K> {
  const def = EXTERIOR_NODE_CATALOG[kind]
  const id = idOverride ?? `${kind}_${Date.now().toString(36)}_${extUidCounter++}`
  return {
    id,
    kind,
    position,
    config: {
      ...def.defaultConfig,
      ...(configOverride ?? {}),
    },
  }
}

function edge(
  sourceNodeId: string,
  sourcePortId: string,
  targetNodeId: string,
  targetPortId: string,
): ExteriorEdge {
  return {
    id: `ext_${sourceNodeId}_${sourcePortId}__${targetNodeId}_${targetPortId}`,
    sourceNodeId,
    sourcePortId,
    targetNodeId,
    targetPortId,
  }
}

export interface ExteriorStarterTemplate {
  id: string
  label: string
  tag: string
  create: () => ExteriorGraphDocument
}

export const EXTERIOR_STARTER_TEMPLATES: ExteriorStarterTemplate[] = [
  {
    id: 'classic_oxblood_brancard',
    label: 'Classic Oxblood Brancard',
    tag: 'RECT 2-HAND',
    create: () => ({
      version: 1,
      templateId: 'classic_oxblood_brancard',
      nodes: [
        createExteriorNodeInstance('color_swatch', { x: 30, y: 30 }, { label: 'Steel / Gold', hex: '#D4DAE2', accentHex: '#DFB864', finish: 'brushed' }, 'pal_1'),
        createExteriorNodeInstance('case_builder', { x: 310, y: 20 }, { shape: 'brancard', widthMm: 26.5, lugToLugMm: 34.5, thicknessMm: 7.0, cornerRadius: 0.25, lugStyle: 'stepped_brancard', lugWidthMm: 19, metalHex: '#D4DAE2', accentMetalHex: '#DFB864', finish: 'brushed' }, 'case_1'),
        createExteriorNodeInstance('bezel_crown', { x: 310, y: 265 }, { bezelStyle: 'stepped', fluteCount: 48, widthScale: 0.9, bezelHex: '#D4DAE2', insertHex: '#DFB864', lumePip: false, markerHex: '#F8FAFC', crownStyle: 'octagonal_cabochon', crownScale: 1.0, crownHex: '#DFB864', cabochonHex: '#1D4ED8' }, 'bez_1'),
        createExteriorNodeInstance('dial_surface', { x: 600, y: 20 }, { texture: 'lacquer', primaryHex: '#5A1320', secondaryHex: '#922136', patternIntensity: 0.72, glossiness: 0.92, sunburstAngleDeg: 0, rehautHex: '#DFB864', showChapterTrack: true }, 'dial_1'),
        createExteriorNodeInstance('indices_date', { x: 600, y: 255 }, { style: 'roman', colorHex: '#F4EDE0', lumeHex: '#A7F3D0', lumeEnabled: false, scale: 1.0, dateWindow: 'none', dateMagnifier: false }, 'idx_1'),
        createExteriorNodeInstance('dial_branding', { x: 890, y: 20 }, { line1: 'CALIBREBENCH', line2: 'BRANCARD DRESS', font: 'serif', colorHex: '#F4EDE0', size: 0.95, yOffset: -36, arc: 0, logoDataUrl: '' }, 'brand_1'),
        createExteriorNodeInstance('hands_designer', { x: 890, y: 255 }, { style: 'dauphine', hourMinHex: '#E8EEF5', secondsHex: '#E2BE72', lumeHex: '#BEE3F8', showLume: false, showSeconds: false, widthScale: 1.05, counterpoise: 'none' }, 'hnd_1'),
        createExteriorNodeInstance('strap_clasp', { x: 310, y: 505 }, { type: 'leather', widthMm: 19, taperMm: 2, colorHex: '#3A2419', secondaryHex: '#251710', stitchHex: '#E2BE72', showStitching: true, claspFinishHex: '#DFB864', claspStyle: 'butterfly' }, 'str_1'),
        createExteriorNodeInstance('sapphire_crystal', { x: 600, y: 505 }, { style: 'domed', domeHeightMm: 0.7, arTintHex: '#ffffff', opacity: 0.13 }, 'cry_1'),
        createExteriorNodeInstance('exterior_output', { x: 1210, y: 170 }, { name: 'Classic Oxblood Brancard' }, 'out_1'),
      ],
      edges: [
        edge('pal_1', 'paletteOut', 'case_1', 'paletteIn'),
        edge('case_1', 'caseOut', 'out_1', 'caseIn'),
        edge('bez_1', 'bezelCrownOut', 'out_1', 'bezelCrownIn'),
        edge('dial_1', 'dialOut', 'out_1', 'dialIn'),
        edge('idx_1', 'markersOut', 'out_1', 'indicesIn'),
        edge('brand_1', 'brandingOut', 'out_1', 'brandingIn'),
        edge('hnd_1', 'handsOut', 'out_1', 'handsIn'),
        edge('str_1', 'strapOut', 'out_1', 'strapIn'),
        edge('cry_1', 'crystalOut', 'out_1', 'crystalIn'),
      ],
    }),
  },
  {
    id: 'octagonal_brushed_sport',
    label: 'Octagonal Brushed Sport',
    tag: '8-SIDED SPORT',
    create: () => ({
      version: 1,
      templateId: 'octagonal_brushed_sport',
      nodes: [
        createExteriorNodeInstance('color_swatch', { x: 30, y: 30 }, { label: 'Brushed Steel', hex: '#D0D6DE', accentHex: '#94A3B8', finish: 'brushed' }, 'pal_1'),
        createExteriorNodeInstance('case_builder', { x: 310, y: 20 }, { shape: 'octagonal', widthMm: 40.5, lugToLugMm: 48.0, thicknessMm: 10.6, cornerRadius: 0.35, lugStyle: 'integrated', lugWidthMm: 22, metalHex: '#D0D6DE', accentMetalHex: '#94A3B8', finish: 'brushed' }, 'case_1'),
        createExteriorNodeInstance('bezel_crown', { x: 310, y: 265 }, { bezelStyle: 'stepped', fluteCount: 36, widthScale: 1.12, bezelHex: '#D0D6DE', insertHex: '#CBD5E1', lumePip: false, markerHex: '#F8FAFC', crownStyle: 'screw_down', crownScale: 1.05, crownHex: '#D0D6DE', cabochonHex: '#1D4ED8' }, 'bez_1'),
        createExteriorNodeInstance('dial_surface', { x: 600, y: 20 }, { texture: 'waffle', primaryHex: '#152D54', secondaryHex: '#25539E', patternIntensity: 0.78, glossiness: 0.45, sunburstAngleDeg: 0, rehautHex: '#D0D6DE', showChapterTrack: true }, 'dial_1'),
        createExteriorNodeInstance('indices_date', { x: 600, y: 255 }, { style: 'baton', colorHex: '#F1F5F9', lumeHex: '#A7F3D0', lumeEnabled: true, scale: 1.08, dateWindow: '3h', dateMagnifier: false }, 'idx_1'),
        createExteriorNodeInstance('dial_branding', { x: 890, y: 20 }, { line1: 'CALIBREBENCH', line2: 'AUTOMATIC SPORT', font: 'sans', colorHex: '#F1F5F9', size: 0.96, yOffset: -36, arc: 0, logoDataUrl: '' }, 'brand_1'),
        createExteriorNodeInstance('hands_designer', { x: 890, y: 255 }, { style: 'sword', hourMinHex: '#F1F5F9', secondsHex: '#7CC4FA', lumeHex: '#A7F3D0', showLume: true, showSeconds: true, widthScale: 1.12, counterpoise: 'circle' }, 'hnd_1'),
        createExteriorNodeInstance('strap_clasp', { x: 310, y: 505 }, { type: 'bracelet_3link', widthMm: 22, taperMm: 4, colorHex: '#D0D6DE', secondaryHex: '#E8EEF5', stitchHex: '#94A3B8', showStitching: false, claspFinishHex: '#D0D6DE', claspStyle: 'deployant' }, 'str_1'),
        createExteriorNodeInstance('sapphire_crystal', { x: 600, y: 505 }, { style: 'flat', domeHeightMm: 0.15, arTintHex: '#93c5fd', opacity: 0.12 }, 'cry_1'),
        createExteriorNodeInstance('exterior_output', { x: 1210, y: 170 }, { name: 'Octagonal Brushed Sport' }, 'out_1'),
      ],
      edges: [
        edge('pal_1', 'paletteOut', 'case_1', 'paletteIn'),
        edge('case_1', 'caseOut', 'out_1', 'caseIn'),
        edge('bez_1', 'bezelCrownOut', 'out_1', 'bezelCrownIn'),
        edge('dial_1', 'dialOut', 'out_1', 'dialIn'),
        edge('idx_1', 'markersOut', 'out_1', 'indicesIn'),
        edge('brand_1', 'brandingOut', 'out_1', 'brandingIn'),
        edge('hnd_1', 'handsOut', 'out_1', 'handsIn'),
        edge('str_1', 'strapOut', 'out_1', 'strapIn'),
        edge('cry_1', 'crystalOut', 'out_1', 'crystalIn'),
      ],
    }),
  },
  {
    id: 'emerald_fluted_classic',
    label: 'Emerald Fluted Classic',
    tag: '72-FLUTE GOLD',
    create: () => ({
      version: 1,
      templateId: 'emerald_fluted_classic',
      nodes: [
        createExteriorNodeInstance('color_swatch', { x: 30, y: 30 }, { label: 'Steel & Yellow Gold', hex: '#D4DAE2', accentHex: '#E3C068', finish: 'polished' }, 'pal_1'),
        createExteriorNodeInstance('case_builder', { x: 310, y: 20 }, { shape: 'round', widthMm: 40.0, lugToLugMm: 47.5, thicknessMm: 11.6, cornerRadius: 0.4, lugStyle: 'tapered', lugWidthMm: 20, metalHex: '#D4DAE2', accentMetalHex: '#E3C068', finish: 'polished' }, 'case_1'),
        createExteriorNodeInstance('bezel_crown', { x: 310, y: 265 }, { bezelStyle: 'fluted', fluteCount: 72, widthScale: 1.0, bezelHex: '#E3C068', insertHex: '#E3C068', lumePip: false, markerHex: '#F8FAFC', crownStyle: 'fluted', crownScale: 1.0, crownHex: '#E3C068', cabochonHex: '#1D4ED8' }, 'bez_1'),
        createExteriorNodeInstance('dial_surface', { x: 600, y: 20 }, { texture: 'sunburst', primaryHex: '#124E3B', secondaryHex: '#238767', patternIntensity: 0.8, glossiness: 0.72, sunburstAngleDeg: 18, rehautHex: '#D4DAE2', showChapterTrack: true }, 'dial_1'),
        createExteriorNodeInstance('indices_date', { x: 600, y: 255 }, { style: 'baton', colorHex: '#E3C068', lumeHex: '#A7F3D0', lumeEnabled: true, scale: 1.02, dateWindow: '3h', dateMagnifier: true }, 'idx_1'),
        createExteriorNodeInstance('dial_branding', { x: 890, y: 20 }, { line1: 'CALIBREBENCH', line2: 'CHRONOMETER SPEC', font: 'serif', colorHex: '#F8FAFC', size: 0.96, yOffset: -36, arc: 18, logoDataUrl: '' }, 'brand_1'),
        createExteriorNodeInstance('hands_designer', { x: 890, y: 255 }, { style: 'baton', hourMinHex: '#E3C068', secondsHex: '#F1F5F9', lumeHex: '#A7F3D0', showLume: true, showSeconds: true, widthScale: 1.0, counterpoise: 'circle' }, 'hnd_1'),
        createExteriorNodeInstance('strap_clasp', { x: 310, y: 505 }, { type: 'bracelet_5link', widthMm: 20, taperMm: 2, colorHex: '#D4DAE2', secondaryHex: '#E3C068', stitchHex: '#CBD5E1', showStitching: false, claspFinishHex: '#D4DAE2', claspStyle: 'deployant' }, 'str_1'),
        createExteriorNodeInstance('sapphire_crystal', { x: 600, y: 505 }, { style: 'flat', domeHeightMm: 0.25, arTintHex: '#ffffff', opacity: 0.13 }, 'cry_1'),
        createExteriorNodeInstance('exterior_output', { x: 1210, y: 170 }, { name: 'Emerald Fluted Classic' }, 'out_1'),
      ],
      edges: [
        edge('pal_1', 'paletteOut', 'case_1', 'paletteIn'),
        edge('case_1', 'caseOut', 'out_1', 'caseIn'),
        edge('bez_1', 'bezelCrownOut', 'out_1', 'bezelCrownIn'),
        edge('dial_1', 'dialOut', 'out_1', 'dialIn'),
        edge('idx_1', 'markersOut', 'out_1', 'indicesIn'),
        edge('brand_1', 'brandingOut', 'out_1', 'brandingIn'),
        edge('hnd_1', 'handsOut', 'out_1', 'handsIn'),
        edge('str_1', 'strapOut', 'out_1', 'strapIn'),
        edge('cry_1', 'crystalOut', 'out_1', 'crystalIn'),
      ],
    }),
  },
  {
    id: 'minimal_matte_field',
    label: 'Minimal Matte Field',
    tag: 'PVD CUSHION',
    create: () => ({
      version: 1,
      templateId: 'minimal_matte_field',
      nodes: [
        createExteriorNodeInstance('color_swatch', { x: 30, y: 30 }, { label: 'Matte PVD Black', hex: '#24272D', accentHex: '#E5D3A1', finish: 'matte_pvd' }, 'pal_1'),
        createExteriorNodeInstance('case_builder', { x: 310, y: 20 }, { shape: 'cushion', widthMm: 38.0, lugToLugMm: 45.0, thicknessMm: 10.8, cornerRadius: 0.55, lugStyle: 'tapered', lugWidthMm: 20, metalHex: '#24272D', accentMetalHex: '#3B414C', finish: 'matte_pvd' }, 'case_1'),
        createExteriorNodeInstance('bezel_crown', { x: 310, y: 265 }, { bezelStyle: 'smooth', fluteCount: 36, widthScale: 0.92, bezelHex: '#24272D', insertHex: '#181B20', lumePip: false, markerHex: '#E5D3A1', crownStyle: 'fluted', crownScale: 1.05, crownHex: '#24272D', cabochonHex: '#1D4ED8' }, 'bez_1'),
        createExteriorNodeInstance('dial_surface', { x: 600, y: 20 }, { texture: 'matte_grain', primaryHex: '#171A20', secondaryHex: '#232832', patternIntensity: 0.55, glossiness: 0.14, sunburstAngleDeg: 0, rehautHex: '#24272D', showChapterTrack: true }, 'dial_1'),
        createExteriorNodeInstance('indices_date', { x: 600, y: 255 }, { style: 'arabic', colorHex: '#E5D3A1', lumeHex: '#F3DFB0', lumeEnabled: true, scale: 1.0, dateWindow: '6h', dateMagnifier: false }, 'idx_1'),
        createExteriorNodeInstance('dial_branding', { x: 890, y: 20 }, { line1: 'CALIBREBENCH', line2: 'FIELD 10 BAR', font: 'mono', colorHex: '#CBD5E1', size: 0.9, yOffset: -34, arc: 0, logoDataUrl: '' }, 'brand_1'),
        createExteriorNodeInstance('hands_designer', { x: 890, y: 255 }, { style: 'alpha', hourMinHex: '#E5D3A1', secondsHex: '#F06449', lumeHex: '#F3DFB0', showLume: true, showSeconds: true, widthScale: 1.0, counterpoise: 'spade' }, 'hnd_1'),
        createExteriorNodeInstance('strap_clasp', { x: 310, y: 505 }, { type: 'canvas', widthMm: 20, taperMm: 1, colorHex: '#424D3A', secondaryHex: '#2E3629', stitchHex: '#C7B892', showStitching: true, claspFinishHex: '#24272D', claspStyle: 'tang' }, 'str_1'),
        createExteriorNodeInstance('sapphire_crystal', { x: 600, y: 505 }, { style: 'box_dome', domeHeightMm: 1.4, arTintHex: '#fef3c7', opacity: 0.12 }, 'cry_1'),
        createExteriorNodeInstance('exterior_output', { x: 1210, y: 170 }, { name: 'Minimal Matte Field' }, 'out_1'),
      ],
      edges: [
        edge('pal_1', 'paletteOut', 'case_1', 'paletteIn'),
        edge('case_1', 'caseOut', 'out_1', 'caseIn'),
        edge('bez_1', 'bezelCrownOut', 'out_1', 'bezelCrownIn'),
        edge('dial_1', 'dialOut', 'out_1', 'dialIn'),
        edge('idx_1', 'markersOut', 'out_1', 'indicesIn'),
        edge('brand_1', 'brandingOut', 'out_1', 'brandingIn'),
        edge('hnd_1', 'handsOut', 'out_1', 'handsIn'),
        edge('str_1', 'strapOut', 'out_1', 'strapIn'),
        edge('cry_1', 'crystalOut', 'out_1', 'crystalIn'),
      ],
    }),
  },
]

const COLUMN_RANK: Record<ExteriorNodeCategory, number> = {
  color: 0,
  casework: 1,
  dial: 2,
  hands_strap: 1,
  output: 3,
}

export function autoArrangeExteriorGraph(doc: ExteriorGraphDocument): ExteriorNode[] {
  const cols = new Map<number, ExteriorNode[]>()
  for (const node of doc.nodes) {
    const col = COLUMN_RANK[EXTERIOR_NODE_CATALOG[node.kind].category]
    const list = cols.get(col) ?? []
    list.push(node)
    cols.set(col, list)
  }

  const placed = new Map<string, { x: number; y: number }>()
  for (const [col, list] of cols.entries()) {
    list.sort((a, b) => a.position.y - b.position.y)
    let curY = 24
    for (const n of list) {
      placed.set(n.id, { x: 32 + col * 290, y: curY })
      curY += n.collapsed ? 96 : 240
    }
  }
  return doc.nodes.map((n) => ({
    ...n,
    position: placed.get(n.id) ?? n.position,
  }))
}
