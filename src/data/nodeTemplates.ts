/**
 * Node catalogue metadata, factory helpers, auto-arrange column layout, and 5 CB-Series starter
 * templates + Blank Canvas for the Blender-style Node Builder.
 */

import type {
  NodeCategory,
  NodeConfigMap,
  NodeGraphDocument,
  NodeKind,
  NodePortDef,
  WatchEdge,
  WatchNode,
} from '../types/nodeGraph'

export interface NodeCatalogDef<K extends NodeKind = NodeKind> {
  kind: K
  title: string
  subtitle: string
  category: NodeCategory
  headerHex: string
  nonDeletable?: boolean
  inputs: NodePortDef[]
  outputs: NodePortDef[]
  defaultConfig: () => NodeConfigMap[K]
}

export const CATEGORY_LABELS: Record<NodeCategory, string> = {
  power: 'Power Sources',
  drive: 'Winding & Gear Train',
  regulator: 'Regulators / Timebase',
  exterior: 'Exterior & Dial',
  output: 'Output',
}

export const NODE_CATALOG: Record<NodeKind, NodeCatalogDef> = {
  mainspring_barrel: {
    kind: 'mainspring_barrel',
    title: 'Mainspring Barrel',
    subtitle: 'Elastic mechanical torque reservoir',
    category: 'power',
    headerHex: '#B93833',
    inputs: [
      {
        id: 'windIn',
        label: 'Auto Wind',
        direction: 'in',
        socketType: 'rotation',
        optional: true,
      },
    ],
    outputs: [
      {
        id: 'torqueOut',
        label: 'Torque Out',
        direction: 'out',
        socketType: 'torque',
      },
    ],
    defaultConfig: () => ({
      count: 1,
      reserveHours: 41,
      barrelDiameterMm: 10.6,
      finish: 'steel',
    }),
  },
  coin_battery: {
    kind: 'coin_battery',
    title: 'Coin Battery Cell',
    subtitle: '1.55V Silver-Oxide DC source',
    category: 'power',
    headerHex: '#0F766E',
    inputs: [],
    outputs: [
      {
        id: 'electricOut',
        label: '1.55V Cell',
        direction: 'out',
        socketType: 'electric',
      },
    ],
    defaultConfig: () => ({
      chemistry: 'silver_oxide',
      lifeYears: 5,
    }),
  },
  winding_rotor: {
    kind: 'winding_rotor',
    title: 'Winding Rotor',
    subtitle: 'Automatic wrist-motion weight',
    category: 'drive',
    headerHex: '#B45309',
    inputs: [],
    outputs: [
      {
        id: 'windOut',
        label: 'Wind Drive',
        direction: 'out',
        socketType: 'rotation',
      },
    ],
    defaultConfig: () => ({
      style: 'stamped',
      reversingType: 'twin_pawl',
    }),
  },
  gear_stage: {
    kind: 'gear_stage',
    title: 'Gear Stage',
    subtitle: 'Meshed wheel → pinion multiplier',
    category: 'drive',
    headerHex: '#C2642A',
    inputs: [
      {
        id: 'driveIn',
        label: 'Drive In',
        direction: 'in',
        socketType: 'rotation',
        accepts: ['torque', 'rotation'],
      },
    ],
    outputs: [
      {
        id: 'driveOut',
        label: 'Rotation Out',
        direction: 'out',
        socketType: 'rotation',
      },
    ],
    defaultConfig: () => ({
      driverTeeth: 64,
      pinionTeeth: 8,
      material: 'brass',
    }),
  },
  hybrid_chrono_deck: {
    kind: 'hybrid_chrono_deck',
    title: 'Hybrid Chrono Deck',
    subtitle: 'Start/Stop + Reset Hammer + Heart Cams',
    category: 'drive',
    headerHex: '#7E22CE',
    inputs: [
      {
        id: 'powerIn',
        label: '1.55V Power',
        direction: 'in',
        socketType: 'electric',
      },
      {
        id: 'trainIn',
        label: 'Chrono Train',
        direction: 'in',
        socketType: 'rotation',
      },
    ],
    outputs: [
      {
        id: 'chronoOut',
        label: 'Chrono Signal',
        direction: 'out',
        socketType: 'chrono',
      },
    ],
    defaultConfig: () => ({
      pushers: 'start_stop_reset',
      subCounters: 3,
    }),
  },
  mechanical_escapement: {
    kind: 'mechanical_escapement',
    title: 'Mechanical Escapement',
    subtitle: 'Pallet fork & escape wheel impulse',
    category: 'regulator',
    headerHex: '#0E7490',
    inputs: [
      {
        id: 'trainIn',
        label: 'Train Input',
        direction: 'in',
        socketType: 'rotation',
      },
    ],
    outputs: [
      {
        id: 'pulseOut',
        label: 'Impulse Out',
        direction: 'out',
        socketType: 'timebase',
      },
    ],
    defaultConfig: () => ({
      escapementType: 'lever_15t',
      bridgeColor: 'rhodium',
    }),
  },
  balance_hairspring: {
    kind: 'balance_hairspring',
    title: 'Balance & Hairspring',
    subtitle: 'Isochronous oscillator & frequency',
    category: 'regulator',
    headerHex: '#6D28D9',
    inputs: [
      {
        id: 'impulseIn',
        label: 'Impulse In',
        direction: 'in',
        socketType: 'timebase',
      },
    ],
    outputs: [
      {
        id: 'timebaseOut',
        label: 'Timebase Out',
        direction: 'out',
        socketType: 'timebase',
      },
    ],
    defaultConfig: () => ({
      beatRateVph: 21600,
      hairspring: 'flat_steel',
      bridge: 'single_cock',
    }),
  },
  em_glide_regulator: {
    kind: 'em_glide_regulator',
    title: 'EM-Glide Regulator',
    subtitle: '0 dB silent eddy-current glide wheel',
    category: 'regulator',
    headerHex: '#0369A1',
    inputs: [
      {
        id: 'trainIn',
        label: 'Train Input',
        direction: 'in',
        socketType: 'rotation',
      },
    ],
    outputs: [
      {
        id: 'timebaseOut',
        label: 'EM Timebase',
        direction: 'out',
        socketType: 'timebase',
      },
    ],
    defaultConfig: () => ({
      brakeMode: 'silent_0db',
      glideSpeedRps: 8,
    }),
  },
  quartz_ic_stepper: {
    kind: 'quartz_ic_stepper',
    title: 'Quartz IC & Stepper',
    subtitle: '32,768 Hz crystal divider + rotary motor',
    category: 'regulator',
    headerHex: '#047857',
    inputs: [
      {
        id: 'electricIn',
        label: 'Cell Input',
        direction: 'in',
        socketType: 'electric',
      },
    ],
    outputs: [
      {
        id: 'timebaseOut',
        label: 'Quartz Pulse',
        direction: 'out',
        socketType: 'timebase',
      },
    ],
    defaultConfig: () => ({
      crystalHz: 32768,
      stepMode: '1hz_deadbeat',
    }),
  },
  orbital_tourbillon_cage: {
    kind: 'orbital_tourbillon_cage',
    title: 'Orbital Tourbillon Cage',
    subtitle: 'Rotating gravity-averaging satellite stage',
    category: 'regulator',
    headerHex: '#4338CA',
    inputs: [
      {
        id: 'timebaseIn',
        label: 'Oscillator In',
        direction: 'in',
        socketType: 'timebase',
      },
    ],
    outputs: [
      {
        id: 'timebaseOut',
        label: 'Orbital Out',
        direction: 'out',
        socketType: 'timebase',
      },
    ],
    defaultConfig: () => ({
      cagePeriodSec: 60,
      carrySatellites: true,
    }),
  },
  case_silhouette: {
    kind: 'case_silhouette',
    title: 'Case Silhouette',
    subtitle: 'Housing geometry, cavity & metal finish',
    category: 'exterior',
    headerHex: '#8C6D32',
    inputs: [],
    outputs: [
      {
        id: 'exteriorOut',
        label: 'Case Spec',
        direction: 'out',
        socketType: 'exterior',
      },
    ],
    defaultConfig: () => ({
      caseId: 'case_field_40',
      finish: 'silver_brushed',
    }),
  },
  dial_and_hands: {
    kind: 'dial_and_hands',
    title: 'Dial & Hands',
    subtitle: 'Dial texture, index track & hand stack',
    category: 'exterior',
    headerHex: '#9A7B3E',
    inputs: [],
    outputs: [
      {
        id: 'exteriorOut',
        label: 'Dial & Hands',
        direction: 'out',
        socketType: 'exterior',
      },
    ],
    defaultConfig: () => ({
      dialId: 'sunburst_blue',
      indexStyle: 'baton',
      handShape: 'sword',
      handFinish: 'rhodium_lume',
      showSecondsHand: true,
    }),
  },
  watch_output: {
    kind: 'watch_output',
    title: 'Watch Output',
    subtitle: 'Master compiler terminal → 3D & Test Lab',
    category: 'output',
    headerHex: '#334155',
    nonDeletable: true,
    inputs: [
      {
        id: 'timebaseIn',
        label: 'Timebase',
        direction: 'in',
        socketType: 'timebase',
      },
      {
        id: 'chronoIn',
        label: 'Chrono (Opt)',
        direction: 'in',
        socketType: 'chrono',
        optional: true,
      },
      {
        id: 'caseIn',
        label: 'Case',
        direction: 'in',
        socketType: 'exterior',
      },
      {
        id: 'dialIn',
        label: 'Dial & Hands',
        direction: 'in',
        socketType: 'exterior',
      },
    ],
    outputs: [],
    defaultConfig: () => ({
      label: 'Custom CB Build',
    }),
  },
}

export const ADDABLE_NODE_KINDS: NodeKind[] = [
  'mainspring_barrel',
  'coin_battery',
  'winding_rotor',
  'gear_stage',
  'hybrid_chrono_deck',
  'mechanical_escapement',
  'balance_hairspring',
  'em_glide_regulator',
  'quartz_ic_stepper',
  'orbital_tourbillon_cage',
  'case_silhouette',
  'dial_and_hands',
]

let nodeUidCounter = 100
export function createNodeId(prefix = 'n'): string {
  nodeUidCounter += 1
  return `${prefix}_${Date.now().toString(36)}_${nodeUidCounter}`
}

export function createNodeInstance<K extends NodeKind>(
  kind: K,
  position: { x: number; y: number },
  overrides?: Partial<NodeConfigMap[K]>,
  explicitId?: string,
): WatchNode<K> {
  const def = NODE_CATALOG[kind]
  return {
    id: explicitId ?? createNodeId(kind.slice(0, 4)),
    kind,
    position,
    collapsed: false,
    config: {
      ...(def.defaultConfig() as NodeConfigMap[K]),
      ...(overrides ?? {}),
    },
  }
}

export interface NodeTemplateMeta {
  id: string
  label: string
  tag: string
  create: () => NodeGraphDocument
}

function e(
  sourceNodeId: string,
  sourcePortId: string,
  targetNodeId: string,
  targetPortId: string,
): WatchEdge {
  return {
    id: `edge_${sourceNodeId}_${sourcePortId}__${targetNodeId}_${targetPortId}`,
    sourceNodeId,
    sourcePortId,
    targetNodeId,
    targetPortId,
  }
}

export const NODE_STARTER_TEMPLATES: NodeTemplateMeta[] = [
  {
    id: 'cb_216_auto',
    label: 'CB-216 Standard Auto',
    tag: '21.6k AUTO',
    create: () => ({
      version: 1,
      templateId: 'cb_216_auto',
      nodes: [
        createNodeInstance('winding_rotor', { x: 40, y: 40 }, { style: 'stamped', reversingType: 'twin_pawl' }, 'rotor_1'),
        createNodeInstance('mainspring_barrel', { x: 310, y: 40 }, { count: 1, reserveHours: 41, barrelDiameterMm: 10.8, finish: 'steel' }, 'barrel_1'),
        createNodeInstance('gear_stage', { x: 590, y: 30 }, { driverTeeth: 72, pinionTeeth: 12, material: 'brass' }, 'gear_1'),
        createNodeInstance('gear_stage', { x: 860, y: 30 }, { driverTeeth: 64, pinionTeeth: 8, material: 'brass' }, 'gear_2'),
        createNodeInstance('mechanical_escapement', { x: 1130, y: 30 }, { escapementType: 'lever_15t', bridgeColor: 'rhodium' }, 'esc_1'),
        createNodeInstance('balance_hairspring', { x: 1410, y: 30 }, { beatRateVph: 21600, hairspring: 'flat_steel', bridge: 'single_cock' }, 'bal_1'),
        createNodeInstance('case_silhouette', { x: 860, y: 290 }, { caseId: 'case_field_40', finish: 'silver_brushed' }, 'case_1'),
        createNodeInstance('dial_and_hands', { x: 1130, y: 290 }, { dialId: 'sunburst_blue', indexStyle: 'baton', handShape: 'sword', handFinish: 'rhodium_lume', showSecondsHand: true }, 'dial_1'),
        createNodeInstance('watch_output', { x: 1700, y: 150 }, { label: 'CB-216 Standard Auto' }, 'out_1'),
      ],
      edges: [
        e('rotor_1', 'windOut', 'barrel_1', 'windIn'),
        e('barrel_1', 'torqueOut', 'gear_1', 'driveIn'),
        e('gear_1', 'driveOut', 'gear_2', 'driveIn'),
        e('gear_2', 'driveOut', 'esc_1', 'trainIn'),
        e('esc_1', 'pulseOut', 'bal_1', 'impulseIn'),
        e('bal_1', 'timebaseOut', 'out_1', 'timebaseIn'),
        e('case_1', 'exteriorOut', 'out_1', 'caseIn'),
        e('dial_1', 'exteriorOut', 'out_1', 'dialIn'),
      ],
    }),
  },
  {
    id: 'cb_252_twin',
    label: 'CB-252 Twin-Barrel Dual-Impulse',
    tag: '25.2k DUAL',
    create: () => ({
      version: 1,
      templateId: 'cb_252_twin',
      nodes: [
        createNodeInstance('winding_rotor', { x: 40, y: 40 }, { style: 'skeleton_22k', reversingType: 'red_reversers' }, 'rotor_1'),
        createNodeInstance('mainspring_barrel', { x: 310, y: 40 }, { count: 2, reserveHours: 60, barrelDiameterMm: 11.4, finish: 'steel' }, 'barrel_1'),
        createNodeInstance('gear_stage', { x: 590, y: 30 }, { driverTeeth: 72, pinionTeeth: 12, material: 'brass' }, 'gear_1'),
        createNodeInstance('gear_stage', { x: 860, y: 30 }, { driverTeeth: 70, pinionTeeth: 8, material: 'steel' }, 'gear_2'),
        createNodeInstance('mechanical_escapement', { x: 1130, y: 30 }, { escapementType: 'dual_impulse_3tier', bridgeColor: 'blackened' }, 'esc_1'),
        createNodeInstance('balance_hairspring', { x: 1410, y: 30 }, { beatRateVph: 25200, hairspring: 'black_silicon', bridge: 'full_traversing' }, 'bal_1'),
        createNodeInstance('case_silhouette', { x: 860, y: 290 }, { caseId: 'case_wave_diver_41', finish: 'silver_brushed' }, 'case_1'),
        createNodeInstance('dial_and_hands', { x: 1130, y: 290 }, { dialId: 'wave_diver_blue', indexStyle: 'baton', handShape: 'sword', handFinish: 'rhodium_lume', showSecondsHand: true }, 'dial_1'),
        createNodeInstance('watch_output', { x: 1700, y: 150 }, { label: 'CB-252 Twin-Barrel' }, 'out_1'),
      ],
      edges: [
        e('rotor_1', 'windOut', 'barrel_1', 'windIn'),
        e('barrel_1', 'torqueOut', 'gear_1', 'driveIn'),
        e('gear_1', 'driveOut', 'gear_2', 'driveIn'),
        e('gear_2', 'driveOut', 'esc_1', 'trainIn'),
        e('esc_1', 'pulseOut', 'bal_1', 'impulseIn'),
        e('bal_1', 'timebaseOut', 'out_1', 'timebaseIn'),
        e('case_1', 'exteriorOut', 'out_1', 'caseIn'),
        e('dial_1', 'exteriorOut', 'out_1', 'dialIn'),
      ],
    }),
  },
  {
    id: 'cb_eg72_glide',
    label: 'CB-EG72 Silent EM-Glide',
    tag: '0 dB GLIDE',
    create: () => ({
      version: 1,
      templateId: 'cb_eg72_glide',
      nodes: [
        createNodeInstance('winding_rotor', { x: 40, y: 40 }, { style: 'stamped', reversingType: 'twin_pawl' }, 'rotor_1'),
        createNodeInstance('mainspring_barrel', { x: 310, y: 40 }, { count: 1, reserveHours: 72, barrelDiameterMm: 11.2, finish: 'steel' }, 'barrel_1'),
        createNodeInstance('gear_stage', { x: 590, y: 30 }, { driverTeeth: 78, pinionTeeth: 10, material: 'steel' }, 'gear_1'),
        createNodeInstance('em_glide_regulator', { x: 890, y: 30 }, { brakeMode: 'silent_0db', glideSpeedRps: 8 }, 'em_1'),
        createNodeInstance('case_silhouette', { x: 590, y: 280 }, { caseId: 'case_field_40', finish: 'silver_brushed' }, 'case_1'),
        createNodeInstance('dial_and_hands', { x: 890, y: 280 }, { dialId: 'frosted_drift', indexStyle: 'baton', handShape: 'dauphine', handFinish: 'blued_steel', showSecondsHand: true }, 'dial_1'),
        createNodeInstance('watch_output', { x: 1210, y: 140 }, { label: 'CB-EG72 EM-Glide' }, 'out_1'),
      ],
      edges: [
        e('rotor_1', 'windOut', 'barrel_1', 'windIn'),
        e('barrel_1', 'torqueOut', 'gear_1', 'driveIn'),
        e('gear_1', 'driveOut', 'em_1', 'trainIn'),
        e('em_1', 'timebaseOut', 'out_1', 'timebaseIn'),
        e('case_1', 'exteriorOut', 'out_1', 'caseIn'),
        e('dial_1', 'exteriorOut', 'out_1', 'dialIn'),
      ],
    }),
  },
  {
    id: 'cb_q10_quartz',
    label: 'CB-Q10 Stepper Quartz',
    tag: '1 Hz QUARTZ',
    create: () => ({
      version: 1,
      templateId: 'cb_q10_quartz',
      nodes: [
        createNodeInstance('coin_battery', { x: 60, y: 40 }, { chemistry: 'silver_oxide', lifeYears: 5 }, 'bat_1'),
        createNodeInstance('quartz_ic_stepper', { x: 360, y: 40 }, { crystalHz: 32768, stepMode: '1hz_deadbeat' }, 'qtz_1'),
        createNodeInstance('case_silhouette', { x: 60, y: 270 }, { caseId: 'case_ultrathin_38', finish: 'silver_brushed' }, 'case_1'),
        createNodeInstance('dial_and_hands', { x: 360, y: 270 }, { dialId: 'matte_black', indexStyle: 'baton', handShape: 'baton', handFinish: 'rhodium_lume', showSecondsHand: true }, 'dial_1'),
        createNodeInstance('watch_output', { x: 700, y: 140 }, { label: 'CB-Q10 Stepper Quartz' }, 'out_1'),
      ],
      edges: [
        e('bat_1', 'electricOut', 'qtz_1', 'electricIn'),
        e('qtz_1', 'timebaseOut', 'out_1', 'timebaseIn'),
        e('case_1', 'exteriorOut', 'out_1', 'caseIn'),
        e('dial_1', 'exteriorOut', 'out_1', 'dialIn'),
      ],
    }),
  },
  {
    id: 'cb_hc5_chrono',
    label: 'CB-HC5 Hybrid Chrono',
    tag: '5 bps CHRONO',
    create: () => ({
      version: 1,
      templateId: 'cb_hc5_chrono',
      nodes: [
        createNodeInstance('coin_battery', { x: 40, y: 40 }, { chemistry: 'silver_oxide', lifeYears: 3 }, 'bat_1'),
        createNodeInstance('quartz_ic_stepper', { x: 340, y: 20 }, { crystalHz: 32768, stepMode: '5bps_chrono' }, 'qtz_1'),
        createNodeInstance('gear_stage', { x: 340, y: 210 }, { driverTeeth: 60, pinionTeeth: 12, material: 'steel' }, 'gear_1'),
        createNodeInstance('hybrid_chrono_deck', { x: 650, y: 180 }, { pushers: 'start_stop_reset', subCounters: 3 }, 'chr_1'),
        createNodeInstance('case_silhouette', { x: 340, y: 410 }, { caseId: 'case_field_40', finish: 'silver_brushed' }, 'case_1'),
        createNodeInstance('dial_and_hands', { x: 650, y: 410 }, { dialId: 'panda_chrono_white', indexStyle: 'baton', handShape: 'baton', handFinish: 'coral_tip', showSecondsHand: true }, 'dial_1'),
        createNodeInstance('watch_output', { x: 980, y: 170 }, { label: 'CB-HC5 Hybrid Chrono' }, 'out_1'),
      ],
      edges: [
        e('bat_1', 'electricOut', 'qtz_1', 'electricIn'),
        e('bat_1', 'electricOut', 'chr_1', 'powerIn'),
        e('qtz_1', 'timebaseOut', 'out_1', 'timebaseIn'),
        e('gear_1', 'driveOut', 'chr_1', 'trainIn'),
        e('chr_1', 'chronoOut', 'out_1', 'chronoIn'),
        e('case_1', 'exteriorOut', 'out_1', 'caseIn'),
        e('dial_1', 'exteriorOut', 'out_1', 'dialIn'),
      ],
    }),
  },
  {
    id: 'blank',
    label: 'Blank Canvas',
    tag: 'SCRATCH',
    create: () => ({
      version: 1,
      templateId: 'blank',
      nodes: [
        createNodeInstance('watch_output', { x: 760, y: 180 }, { label: 'Custom CB Build' }, 'out_1'),
      ],
      edges: [],
    }),
  },
]

const COLUMN_RANK: Record<NodeCategory, number> = {
  power: 0,
  drive: 1,
  regulator: 2,
  exterior: 1,
  output: 4,
}

/**
 * Clean left-to-right column arrangement grouped by Power → Drive/Exterior → Regulator → Output,
 * chaining sequential gear stages & regulators left-to-right cleanly.
 */
export function autoArrangeGraph(doc: NodeGraphDocument): WatchNode[] {
  const depthMap = new Map<string, number>()
  const byId = new Map(doc.nodes.map((n) => [n.id, n]))
  const incoming = new Map<string, string[]>()
  for (const edge of doc.edges) {
    const arr = incoming.get(edge.targetNodeId) ?? []
    arr.push(edge.sourceNodeId)
    incoming.set(edge.targetNodeId, arr)
  }

  const getDepth = (id: string, visiting = new Set<string>()): number => {
    if (depthMap.has(id)) return depthMap.get(id)!
    if (visiting.has(id)) return 0
    visiting.add(id)
    const node = byId.get(id)
    if (!node) return 0
    const parents = incoming.get(id) ?? []
    let d = COLUMN_RANK[NODE_CATALOG[node.kind].category]
    if (parents.length > 0) {
      const maxParent = Math.max(...parents.map((pid) => getDepth(pid, visiting)))
      d = Math.max(d, maxParent + 1)
    }
    visiting.delete(id)
    depthMap.set(id, d)
    return d
  }

  for (const node of doc.nodes) {
    getDepth(node.id)
  }

  // Force watch_output strictly rightmost
  let maxOtherCol = 0
  for (const n of doc.nodes) {
    if (n.kind !== 'watch_output') {
      maxOtherCol = Math.max(maxOtherCol, depthMap.get(n.id) ?? 0)
    }
  }
  for (const n of doc.nodes) {
    if (n.kind === 'watch_output') {
      depthMap.set(n.id, Math.max(3, maxOtherCol + 1))
    }
  }

  const columns = new Map<number, WatchNode[]>()
  for (const node of doc.nodes) {
    const col = depthMap.get(node.id) ?? 0
    const list = columns.get(col) ?? []
    list.push(node)
    columns.set(col, list)
  }

  const positioned = new Map<string, { x: number; y: number }>()
  for (const [col, list] of columns.entries()) {
    list.sort((a, b) => {
      const catA = NODE_CATALOG[a.kind].category
      const catB = NODE_CATALOG[b.kind].category
      if (catA === 'exterior' && catB !== 'exterior') return 1
      if (catB === 'exterior' && catA !== 'exterior') return -1
      return a.position.y - b.position.y
    })
    let curY = 40
    for (const node of list) {
      positioned.set(node.id, { x: 40 + col * 290, y: curY })
      curY += node.collapsed ? 96 : 228
    }
  }

  return doc.nodes.map((n) => ({
    ...n,
    position: positioned.get(n.id) ?? n.position,
  }))
}

export function mapCaliberToNodeTemplateId(caliberId: string): string {
  switch (caliberId) {
    case 'cb_252':
      return 'cb_252_twin'
    case 'cb_eg72':
      return 'cb_eg72_glide'
    case 'cb_q10':
    case 'cb_q02':
      return 'cb_q10_quartz'
    case 'cb_hc5':
      return 'cb_hc5_chrono'
    case 'cb_216':
      return 'cb_216_auto'
    default:
      return `cal_${caliberId}`
  }
}

export function createTemplateGraphForCaliber(caliberId: string): NodeGraphDocument {
  const mapped = mapCaliberToNodeTemplateId(caliberId)
  const direct = NODE_STARTER_TEMPLATES.find((t) => t.id === mapped)
  if (direct) return direct.create()

  if (caliberId === 'cb_288') {
    return {
      version: 1,
      templateId: mapped,
      nodes: [
        createNodeInstance('winding_rotor', { x: 40, y: 40 }, { style: 'stamped', reversingType: 'red_reversers' }, 'rotor_1'),
        createNodeInstance('mainspring_barrel', { x: 310, y: 40 }, { count: 1, reserveHours: 70, barrelDiameterMm: 11.4, finish: 'steel' }, 'barrel_1'),
        createNodeInstance('gear_stage', { x: 590, y: 30 }, { driverTeeth: 72, pinionTeeth: 12, material: 'brass' }, 'gear_1'),
        createNodeInstance('gear_stage', { x: 860, y: 30 }, { driverTeeth: 64, pinionTeeth: 8, material: 'steel' }, 'gear_2'),
        createNodeInstance('mechanical_escapement', { x: 1130, y: 30 }, { escapementType: 'hollow_lattice', bridgeColor: 'rhodium' }, 'esc_1'),
        createNodeInstance('balance_hairspring', { x: 1410, y: 30 }, { beatRateVph: 28800, hairspring: 'blue_overcoil', bridge: 'full_traversing' }, 'bal_1'),
        createNodeInstance('case_silhouette', { x: 860, y: 290 }, { caseId: 'case_fluted_40', finish: 'silver_brushed' }, 'case_1'),
        createNodeInstance('dial_and_hands', { x: 1130, y: 290 }, { dialId: 'sunburst_blue', indexStyle: 'baton', handShape: 'baton', handFinish: 'rhodium_lume', showSecondsHand: true }, 'dial_1'),
        createNodeInstance('watch_output', { x: 1700, y: 150 }, { label: 'CB-288 Overcoil Lattice' }, 'out_1'),
      ],
      edges: [
        e('rotor_1', 'windOut', 'barrel_1', 'windIn'),
        e('barrel_1', 'torqueOut', 'gear_1', 'driveIn'),
        e('gear_1', 'driveOut', 'gear_2', 'driveIn'),
        e('gear_2', 'driveOut', 'esc_1', 'trainIn'),
        e('esc_1', 'pulseOut', 'bal_1', 'impulseIn'),
        e('bal_1', 'timebaseOut', 'out_1', 'timebaseIn'),
        e('case_1', 'exteriorOut', 'out_1', 'caseIn'),
        e('dial_1', 'exteriorOut', 'out_1', 'dialIn'),
      ],
    }
  }

  if (caliberId === 'cb_33u') {
    return {
      version: 1,
      templateId: mapped,
      nodes: [
        createNodeInstance('winding_rotor', { x: 40, y: 40 }, { style: 'skeleton_22k', reversingType: 'twin_pawl' }, 'rotor_1'),
        createNodeInstance('mainspring_barrel', { x: 310, y: 40 }, { count: 1, reserveHours: 70, barrelDiameterMm: 10.6, finish: 'steel' }, 'barrel_1'),
        createNodeInstance('gear_stage', { x: 590, y: 30 }, { driverTeeth: 68, pinionTeeth: 10, material: 'brass' }, 'gear_1'),
        createNodeInstance('mechanical_escapement', { x: 860, y: 30 }, { escapementType: 'lever_15t', bridgeColor: 'rhodium' }, 'esc_1'),
        createNodeInstance('balance_hairspring', { x: 1130, y: 30 }, { beatRateVph: 28800, hairspring: 'flat_steel', bridge: 'full_traversing' }, 'bal_1'),
        createNodeInstance('case_silhouette', { x: 590, y: 290 }, { caseId: 'case_ultrathin_38', finish: 'rose_gold' }, 'case_1'),
        createNodeInstance('dial_and_hands', { x: 860, y: 290 }, { dialId: 'champagne_gilt', indexStyle: 'baton', handShape: 'dauphine', handFinish: 'rose_gold', showSecondsHand: true }, 'dial_1'),
        createNodeInstance('watch_output', { x: 1410, y: 150 }, { label: 'CB-33U Ultra-Thin Auto' }, 'out_1'),
      ],
      edges: [
        e('rotor_1', 'windOut', 'barrel_1', 'windIn'),
        e('barrel_1', 'torqueOut', 'gear_1', 'driveIn'),
        e('gear_1', 'driveOut', 'esc_1', 'trainIn'),
        e('esc_1', 'pulseOut', 'bal_1', 'impulseIn'),
        e('bal_1', 'timebaseOut', 'out_1', 'timebaseIn'),
        e('case_1', 'exteriorOut', 'out_1', 'caseIn'),
        e('dial_1', 'exteriorOut', 'out_1', 'dialIn'),
      ],
    }
  }

  if (caliberId === 'cb_160r') {
    return {
      version: 1,
      templateId: mapped,
      nodes: [
        createNodeInstance('winding_rotor', { x: 40, y: 40 }, { style: 'offcenter_guilloche', reversingType: 'twin_pawl' }, 'rotor_1'),
        createNodeInstance('mainspring_barrel', { x: 310, y: 40 }, { count: 1, reserveHours: 160, barrelDiameterMm: 12.2, finish: 'rose_gold' }, 'barrel_1'),
        createNodeInstance('gear_stage', { x: 590, y: 30 }, { driverTeeth: 72, pinionTeeth: 12, material: 'rose_gold' }, 'gear_1'),
        createNodeInstance('mechanical_escapement', { x: 860, y: 30 }, { escapementType: 'lever_15t', bridgeColor: 'rose_gold' }, 'esc_1'),
        createNodeInstance('balance_hairspring', { x: 1130, y: 30 }, { beatRateVph: 21600, hairspring: 'flat_steel', bridge: 'full_traversing' }, 'bal_1'),
        createNodeInstance('case_silhouette', { x: 590, y: 290 }, { caseId: 'case_atelier_40', finish: 'rose_gold' }, 'case_1'),
        createNodeInstance('dial_and_hands', { x: 860, y: 290 }, { dialId: 'guilloche_silver', indexStyle: 'arabic', handShape: 'dauphine', handFinish: 'blued_steel', showSecondsHand: true }, 'dial_1'),
        createNodeInstance('watch_output', { x: 1410, y: 150 }, { label: 'CB-160R Five-Day Rose-Gold' }, 'out_1'),
      ],
      edges: [
        e('rotor_1', 'windOut', 'barrel_1', 'windIn'),
        e('barrel_1', 'torqueOut', 'gear_1', 'driveIn'),
        e('gear_1', 'driveOut', 'esc_1', 'trainIn'),
        e('esc_1', 'pulseOut', 'bal_1', 'impulseIn'),
        e('bal_1', 'timebaseOut', 'out_1', 'timebaseIn'),
        e('case_1', 'exteriorOut', 'out_1', 'caseIn'),
        e('dial_1', 'exteriorOut', 'out_1', 'dialIn'),
      ],
    }
  }

  if (caliberId === 'cb_ot4') {
    return {
      version: 1,
      templateId: mapped,
      nodes: [
        createNodeInstance('mainspring_barrel', { x: 40, y: 40 }, { count: 2, reserveHours: 60, barrelDiameterMm: 11.4, finish: 'rose_gold' }, 'barrel_1'),
        createNodeInstance('gear_stage', { x: 310, y: 30 }, { driverTeeth: 72, pinionTeeth: 12, material: 'rose_gold' }, 'gear_1'),
        createNodeInstance('mechanical_escapement', { x: 590, y: 30 }, { escapementType: 'lever_15t', bridgeColor: 'rose_gold' }, 'esc_1'),
        createNodeInstance('balance_hairspring', { x: 860, y: 30 }, { beatRateVph: 21600, hairspring: 'flat_steel', bridge: 'full_traversing' }, 'bal_1'),
        createNodeInstance('orbital_tourbillon_cage', { x: 1130, y: 30 }, { cagePeriodSec: 60, carrySatellites: true }, 'tourb_1'),
        createNodeInstance('case_silhouette', { x: 590, y: 290 }, { caseId: 'case_observatory_47', finish: 'rose_gold' }, 'case_1'),
        createNodeInstance('dial_and_hands', { x: 860, y: 290 }, { dialId: 'aventurine_cosmos', indexStyle: 'sterile', handShape: 'dauphine', handFinish: 'rose_gold', showSecondsHand: false }, 'dial_1'),
        createNodeInstance('watch_output', { x: 1410, y: 150 }, { label: 'CB-OT4 Orbital Tourbillon' }, 'out_1'),
      ],
      edges: [
        e('barrel_1', 'torqueOut', 'gear_1', 'driveIn'),
        e('gear_1', 'driveOut', 'esc_1', 'trainIn'),
        e('esc_1', 'pulseOut', 'bal_1', 'impulseIn'),
        e('bal_1', 'timebaseOut', 'tourb_1', 'timebaseIn'),
        e('tourb_1', 'timebaseOut', 'out_1', 'timebaseIn'),
        e('case_1', 'exteriorOut', 'out_1', 'caseIn'),
        e('dial_1', 'exteriorOut', 'out_1', 'dialIn'),
      ],
    }
  }

  return NODE_STARTER_TEMPLATES[0].create()
}
