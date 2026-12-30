/**
 * Pure Topological Node-Graph Compiler & Horology Rules Evaluator.
 *
 * Standing rules:
 * - Zero React imports, zero Three.js imports, zero `eval()` / dynamic code execution.
 * - Detects cycles (DFS), validates strict socket types, accumulates gear train ratios,
 *   computes per-stage RPMs, checks millimeter case-cavity compatibility, and produces
 *   a typed `CustomWatchBlueprint` + read-only declarative DSL/JSON blueprint text.
 */

import { autoArrangeGraph, createNodeInstance, NODE_CATALOG } from '../data/nodeTemplates'
import {
  CASE_CATALOG,
  CASE_FINISH_OPTIONS,
  DIAL_CATALOG,
  findCase,
  findDial,
  findHandShape,
  HAND_SHAPE_CATALOG,
  type CaseCatalogId,
  type CaseFinishId,
  type DialFinishId,
  type DialIndexStyle,
  type HandShapeId,
  type StrapCatalogId,
} from '../data/partsCatalog'
import type { BeatRateVph } from './kinematics'
import type { HandFinishId } from '../store/watchStore'
import type {
  ComputedGearStage,
  CustomWatchBlueprint,
  DiagnosticSeverity,
  GraphEvaluationResult,
  MovementRecipeSpec,
  NodeConfigMap,
  NodeDiagnostic,
  NodeGraphDocument,
  NodeKind,
  NodeSocketType,
  WatchEdge,
  WatchNode,
} from '../types/nodeGraph'

export function isPortCompatible(
  sourceType: NodeSocketType,
  targetPort: { socketType: NodeSocketType; accepts?: NodeSocketType[] },
): boolean {
  if (targetPort.accepts && targetPort.accepts.length > 0) {
    return targetPort.accepts.includes(sourceType)
  }
  return sourceType === targetPort.socketType
}

function elevateNodeStatus(
  map: Record<string, DiagnosticSeverity>,
  nodeId: string | undefined,
  severity: DiagnosticSeverity,
): void {
  if (!nodeId) return
  const cur = map[nodeId] ?? 'ok'
  if (cur === 'error' || severity === 'error') {
    map[nodeId] = 'error'
  } else if (cur === 'warning' || severity === 'warning') {
    map[nodeId] = 'warning'
  } else {
    map[nodeId] = 'ok'
  }
}

export function evaluateNodeGraph(doc: NodeGraphDocument): GraphEvaluationResult {
  const byId = new Map<string, WatchNode>(doc.nodes.map((n) => [n.id, n]))
  const diagnostics: NodeDiagnostic[] = []
  const brokenEdgeIds = new Set<string>()
  const nodeStatus: Record<string, DiagnosticSeverity> = {}
  for (const n of doc.nodes) nodeStatus[n.id] = 'ok'

  const pushDiag = (diag: NodeDiagnostic) => {
    diagnostics.push(diag)
    if (diag.edgeId) brokenEdgeIds.add(diag.edgeId)
    elevateNodeStatus(nodeStatus, diag.nodeId, diag.severity)
  }

  // 1. Socket-level type validation on every edge
  const adj = new Map<string, WatchEdge[]>()
  const inEdgesByNode = new Map<string, WatchEdge[]>()
  for (const edge of doc.edges) {
    const src = byId.get(edge.sourceNodeId)
    const dst = byId.get(edge.targetNodeId)
    if (!src || !dst) {
      brokenEdgeIds.add(edge.id)
      continue
    }

    const srcDef = NODE_CATALOG[src.kind]
    const dstDef = NODE_CATALOG[dst.kind]
    const srcPort = srcDef.outputs.find((p) => p.id === edge.sourcePortId)
    const dstPort = dstDef.inputs.find((p) => p.id === edge.targetPortId)

    if (!srcPort || !dstPort) {
      pushDiag({
        id: `missing_port_${edge.id}`,
        severity: 'error',
        nodeId: dst.id,
        edgeId: edge.id,
        title: 'Invalid Socket Link',
        detail: `${srcDef.title} port does not match ${dstDef.title}.`,
      })
      continue
    }

    if (!isPortCompatible(srcPort.socketType, dstPort)) {
      pushDiag({
        id: `socket_mismatch_${edge.id}`,
        severity: 'error',
        nodeId: dst.id,
        edgeId: edge.id,
        title: `Incompatible Socket Link (${srcDef.title} → ${dstDef.title})`,
        detail: `${srcPort.label} (${srcPort.socketType}) cannot drive ${dstPort.label} (${dstPort.socketType}).`,
        fixHint: `Reconnect ${dstDef.title} → ${dstPort.label} to a matching ${dstPort.socketType} output.`,
      })
      elevateNodeStatus(nodeStatus, src.id, 'error')
      continue
    }

    // Specific exterior slot guard on Watch Output
    if (dst.kind === 'watch_output' && dstPort.id === 'caseIn' && src.kind !== 'case_silhouette') {
      pushDiag({
        id: `case_slot_type_${edge.id}`,
        severity: 'error',
        nodeId: dst.id,
        edgeId: edge.id,
        title: 'Case Input Requires Case Silhouette',
        detail: `${srcDef.title} cannot be wired into Watch Output → Case.`,
      })
      continue
    }
    if (dst.kind === 'watch_output' && dstPort.id === 'dialIn' && src.kind !== 'dial_and_hands') {
      pushDiag({
        id: `dial_slot_type_${edge.id}`,
        severity: 'error',
        nodeId: dst.id,
        edgeId: edge.id,
        title: 'Dial Input Requires Dial & Hands',
        detail: `${srcDef.title} cannot be wired into Watch Output → Dial & Hands.`,
      })
      continue
    }

    const outList = adj.get(src.id) ?? []
    outList.push(edge)
    adj.set(src.id, outList)

    const inList = inEdgesByNode.get(dst.id) ?? []
    inList.push(edge)
    inEdgesByNode.set(dst.id, inList)
  }

  // 2. DFS Cycle Detection
  const visitState = new Map<string, 0 | 1 | 2>()
  const dfsCycle = (nodeId: string) => {
    visitState.set(nodeId, 1)
    const outEdges = adj.get(nodeId) ?? []
    for (const edge of outEdges) {
      const target = edge.targetNodeId
      const st = visitState.get(target) ?? 0
      if (st === 1) {
        pushDiag({
          id: `cycle_${edge.id}`,
          severity: 'error',
          nodeId: target,
          edgeId: edge.id,
          title: 'Circular Feedback Loop Detected',
          detail: 'Horological power and gear trains must flow strictly forward from source to regulator.',
          fixHint: 'Remove the backward wire forming a cycle.',
        })
      } else if (st === 0) {
        dfsCycle(target)
      }
    }
    visitState.set(nodeId, 2)
  }
  for (const n of doc.nodes) {
    if ((visitState.get(n.id) ?? 0) === 0) dfsCycle(n.id)
  }

  // 3. Locate Watch Output terminal
  const outputNode = doc.nodes.find(
    (n): n is WatchNode<'watch_output'> => n.kind === 'watch_output',
  )
  if (!outputNode) {
    pushDiag({
      id: 'missing_output_terminal',
      severity: 'error',
      title: 'Missing Watch Output Terminal',
      detail: 'Add a Watch Output terminal node to compile this watch recipe.',
    })
  }

  // Helper to get valid upstream edge into a specific target node + port
  const findIncomingEdge = (nodeId: string, portId: string): WatchEdge | undefined =>
    (inEdgesByNode.get(nodeId) ?? []).find(
      (edge) => edge.targetPortId === portId && !brokenEdgeIds.has(edge.id),
    )

  const traceUpstream = (
    startNodeId: string,
    startPortId: string,
  ): { chain: WatchNode[]; edgeIds: string[] } => {
    const chain: WatchNode[] = []
    const edgeIds: string[] = []
    const seen = new Set<string>()
    let curEdge = findIncomingEdge(startNodeId, startPortId)
    while (curEdge) {
      const src = byId.get(curEdge.sourceNodeId)
      if (!src || seen.has(src.id)) break
      seen.add(src.id)
      edgeIds.push(curEdge.id)
      chain.unshift(src) // upstream-most first

      if (src.kind === 'gear_stage') {
        curEdge = findIncomingEdge(src.id, 'driveIn')
      } else if (src.kind === 'mechanical_escapement' || src.kind === 'em_glide_regulator') {
        curEdge = findIncomingEdge(src.id, 'trainIn')
      } else if (src.kind === 'balance_hairspring') {
        curEdge = findIncomingEdge(src.id, 'impulseIn')
      } else if (src.kind === 'quartz_ic_stepper') {
        curEdge = findIncomingEdge(src.id, 'electricIn')
      } else if (src.kind === 'orbital_tourbillon_cage') {
        curEdge = findIncomingEdge(src.id, 'timebaseIn')
      } else if (src.kind === 'mainspring_barrel') {
        curEdge = findIncomingEdge(src.id, 'windIn')
      } else {
        curEdge = undefined
      }
    }
    return { chain, edgeIds }
  }

  const activeEdgeIds = new Set<string>()
  const timeTrace = outputNode
    ? traceUpstream(outputNode.id, 'timebaseIn')
    : { chain: [], edgeIds: [] }
  const chronoEdge = outputNode ? findIncomingEdge(outputNode.id, 'chronoIn') : undefined
  const caseEdge = outputNode ? findIncomingEdge(outputNode.id, 'caseIn') : undefined
  const dialEdge = outputNode ? findIncomingEdge(outputNode.id, 'dialIn') : undefined

  timeTrace.edgeIds.forEach((eid) => activeEdgeIds.add(eid))
  if (caseEdge) activeEdgeIds.add(caseEdge.id)
  if (dialEdge) activeEdgeIds.add(dialEdge.id)

  const caseNode = caseEdge ? (byId.get(caseEdge.sourceNodeId) as WatchNode<'case_silhouette'> | undefined) : undefined
  const dialNode = dialEdge ? (byId.get(dialEdge.sourceNodeId) as WatchNode<'dial_and_hands'> | undefined) : undefined
  const chronoNode = chronoEdge ? (byId.get(chronoEdge.sourceNodeId) as WatchNode<'hybrid_chrono_deck'> | undefined) : undefined

  if (!caseEdge) {
    pushDiag({
      id: 'missing_case_input',
      severity: 'error',
      nodeId: outputNode?.id,
      title: 'Missing Case Silhouette Connection',
      detail: 'Connect a Case Silhouette node into Watch Output → Case.',
      fixHint: 'Wire Case Silhouette → Exterior into Watch Output → Case.',
    })
  }
  if (!dialEdge) {
    pushDiag({
      id: 'missing_dial_input',
      severity: 'error',
      nodeId: outputNode?.id,
      title: 'Missing Dial & Hands Connection',
      detail: 'Connect a Dial & Hands node into Watch Output → Dial & Hands.',
      fixHint: 'Wire Dial & Hands → Exterior into Watch Output → Dial & Hands.',
    })
  }

  // Validate Hybrid Chrono Deck upstream inputs if attached
  let chronoHasElectric = false
  let chronoTrainStages: WatchNode<'gear_stage'>[] = []
  if (chronoNode && chronoEdge) {
    activeEdgeIds.add(chronoEdge.id)
    const chrBatEdge = findIncomingEdge(chronoNode.id, 'powerIn')
    const chrTrainTrace = traceUpstream(chronoNode.id, 'trainIn')
    if (chrBatEdge) {
      activeEdgeIds.add(chrBatEdge.id)
      const batNode = byId.get(chrBatEdge.sourceNodeId)
      if (batNode?.kind === 'coin_battery') chronoHasElectric = true
    } else {
      pushDiag({
        id: `chrono_missing_bat_${chronoNode.id}`,
        severity: 'error',
        nodeId: chronoNode.id,
        title: 'Hybrid Chrono Deck Missing 1.55V Power',
        detail: 'Wire a Coin Battery Cell into Hybrid Chrono Deck → 1.55V Power.',
      })
    }
    if (chrTrainTrace.chain.length > 0) {
      chrTrainTrace.edgeIds.forEach((eid) => activeEdgeIds.add(eid))
      chronoTrainStages = chrTrainTrace.chain.filter(
        (n): n is WatchNode<'gear_stage'> => n.kind === 'gear_stage',
      )
    } else {
      pushDiag({
        id: `chrono_missing_train_${chronoNode.id}`,
        severity: 'error',
        nodeId: chronoNode.id,
        title: 'Hybrid Chrono Deck Missing Gear Train',
        detail: 'Connect a Gear Stage node into Hybrid Chrono Deck → Chrono Train.',
      })
    }
  }

  // Analyze main Timebase upstream chain
  const chain = timeTrace.chain
  const rotorNode = chain.find((n): n is WatchNode<'winding_rotor'> => n.kind === 'winding_rotor')
  const barrelNode = chain.find((n): n is WatchNode<'mainspring_barrel'> => n.kind === 'mainspring_barrel')
  const batteryNode = chain.find((n): n is WatchNode<'coin_battery'> => n.kind === 'coin_battery')
  const escapementNode = chain.find(
    (n): n is WatchNode<'mechanical_escapement'> => n.kind === 'mechanical_escapement',
  )
  const balanceNode = chain.find(
    (n): n is WatchNode<'balance_hairspring'> => n.kind === 'balance_hairspring',
  )
  const emGlideNode = chain.find(
    (n): n is WatchNode<'em_glide_regulator'> => n.kind === 'em_glide_regulator',
  )
  const quartzNode = chain.find(
    (n): n is WatchNode<'quartz_ic_stepper'> => n.kind === 'quartz_ic_stepper',
  )
  const tourbNode = chain.find(
    (n): n is WatchNode<'orbital_tourbillon_cage'> => n.kind === 'orbital_tourbillon_cage',
  )
  const timeGearStages = chain.filter(
    (n): n is WatchNode<'gear_stage'> => n.kind === 'gear_stage',
  )

  const allGearStageNodes =
    timeGearStages.length > 0 ? timeGearStages : chronoTrainStages

  // Also check if graph has loose Coin Battery wired improperly into EM-Glide or Mechanical chain
  for (const edge of doc.edges) {
    const src = byId.get(edge.sourceNodeId)
    const dst = byId.get(edge.targetNodeId)
    if (!src || !dst) continue
    if (src.kind === 'coin_battery' && dst.kind === 'em_glide_regulator') {
      pushDiag({
        id: `em_battery_warn_${edge.id}`,
        severity: 'warning',
        nodeId: dst.id,
        edgeId: edge.id,
        title: 'EM-Glide Paired With Coin Battery',
        detail:
          'Triple-Mode EM-Glide harvests energy from a Mainspring Barrel + Gear Train (~25 nW induced current) without any battery.',
      })
    }
  }

  // Regulator presence & structural pairing rules
  if (chain.length === 0) {
    pushDiag({
      id: 'missing_timebase',
      severity: 'error',
      nodeId: outputNode?.id,
      title: 'No Timebase Connected to Watch Output',
      detail: 'Connect Balance & Hairspring, EM-Glide Regulator, or Quartz IC & Stepper into Timebase.',
      fixHint: 'Trace Power → Gear Train / Regulator → Watch Output → Timebase.',
    })
  } else {
    const hasRegulator = Boolean(balanceNode || emGlideNode || quartzNode)
    if (!hasRegulator) {
      pushDiag({
        id: 'missing_regulator',
        severity: 'error',
        nodeId: chain[chain.length - 1]?.id ?? outputNode?.id,
        title: 'Incomplete Timebase Chain (Missing Regulator)',
        detail: 'Add Balance & Hairspring (after Escapement), EM-Glide Regulator, or Quartz IC & Stepper.',
      })
    }

    if (emGlideNode) {
      if (!barrelNode) {
        pushDiag({
          id: `em_no_barrel_${emGlideNode.id}`,
          severity: 'error',
          nodeId: emGlideNode.id,
          title: 'EM-Glide Missing Mainspring Barrel',
          detail: 'EM-Glide Regulator requires a Mainspring Barrel driving at least one Gear Stage.',
        })
      }
      if (batteryNode) {
        pushDiag({
          id: `em_battery_chain_${emGlideNode.id}`,
          severity: 'warning',
          nodeId: emGlideNode.id,
          title: 'EM-Glide Paired With Coin Battery',
          detail: 'True EM-Glide is battery-free; swap Coin Battery for Mainspring Barrel.',
        })
      }
    } else if (balanceNode || escapementNode) {
      if (escapementNode && !balanceNode) {
        pushDiag({
          id: `esc_no_balance_${escapementNode.id}`,
          severity: 'error',
          nodeId: escapementNode.id,
          title: 'Escapement Requires Balance & Hairspring',
          detail: 'Connect Mechanical Escapement → Impulse Out into Balance & Hairspring.',
        })
      }
      if (balanceNode && !escapementNode) {
        pushDiag({
          id: `bal_no_esc_${balanceNode.id}`,
          severity: 'error',
          nodeId: balanceNode.id,
          title: 'Balance Wheel Missing Escapement',
          detail: 'Mechanical Balance & Hairspring must be pulsed by a Mechanical Escapement.',
        })
      }
      if (!barrelNode) {
        pushDiag({
          id: `mech_no_barrel_${(escapementNode ?? balanceNode)?.id ?? 'reg'}`,
          severity: 'error',
          nodeId: (escapementNode ?? balanceNode)?.id,
          title: 'Missing Mechanical Power Source',
          detail: 'Connect a Mainspring Barrel upstream of your Gear Train & Escapement.',
        })
      }
      if (timeGearStages.length === 0) {
        pushDiag({
          id: `mech_no_gears_${(escapementNode ?? balanceNode)?.id ?? 'reg'}`,
          severity: 'error',
          nodeId: (escapementNode ?? balanceNode)?.id,
          title: 'Missing Gear Stage in Going Train',
          detail: 'Insert at least one Gear Stage between Mainspring Barrel and Mechanical Escapement.',
        })
      }
    } else if (quartzNode) {
      if (!batteryNode) {
        pushDiag({
          id: `qtz_no_bat_${quartzNode.id}`,
          severity: 'error',
          nodeId: quartzNode.id,
          title: 'Quartz Stepper Missing Coin Battery Cell',
          detail: 'Wire a 1.55V Coin Battery Cell into Quartz IC & Stepper → Cell Input.',
        })
      }
    }
  }

  // Barrel auto-wind advisory warning (manual-wind notice)
  if (barrelNode && !rotorNode && !tourbNode) {
    pushDiag({
      id: `manual_barrel_${barrelNode.id}`,
      severity: 'warning',
      nodeId: barrelNode.id,
      title: 'Manual-Wind Barrel Only (No Winding Rotor)',
      detail: 'Mainspring Barrel has no Winding Rotor wired to Auto Wind — requires manual crown winding.',
      fixHint: 'Connect a Winding Rotor node to Mainspring Barrel → Auto Wind for automatic winding.',
    })
  }

  // Compute Gear Train Reduction Ratios & per-stage RPM
  const reserveHours = barrelNode ? barrelNode.config.reserveHours : 0
  const barrelRph = barrelNode ? 6.8 / Math.max(20, reserveHours) : 0.166
  const baseBarrelRpm = barrelRph / 60

  let cumulativeRatio = 1
  const computedStages: ComputedGearStage[] = allGearStageNodes.map((gNode, idx) => {
    const driver = Math.max(12, gNode.config.driverTeeth)
    const pinion = Math.max(4, gNode.config.pinionTeeth)
    const stageRatio = Number((driver / pinion).toFixed(3))
    cumulativeRatio *= stageRatio
    const rpmAt1x = Number(
      ((barrelNode ? baseBarrelRpm : 0.0166) * cumulativeRatio).toFixed(4),
    )
    return {
      nodeId: gNode.id,
      index: idx,
      driverTeeth: driver,
      pinionTeeth: pinion,
      stageRatio,
      cumulativeRatio: Number(cumulativeRatio.toFixed(2)),
      rpmAt1x,
      material: gNode.config.material,
    }
  })

  // Gear ratio usability check (< 0.1x or > 100x target 48:1 nominal reduction)
  if ((barrelNode || emGlideNode || escapementNode) && allGearStageNodes.length > 0) {
    const nominalTarget = 48
    const ratioFactor = cumulativeRatio / nominalTarget
    if (ratioFactor < 0.1 || ratioFactor > 100) {
      const targetStage = allGearStageNodes[allGearStageNodes.length - 1]
      pushDiag({
        id: `gear_ratio_bounds_${targetStage.id}`,
        severity: 'warning',
        nodeId: targetStage.id,
        title:
          ratioFactor < 0.1
            ? 'Gear Train Reduction Too Slow (< 0.1× Target)'
            : 'Gear Train Reduction Excessive (> 100× Target)',
        detail: `Accumulated ratio ${cumulativeRatio.toFixed(1)}:1 falls outside usable 4.8:1–4,800:1 horological band.`,
        fixHint: 'Adjust Driver/Pinion teeth or chain 1–3 balanced Gear Stages.',
      })
    }
  }

  // Determine engineType & timing parameters
  const hasChrono = Boolean(chronoNode && chronoHasElectric && chronoTrainStages.length > 0)
  const engineType = emGlideNode
    ? 'spring_drive'
    : quartzNode && (hasChrono || quartzNode.config.stepMode === '5bps_chrono')
      ? 'meca_quartz'
      : quartzNode
        ? 'quartz'
        : 'mechanical'

  const beatRateVph: BeatRateVph | 18000 | 3600 =
    engineType === 'quartz'
      ? 3600
      : engineType === 'meca_quartz'
        ? 18000
        : engineType === 'spring_drive'
          ? 28800
          : balanceNode?.config.beatRateVph ?? 21600

  const frequencyHz =
    engineType === 'quartz'
      ? 1
      : engineType === 'meca_quartz'
        ? 5
        : engineType === 'spring_drive'
          ? 8
          : beatRateVph / 7200

  const beatsPerSecond =
    engineType === 'quartz'
      ? 1
      : engineType === 'meca_quartz'
        ? 5
        : engineType === 'spring_drive'
          ? 0
          : beatRateVph / 3600

  // Resolve exterior choices (fallback safely for previewSpec if unconnected)
  const caseCfg: NodeConfigMap['case_silhouette'] = caseNode?.config ?? {
    caseId: 'case_field_40',
    finish: 'silver_brushed',
  }
  const dialCfg: NodeConfigMap['dial_and_hands'] = dialNode?.config ?? {
    dialId: 'sunburst_blue',
    indexStyle: 'baton',
    handShape: 'sword',
    handFinish: 'rhodium_lume',
    showSecondsHand: true,
  }

  const caseMeta = findCase(caseCfg.caseId)
  const dialMeta = findDial(dialCfg.dialId)
  const handMeta = findHandShape(dialCfg.handShape)

  // Estimate physical envelope from connected nodes
  const isPureQuartz = engineType === 'quartz'
  const barrelCount: 0 | 1 | 2 = barrelNode ? barrelNode.config.count : 0
  const stageCount = allGearStageNodes.length
  const hasTourb = Boolean(tourbNode)
  const hasRotor = Boolean(rotorNode)

  const estimatedDiameterMm = Number(
    (
      (isPureQuartz && !hasChrono
        ? 24.0
        : barrelCount === 2
          ? 29.4
          : 26.8 + (barrelNode ? Math.max(0, barrelNode.config.barrelDiameterMm - 10.6) * 0.6 : 0)) +
      Math.max(0, stageCount - 2) * 0.5 +
      (hasTourb ? 4.8 : 0)
    ).toFixed(1),
  )

  const estimatedHeightMm = Number(
    (
      (isPureQuartz ? 2.4 : 3.2) +
      (barrelNode ? (barrelCount === 2 ? 0.85 : 0.65) : 0) +
      (hasRotor ? (rotorNode?.config.style === 'offcenter_guilloche' ? 0.75 : 1.15) : 0) +
      (balanceNode?.config.bridge === 'full_traversing' ? 0.35 : 0.25) +
      (hasTourb ? 4.2 : 0) +
      (hasChrono ? 1.85 : 0)
    ).toFixed(2),
  )

  const estimatedTotalParts =
    28 +
    stageCount * 14 +
    (barrelCount * 18) +
    (hasRotor ? 24 : 0) +
    (escapementNode ? 16 : 0) +
    (balanceNode ? 22 : 0) +
    (emGlideNode ? 26 : 0) +
    (quartzNode ? 18 : 0) +
    (hasChrono ? 46 : 0) +
    (hasTourb ? 54 : 0)

  // Case cavity & stack compatibility checks (reusing compatibility.ts rules)
  if (caseNode) {
    if (caseMeta.shape === 'rectangular') {
      const cW = caseMeta.cavityWidthMm ?? 21.2
      if (!isPureQuartz || hasTourb || barrelCount > 0) {
        pushDiag({
          id: `rect_fit_${caseNode.id}`,
          severity: 'error',
          nodeId: caseNode.id,
          title: 'Movement Exceeds Rectangular Cavity',
          detail: `Round mechanical/hybrid architecture (Ø ${estimatedDiameterMm} mm) exceeds ${caseMeta.name} inner width (${cW} mm).`,
          fixHint: 'Select a Round 36–47 mm Case Silhouette or build a pure Quartz IC circuit.',
        })
      } else if (caseMeta.id === 'case_rect_25' && dialCfg.showSecondsHand) {
        pushDiag({
          id: `rect_sec_warn_${dialNode?.id ?? caseNode.id}`,
          severity: 'warning',
          nodeId: dialNode?.id ?? caseNode.id,
          title: '3-Hand Seconds Enabled on Brancard 25.5',
          detail: 'Classic slim Brancard 25.5 uses a 2-hand dress layout without center seconds pinion.',
          fixHint: 'Toggle Seconds Hand off on Dial & Hands or switch to Brancard 28 / Round case.',
        })
      }
    } else {
      const cDia = caseMeta.cavityDiameterMm ?? 28.4
      if (estimatedDiameterMm + 0.5 > cDia) {
        pushDiag({
          id: `case_dia_${caseNode.id}`,
          severity: 'error',
          nodeId: caseNode.id,
          title: 'Compiled Movement Exceeds Case Cavity Ø',
          detail: `Estimated calibre Ø ${estimatedDiameterMm} mm exceeds ${caseMeta.name} cavity Ø ${cDia} mm.`,
          fixHint: 'Choose a larger Case Silhouette (Round 40 / Wave 41 / Dome 47) or remove Orbital Tourbillon / Twin Barrel.',
        })
      }
    }

    const handStackClearance = isPureQuartz && !dialCfg.showSecondsHand ? 0.9 : 1.5
    const totalStackMm = Number((estimatedHeightMm + 0.4 + handStackClearance).toFixed(2))
    if (totalStackMm > caseMeta.innerHeightMm) {
      pushDiag({
        id: `case_stack_${caseNode.id}`,
        severity: 'error',
        nodeId: caseNode.id,
        title: 'Vertical Stack Exceeds Case Inner Height',
        detail: `Stack ${totalStackMm} mm (calibre ${estimatedHeightMm} mm + dial/hands) exceeds ${caseMeta.name} inner height ${caseMeta.innerHeightMm} mm.`,
        fixHint: 'Pick a deeper case (Field 40 / Diver 41 / Dome 47) or remove high components.',
      })
    }

    if (dialNode) {
      const maxHandLen = Math.max(handMeta.hourLengthMm, handMeta.minuteLengthMm)
      if (maxHandLen > caseMeta.rehautInnerRadiusMm + 0.2) {
        pushDiag({
          id: `hand_reach_${dialNode.id}`,
          severity: 'warning',
          nodeId: dialNode.id,
          title: 'Hands Reach Inner Rehaut Wall',
          detail: `${handMeta.name} (${maxHandLen} mm) exceeds ${caseMeta.name} half-aperture (${caseMeta.rehautInnerRadiusMm} mm). Switch to Dress Dauphine hands.`,
        })
      }
      if (!dialMeta.supportedShapes.includes(caseMeta.shape)) {
        pushDiag({
          id: `dial_shape_${dialNode.id}`,
          severity: 'warning',
          nodeId: dialNode.id,
          title: 'Dial Aperture Shape Mismatch',
          detail: `${dialMeta.name} is designed for ${dialMeta.supportedShapes.join('/')} cases.`,
        })
      }
    }
  }

  const hasErrors = diagnostics.some((d) => d.severity === 'error')
  const hasWarnings = diagnostics.some((d) => d.severity === 'warning')
  const status: GraphEvaluationResult['status'] = hasErrors
    ? 'error'
    : hasWarnings
      ? 'warning'
      : 'valid'

  const calculatedBeatLabel =
    engineType === 'spring_drive'
      ? `0 dB EM-Glide (${emGlideNode?.config.glideSpeedRps ?? 8} rps)`
      : engineType === 'meca_quartz'
        ? '1 Hz + 5 bps Chrono'
        : engineType === 'quartz'
          ? '32,768 Hz → 1 Hz'
          : `${beatRateVph.toLocaleString()} vph (${frequencyHz.toFixed(frequencyHz % 1 === 0 ? 0 : 1)} Hz)`

  const generatedCode = buildBlueprintCodeText({
    label: outputNode?.config.label || 'Custom CB Build',
    status,
    engineType,
    beatRateVph,
    calculatedBeatLabel,
    reserveHours: barrelNode ? barrelNode.config.reserveHours : batteryNode ? batteryNode.config.lifeYears * 8760 : 0,
    batteryLifeYears: batteryNode ? batteryNode.config.lifeYears : null,
    barrelCount,
    rotorStyle: rotorNode?.config.style ?? null,
    reversingType: rotorNode?.config.reversingType ?? null,
    escapementType: escapementNode?.config.escapementType ?? null,
    hairspringType: balanceNode?.config.hairspring ?? null,
    hasTourb,
    hasChrono,
    stages: computedStages,
    caseName: caseMeta.name,
    dialName: dialMeta.name,
    estimatedDiameterMm,
    estimatedHeightMm,
    estimatedTotalParts,
  })

  const strapId: StrapCatalogId =
    caseMeta.lugWidthMm === 19
      ? 'strap_espresso_19'
      : caseMeta.lugWidthMm === 22
        ? 'strap_observatory_22'
        : 'strap_black_leather'

  // Gather nodes participating in any valid graph edge so partial/in-progress graphs preview connected hardware
  const validConnectedNodeIds = new Set<string>(chain.map((n) => n.id))
  for (const edge of doc.edges) {
    if (!brokenEdgeIds.has(edge.id) && byId.has(edge.sourceNodeId) && byId.has(edge.targetNodeId)) {
      validConnectedNodeIds.add(edge.sourceNodeId)
      validConnectedNodeIds.add(edge.targetNodeId)
    }
  }
  const connectedNodesList = Array.from(validConnectedNodeIds)
    .map((id) => byId.get(id))
    .filter((n): n is WatchNode => Boolean(n))
  const pickConnected = <K extends NodeKind>(kind: K): WatchNode<K> | undefined =>
    (chain.find((n) => n.kind === kind) ??
      connectedNodesList.find((n) => n.kind === kind)) as WatchNode<K> | undefined

  const effRotor = rotorNode ?? pickConnected('winding_rotor')
  const effBarrel = barrelNode ?? pickConnected('mainspring_barrel')
  const effBattery =
    batteryNode ??
    (chronoNode && chronoHasElectric
      ? (byId.get(
          findIncomingEdge(chronoNode.id, 'powerIn')?.sourceNodeId ?? '',
        ) as WatchNode<'coin_battery'> | undefined)
      : undefined) ??
    pickConnected('coin_battery')
  const effEscapement = escapementNode ?? pickConnected('mechanical_escapement')
  const effBalance = balanceNode ?? pickConnected('balance_hairspring')
  const effEmGlide = emGlideNode ?? pickConnected('em_glide_regulator')
  const effQuartz = quartzNode ?? pickConnected('quartz_ic_stepper')
  const effTourb = tourbNode ?? pickConnected('orbital_tourbillon_cage')
  const effChrono = chronoNode ?? pickConnected('hybrid_chrono_deck')
  const effCase = caseNode ?? pickConnected('case_silhouette')
  const effDial = dialNode ?? pickConnected('dial_and_hands')

  const connectedNodeKinds = Array.from(
    new Set(connectedNodesList.map((n) => n.kind)),
  ).sort() as NodeKind[]

  const effectiveStageNodes =
    allGearStageNodes.length > 0
      ? allGearStageNodes
      : connectedNodesList.filter((n): n is WatchNode<'gear_stage'> => n.kind === 'gear_stage')

  const effectiveStages: ComputedGearStage[] =
    computedStages.length > 0
      ? computedStages
      : effectiveStageNodes.map((gNode, idx) => {
          const driver = Math.max(12, gNode.config.driverTeeth)
          const pinion = Math.max(4, gNode.config.pinionTeeth)
          const stageRatio = Number((driver / pinion).toFixed(3))
          return {
            nodeId: gNode.id,
            index: idx,
            driverTeeth: driver,
            pinionTeeth: pinion,
            stageRatio,
            cumulativeRatio: Number(stageRatio.toFixed(2)),
            rpmAt1x: Number((0.166 * stageRatio).toFixed(4)),
            material: gNode.config.material,
          }
        })

  const previewEngineType = effEmGlide
    ? 'spring_drive'
    : effQuartz && (effChrono || effQuartz.config.stepMode === '5bps_chrono')
      ? 'meca_quartz'
      : effQuartz || (effBattery && !effBarrel)
        ? 'quartz'
        : 'mechanical'

  const effCaseCfg: NodeConfigMap['case_silhouette'] = effCase?.config ?? caseCfg
  const effDialCfg: NodeConfigMap['dial_and_hands'] = effDial?.config ?? dialCfg
  const effBarrelCount: 0 | 1 | 2 = effBarrel ? effBarrel.config.count : 0
  const effHasRotor = Boolean(effRotor)
  const effHasChrono = Boolean(effChrono)

  const previewSpec: CustomWatchBlueprint = {
    id: `cb_node_${doc.templateId || 'custom'}`,
    name: outputNode?.config.label || 'Custom Node Calibre',
    sourceTemplateId: doc.templateId,
    engineType: previewEngineType,
    isMechanical: previewEngineType === 'mechanical' || previewEngineType === 'spring_drive',
    isQuartz: previewEngineType === 'quartz',
    isMecaQuartz: previewEngineType === 'meca_quartz',
    isHybridChrono: previewEngineType === 'meca_quartz' || effHasChrono,
    isSpringDrive: previewEngineType === 'spring_drive',
    isEMGlide: previewEngineType === 'spring_drive',
    hasBattery: Boolean(effBattery),
    hasQuartzIC: Boolean(effQuartz),
    hasCoilStator: Boolean(effQuartz || effEmGlide || effChrono),
    batteryLifeYr: effBattery ? effBattery.config.lifeYears : null,
    stepMode: effQuartz?.config.stepMode ?? null,
    hasBarrel: effBarrelCount > 0,
    hasRotor: effHasRotor,
    hasEscapement: Boolean(effEscapement),
    hasBalance: Boolean(effBalance),
    connectedNodeKinds,
    windingType:
      previewEngineType === 'quartz' || previewEngineType === 'meca_quartz'
        ? 'quartz'
        : effHasRotor
          ? 'automatic'
          : 'manual',
    rotorStyle: effRotor?.config.style ?? null,
    reversingType: effRotor?.config.reversingType ?? null,
    barrelCount: effBarrelCount,
    barrelDiameterMm: effBarrel?.config.barrelDiameterMm ?? 10.6,
    barrelFinish: effBarrel?.config.finish ?? 'steel',
    powerReserveHours:
      previewEngineType === 'quartz' || previewEngineType === 'meca_quartz'
        ? (effBattery?.config.lifeYears ?? 3) * 8760
        : (effBarrel?.config.reserveHours ?? reserveHours) || 41,
    batteryLifeYears: effBattery ? effBattery.config.lifeYears : null,
    escapementType: effEscapement?.config.escapementType ?? null,
    bridgeColor: effEscapement?.config.bridgeColor ?? 'rhodium',
    hairspringType: effBalance?.config.hairspring ?? null,
    balanceBridgeType: effBalance?.config.bridge ?? null,
    hasTourbillon: Boolean(effTourb),
    tourbillonPeriodSec: effTourb?.config.cagePeriodSec ?? null,
    tourbillonSatellites: Boolean(effTourb?.config.carrySatellites),
    hasChrono: effHasChrono,
    chronoSubCounters: effChrono?.config.subCounters ?? 3,
    quartzStepMode: effQuartz?.config.stepMode ?? null,
    isSilentGlide: previewEngineType === 'spring_drive',
    glideRps: effEmGlide?.config.glideSpeedRps ?? 8,
    beatRateVph,
    frequencyHz,
    beatsPerSecond,
    liftAngleDeg: 52,
    toleranceSecPerDay:
      previewEngineType === 'spring_drive'
        ? { min: -1, max: 1 }
        : effBalance?.config.hairspring === 'black_silicon' || effBalance?.config.hairspring === 'blue_overcoil'
          ? { min: -2, max: 4 }
          : { min: -15, max: 25 },
    totalReductionRatio: Number(cumulativeRatio.toFixed(2)),
    stages: effectiveStages,
    estimatedDiameterMm:
      previewEngineType === 'quartz' && !effHasChrono
        ? 24.0
        : estimatedDiameterMm,
    estimatedHeightMm,
    estimatedTotalParts,
    caseId: effCaseCfg.caseId,
    caseFinish: effCaseCfg.finish,
    dialId: effDialCfg.dialId,
    indexStyle: effDialCfg.indexStyle,
    handShape: effDialCfg.handShape,
    handFinish: effDialCfg.handFinish,
    handPostFamily: previewEngineType === 'quartz' ? 'quartz' : 'cb_std',
    showSecondsHand: effDialCfg.showSecondsHand,
    strapId,
    generatedCode,
  }

  return {
    status,
    blueprint: status === 'error' ? null : previewSpec,
    previewSpec,
    generatedCode,
    diagnostics,
    activeEdgeIds: Array.from(activeEdgeIds),
    brokenEdgeIds: Array.from(brokenEdgeIds),
    nodeStatus,
    computedStages,
    metrics: {
      estimatedTotalParts,
      estimatedThicknessMm: estimatedHeightMm,
      estimatedDiameterMm,
      calculatedBeatLabel,
      totalGearRatioLabel:
        computedStages.length > 0 ? `${cumulativeRatio.toFixed(1)}:1` : 'Direct Drive',
    },
  }
}

function buildBlueprintCodeText(opts: {
  label: string
  status: string
  engineType: string
  beatRateVph: number
  calculatedBeatLabel: string
  reserveHours: number
  batteryLifeYears: number | null
  barrelCount: number
  rotorStyle: string | null
  reversingType: string | null
  escapementType: string | null
  hairspringType: string | null
  hasTourb: boolean
  hasChrono: boolean
  stages: ComputedGearStage[]
  caseName: string
  dialName: string
  estimatedDiameterMm: number
  estimatedHeightMm: number
  estimatedTotalParts: number
}): string {
  const recipe = {
    schema: 'CalibreBench.Blueprint.v1',
    name: opts.label,
    compileStatus: opts.status,
    architecture: {
      engineType: opts.engineType,
      timebase: opts.calculatedBeatLabel,
      beatRateVph: opts.beatRateVph,
      barrelCount: opts.barrelCount,
      reserveHours: opts.batteryLifeYears ? undefined : opts.reserveHours,
      batteryLifeYears: opts.batteryLifeYears ?? undefined,
      rotor: opts.rotorStyle
        ? { style: opts.rotorStyle, reversing: opts.reversingType }
        : 'manual_or_none',
      gearStages: opts.stages.map((s) => ({
        stage: s.index + 1,
        mesh: `${s.driverTeeth}T → ${s.pinionTeeth}L`,
        ratio: `${s.stageRatio}:1`,
        cumulative: `${s.cumulativeRatio}:1`,
        rpmAt1x: s.rpmAt1x,
      })),
      escapement: opts.escapementType,
      hairspring: opts.hairspringType,
      orbitalTourbillon: opts.hasTourb,
      hybridChrono: opts.hasChrono,
    },
    envelope: {
      diameterMm: opts.estimatedDiameterMm,
      heightMm: opts.estimatedHeightMm,
      estimatedParts: opts.estimatedTotalParts,
    },
    exterior: {
      case: opts.caseName,
      dial: opts.dialName,
    },
  }
  return JSON.stringify(recipe, null, 2)
}

const VALID_CASE_IDS = new Set(CASE_CATALOG.map((c) => c.id))
const VALID_CASE_FINISHES = new Set(CASE_FINISH_OPTIONS.map((f) => f.id))
const VALID_DIAL_IDS = new Set(DIAL_CATALOG.map((d) => d.id))
const VALID_INDEX_STYLES = new Set<DialIndexStyle>(['baton', 'roman', 'arabic', 'sterile'])
const VALID_HAND_SHAPES = new Set(HAND_SHAPE_CATALOG.map((h) => h.id))
const VALID_HAND_FINISHES = new Set<HandFinishId>([
  'rhodium_lume',
  'blued_steel',
  'gilt_gold',
  'coral_tip',
  'rose_gold',
  'obsidian_lume',
])
const VALID_BEAT_RATES = new Set([18000, 21600, 25200, 28800])

/**
 * Extracts a concise, bidirectional `MovementRecipeSpec` directly from a live `NodeGraphDocument`.
 */
export function extractMovementRecipeSpec(doc: NodeGraphDocument): MovementRecipeSpec {
  const byKind = <K extends NodeKind>(k: K) =>
    doc.nodes.filter((n): n is WatchNode<K> => n.kind === k)

  const outNode = byKind('watch_output')[0]
  const rotorNode = byKind('winding_rotor')[0]
  const barrelNode = byKind('mainspring_barrel')[0]
  const batteryNode = byKind('coin_battery')[0]
  const gearNodes = byKind('gear_stage')
  const chronoNode = byKind('hybrid_chrono_deck')[0]
  const escNode = byKind('mechanical_escapement')[0]
  const balNode = byKind('balance_hairspring')[0]
  const tourbNode = byKind('orbital_tourbillon_cage')[0]
  const emNode = byKind('em_glide_regulator')[0]
  const qtzNode = byKind('quartz_ic_stepper')[0]
  const caseNode = byKind('case_silhouette')[0]
  const dialNode = byKind('dial_and_hands')[0]

  const isQuartz = Boolean(qtzNode || (batteryNode && !barrelNode))
  const isEMGlide = Boolean(emNode)

  const power: MovementRecipeSpec['power'] = isQuartz
    ? {
        kind: 'battery',
        chemistry: batteryNode?.config.chemistry ?? 'silver_oxide',
        lifeYears: batteryNode?.config.lifeYears === 3 ? 3 : 5,
      }
    : {
        kind: 'mainspring',
        count: barrelNode?.config.count ?? 1,
        reserveHours: barrelNode?.config.reserveHours ?? 41,
        barrelDiameterMm: barrelNode?.config.barrelDiameterMm ?? 10.8,
        finish: barrelNode?.config.finish ?? 'steel',
      }

  const regulator: MovementRecipeSpec['regulator'] = isEMGlide
    ? {
        kind: 'em_glide',
        brakeMode: emNode?.config.brakeMode ?? 'silent_0db',
        glideSpeedRps: emNode?.config.glideSpeedRps ?? 8,
      }
    : isQuartz
      ? {
          kind: 'quartz_ic',
          crystalHz: qtzNode?.config.crystalHz ?? 32768,
          stepMode: qtzNode?.config.stepMode ?? (chronoNode ? '5bps_chrono' : '1hz_deadbeat'),
        }
      : {
          kind: 'mechanical',
          escapementType: escNode?.config.escapementType ?? 'lever_15t',
          bridgeColor: escNode?.config.bridgeColor ?? 'rhodium',
          beatRateVph: balNode?.config.beatRateVph ?? 21600,
          hairspring: balNode?.config.hairspring ?? 'flat_steel',
          balanceBridge: balNode?.config.bridge ?? 'single_cock',
          tourbillon: tourbNode
            ? {
                cagePeriodSec: tourbNode.config.cagePeriodSec,
                satellites: tourbNode.config.carrySatellites,
              }
            : null,
        }

  return {
    version: 1,
    name: outNode?.config.label ?? 'Custom CB Build',
    template: doc.templateId || 'custom',
    winding: isQuartz
      ? null
      : rotorNode
        ? {
            type: 'automatic',
            rotorStyle: rotorNode.config.style,
            reversingType: rotorNode.config.reversingType,
          }
        : { type: 'manual' },
    power,
    gearStages: gearNodes.map((g) => ({
      driverTeeth: g.config.driverTeeth,
      pinionTeeth: g.config.pinionTeeth,
      material: g.config.material,
    })),
    chronoDeck: chronoNode
      ? {
          pushers: chronoNode.config.pushers,
          subCounters: chronoNode.config.subCounters,
        }
      : null,
    regulator,
    case: {
      caseId: caseNode?.config.caseId ?? 'case_field_40',
      finish: caseNode?.config.finish ?? 'silver_brushed',
    },
    dialHands: {
      dialId: dialNode?.config.dialId ?? 'sunburst_blue',
      indexStyle: dialNode?.config.indexStyle ?? 'baton',
      handShape: dialNode?.config.handShape ?? 'sword',
      handFinish: dialNode?.config.handFinish ?? 'rhodium_lume',
      showSecondsHand: dialNode?.config.showSecondsHand ?? true,
    },
  }
}

export function serializeMovementRecipeCode(doc: NodeGraphDocument): string {
  return JSON.stringify(extractMovementRecipeSpec(doc), null, 2)
}

/**
 * Validates raw parsed JSON into a strongly typed `MovementRecipeSpec` with pinpointed field diagnostics.
 */
export function validateMovementRecipeSpec(raw: unknown): {
  spec: MovementRecipeSpec | null
  diagnostics: NodeDiagnostic[]
} {
  const diags: NodeDiagnostic[] = []
  const err = (field: string, detail: string) => {
    diags.push({
      id: `recipe_${field}_${diags.length}`,
      severity: 'error',
      title: field,
      detail: `${field}: ${detail}`,
    })
  }

  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    err('root', 'Expected a JSON MovementRecipeSpec object.')
    return { spec: null, diagnostics: diags }
  }
  const obj = raw as Record<string, unknown>

  const name =
    typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim().slice(0, 48) : 'Custom CB Build'
  const template =
    typeof obj.template === 'string' && obj.template.trim() ? obj.template.trim() : 'custom_code'

  // Validate Power
  let power: MovementRecipeSpec['power'] = {
    kind: 'mainspring',
    count: 1,
    reserveHours: 41,
    barrelDiameterMm: 10.8,
    finish: 'steel',
  }
  if (!obj.power || typeof obj.power !== 'object') {
    err('power', 'Missing required "power" block ("mainspring" or "battery").')
  } else {
    const p = obj.power as Record<string, unknown>
    if (p.kind === 'battery') {
      const life = p.lifeYears
      if (life !== 3 && life !== 5) {
        err('power.lifeYears', `${String(life)} invalid — expected 3 or 5 years.`)
      }
      power = {
        kind: 'battery',
        chemistry: 'silver_oxide',
        lifeYears: life === 3 ? 3 : 5,
      }
    } else if (p.kind === 'mainspring') {
      const count = p.count
      const res = Number(p.reserveHours)
      const dia = Number(p.barrelDiameterMm)
      const fin = p.finish
      if (count !== 1 && count !== 2) {
        err('power.count', `${String(count)} invalid — expected 1 or 2 barrels.`)
      }
      if (!Number.isFinite(res) || res < 24 || res > 200) {
        err('power.reserveHours', `${String(p.reserveHours)} out of valid range (24–200 h).`)
      }
      if (!Number.isFinite(dia) || dia < 8.0 || dia > 15.0) {
        err('power.barrelDiameterMm', `${String(p.barrelDiameterMm)} out of valid range (8.0–15.0 mm).`)
      }
      if (fin !== 'steel' && fin !== 'rose_gold' && fin !== 'brass') {
        err('power.finish', `"${String(fin)}" invalid — expected "steel", "rose_gold", or "brass".`)
      }
      power = {
        kind: 'mainspring',
        count: count === 2 ? 2 : 1,
        reserveHours: Number.isFinite(res) ? res : 41,
        barrelDiameterMm: Number.isFinite(dia) ? dia : 10.8,
        finish: fin === 'rose_gold' ? 'rose_gold' : fin === 'brass' ? 'brass' : 'steel',
      }
    } else {
      err('power.kind', `"${String(p.kind)}" invalid — expected "mainspring" or "battery".`)
    }
  }

  // Validate Gear Stages
  const gearStages: MovementRecipeSpec['gearStages'] = []
  if (!Array.isArray(obj.gearStages)) {
    err('gearStages', 'Expected an array of gear stages (0–4 entries).')
  } else {
    if (obj.gearStages.length > 4) {
      err('gearStages', `${obj.gearStages.length} stages exceeds maximum of 4 gear stages.`)
    }
    obj.gearStages.slice(0, 4).forEach((item, idx) => {
      if (!item || typeof item !== 'object') {
        err(`gearStages[${idx}]`, 'Expected { driverTeeth, pinionTeeth, material }.')
        return
      }
      const g = item as Record<string, unknown>
      const driver = Number(g.driverTeeth)
      const pinion = Number(g.pinionTeeth)
      const mat = g.material
      if (!Number.isFinite(driver) || driver < 24 || driver > 96) {
        err(
          `gearStages[${idx}].driverTeeth`,
          driver > 96
            ? `${driver} exceeds max 96`
            : `${String(g.driverTeeth)} out of valid range (24–96)`,
        )
      }
      if (!Number.isFinite(pinion) || pinion < 6 || pinion > 16) {
        err(
          `gearStages[${idx}].pinionTeeth`,
          pinion > 16
            ? `${pinion} exceeds max 16`
            : `${String(g.pinionTeeth)} out of valid range (6–16)`,
        )
      }
      if (mat !== 'brass' && mat !== 'steel' && mat !== 'rose_gold') {
        err(
          `gearStages[${idx}].material`,
          `"${String(mat)}" invalid — expected "brass", "steel", or "rose_gold".`,
        )
      }
      gearStages.push({
        driverTeeth: Math.round(Number.isFinite(driver) ? driver : 72),
        pinionTeeth: Math.round(Number.isFinite(pinion) ? pinion : 12),
        material: mat === 'steel' || mat === 'rose_gold' ? mat : 'brass',
      })
    })
  }

  // Validate Winding & Chrono
  let winding: MovementRecipeSpec['winding'] = null
  if (obj.winding && typeof obj.winding === 'object') {
    const w = obj.winding as Record<string, unknown>
    if (w.type === 'automatic') {
      const style =
        w.rotorStyle === 'skeleton_22k' || w.rotorStyle === 'offcenter_guilloche'
          ? w.rotorStyle
          : 'stamped'
      const rev = w.reversingType === 'red_reversers' ? 'red_reversers' : 'twin_pawl'
      winding = { type: 'automatic', rotorStyle: style, reversingType: rev }
    } else if (w.type === 'manual') {
      winding = { type: 'manual' }
    } else {
      err('winding.type', `"${String(w.type)}" invalid — expected "automatic" or "manual".`)
    }
  }

  let chronoDeck: MovementRecipeSpec['chronoDeck'] = null
  if (obj.chronoDeck && typeof obj.chronoDeck === 'object') {
    const cd = obj.chronoDeck as Record<string, unknown>
    const sc = cd.subCounters === 2 ? 2 : 3
    if (cd.subCounters !== 2 && cd.subCounters !== 3) {
      err('chronoDeck.subCounters', `${String(cd.subCounters)} invalid — expected 2 or 3.`)
    }
    chronoDeck = { pushers: 'start_stop_reset', subCounters: sc }
  }

  // Validate Regulator
  let regulator: MovementRecipeSpec['regulator'] = {
    kind: 'mechanical',
    escapementType: 'lever_15t',
    bridgeColor: 'rhodium',
    beatRateVph: 21600,
    hairspring: 'flat_steel',
    balanceBridge: 'single_cock',
    tourbillon: null,
  }
  if (!obj.regulator || typeof obj.regulator !== 'object') {
    err('regulator', 'Missing required "regulator" block.')
  } else {
    const r = obj.regulator as Record<string, unknown>
    if (r.kind === 'em_glide') {
      const rps = Number(r.glideSpeedRps ?? 8)
      if (!Number.isFinite(rps) || rps < 4 || rps > 16) {
        err('regulator.glideSpeedRps', `${String(r.glideSpeedRps)} out of range (4–16 rps).`)
      }
      regulator = {
        kind: 'em_glide',
        brakeMode: 'silent_0db',
        glideSpeedRps: Number.isFinite(rps) ? rps : 8,
      }
    } else if (r.kind === 'quartz_ic') {
      const sm = r.stepMode === '5bps_chrono' ? '5bps_chrono' : '1hz_deadbeat'
      if (r.stepMode !== '1hz_deadbeat' && r.stepMode !== '5bps_chrono') {
        err('regulator.stepMode', `"${String(r.stepMode)}" invalid — expected "1hz_deadbeat" or "5bps_chrono".`)
      }
      regulator = {
        kind: 'quartz_ic',
        crystalHz: 32768,
        stepMode: sm,
      }
    } else if (r.kind === 'mechanical') {
      const esc =
        r.escapementType === 'dual_impulse_3tier' || r.escapementType === 'hollow_lattice'
          ? r.escapementType
          : 'lever_15t'
      if (
        r.escapementType !== 'lever_15t' &&
        r.escapementType !== 'dual_impulse_3tier' &&
        r.escapementType !== 'hollow_lattice'
      ) {
        err('regulator.escapementType', `"${String(r.escapementType)}" is not a supported escapement.`)
      }
      const bCol =
        r.bridgeColor === 'blackened' || r.bridgeColor === 'rose_gold' ? r.bridgeColor : 'rhodium'
      const vphNum = Number(r.beatRateVph)
      if (!VALID_BEAT_RATES.has(vphNum)) {
        err('regulator.beatRateVph', `${String(r.beatRateVph)} invalid — expected 18000, 21600, 25200, or 28800.`)
      }
      const hs =
        r.hairspring === 'black_silicon' || r.hairspring === 'blue_overcoil'
          ? r.hairspring
          : 'flat_steel'
      const bb = r.balanceBridge === 'full_traversing' ? 'full_traversing' : 'single_cock'
      let tourb: { cagePeriodSec: 60 | 120; satellites: boolean } | null = null
      if (r.tourbillon && typeof r.tourbillon === 'object') {
        const t = r.tourbillon as Record<string, unknown>
        const cp = Number(t.cagePeriodSec ?? 60)
        if (cp !== 60 && cp !== 120) {
          err('regulator.tourbillon.cagePeriodSec', `${String(t.cagePeriodSec)} invalid — expected 60 or 120 s.`)
        }
        tourb = { cagePeriodSec: cp === 120 ? 120 : 60, satellites: Boolean(t.satellites) }
      }
      regulator = {
        kind: 'mechanical',
        escapementType: esc,
        bridgeColor: bCol,
        beatRateVph: (VALID_BEAT_RATES.has(vphNum) ? vphNum : 21600) as BeatRateVph | 18000,
        hairspring: hs,
        balanceBridge: bb,
        tourbillon: tourb,
      }
    } else {
      err('regulator.kind', `"${String(r.kind)}" invalid — expected "mechanical", "em_glide", or "quartz_ic".`)
    }
  }

  // Validate Case & Dial/Hands
  let caseId: CaseCatalogId = 'case_field_40'
  let caseFinish: CaseFinishId = 'silver_brushed'
  if (obj.case && typeof obj.case === 'object') {
    const c = obj.case as Record<string, unknown>
    if (typeof c.caseId === 'string' && VALID_CASE_IDS.has(c.caseId as CaseCatalogId)) {
      caseId = c.caseId as CaseCatalogId
    } else {
      err('case.caseId', `"${String(c.caseId)}" is not a recognised CalibreBench caseId.`)
    }
    if (typeof c.finish === 'string' && VALID_CASE_FINISHES.has(c.finish as CaseFinishId)) {
      caseFinish = c.finish as CaseFinishId
    } else {
      err('case.finish', `"${String(c.finish)}" is not a recognised metal finish.`)
    }
  } else {
    err('case', 'Missing required "case" object.')
  }

  let dialHands: MovementRecipeSpec['dialHands'] = {
    dialId: 'sunburst_blue',
    indexStyle: 'baton',
    handShape: 'sword',
    handFinish: 'rhodium_lume',
    showSecondsHand: true,
  }
  if (obj.dialHands && typeof obj.dialHands === 'object') {
    const dh = obj.dialHands as Record<string, unknown>
    const dId = typeof dh.dialId === 'string' && VALID_DIAL_IDS.has(dh.dialId as DialFinishId)
      ? (dh.dialId as DialFinishId)
      : 'sunburst_blue'
    if (typeof dh.dialId !== 'string' || !VALID_DIAL_IDS.has(dh.dialId as DialFinishId)) {
      err('dialHands.dialId', `"${String(dh.dialId)}" is not a recognised dialId.`)
    }
    const iStyle = VALID_INDEX_STYLES.has(dh.indexStyle as DialIndexStyle)
      ? (dh.indexStyle as DialIndexStyle)
      : 'baton'
    const hShape = typeof dh.handShape === 'string' && VALID_HAND_SHAPES.has(dh.handShape as HandShapeId)
      ? (dh.handShape as HandShapeId)
      : 'sword'
    const hFin = typeof dh.handFinish === 'string' && VALID_HAND_FINISHES.has(dh.handFinish as HandFinishId)
      ? (dh.handFinish as HandFinishId)
      : 'rhodium_lume'
    dialHands = {
      dialId: dId,
      indexStyle: iStyle,
      handShape: hShape,
      handFinish: hFin,
      showSecondsHand: dh.showSecondsHand !== false,
    }
  } else {
    err('dialHands', 'Missing required "dialHands" object.')
  }

  if (diags.length > 0) {
    return { spec: null, diagnostics: diags }
  }

  return {
    spec: {
      version: 1,
      name,
      template,
      winding,
      power,
      gearStages,
      chronoDeck,
      regulator,
      case: { caseId, finish: caseFinish },
      dialHands,
    },
    diagnostics: [],
  }
}

/**
 * Rebuilds/updates a full `NodeGraphDocument` from a validated `MovementRecipeSpec`.
 * Preserves positions whenever topology is unchanged; auto-arranges cleanly otherwise.
 */
export function applyMovementRecipeToGraph(
  recipe: MovementRecipeSpec,
  currentDoc?: NodeGraphDocument,
): NodeGraphDocument {
  const nodes: WatchNode[] = []
  const edges: WatchEdge[] = []
  const edge = (sId: string, sp: string, dId: string, dp: string) => {
    edges.push({
      id: `edge_${sId}_${sp}__${dId}_${dp}`,
      sourceNodeId: sId,
      sourcePortId: sp,
      targetNodeId: dId,
      targetPortId: dp,
    })
  }

  const outNode = createNodeInstance('watch_output', { x: 1480, y: 150 }, { label: recipe.name }, 'out_1')
  const caseNode = createNodeInstance(
    'case_silhouette',
    { x: 640, y: 310 },
    { caseId: recipe.case.caseId, finish: recipe.case.finish },
    'case_1',
  )
  const dialNode = createNodeInstance(
    'dial_and_hands',
    { x: 960, y: 310 },
    {
      dialId: recipe.dialHands.dialId,
      indexStyle: recipe.dialHands.indexStyle,
      handShape: recipe.dialHands.handShape,
      handFinish: recipe.dialHands.handFinish,
      showSecondsHand: recipe.dialHands.showSecondsHand,
    },
    'dial_1',
  )
  edge('case_1', 'exteriorOut', 'out_1', 'caseIn')
  edge('dial_1', 'exteriorOut', 'out_1', 'dialIn')

  let powerOutNodeId = ''
  let powerOutPortId = ''

  if (recipe.power.kind === 'battery') {
    const bat = createNodeInstance(
      'coin_battery',
      { x: 40, y: 40 },
      { chemistry: recipe.power.chemistry, lifeYears: recipe.power.lifeYears },
      'bat_1',
    )
    nodes.push(bat)
    powerOutNodeId = 'bat_1'
    powerOutPortId = 'electricOut'
  } else {
    if (recipe.winding?.type === 'automatic') {
      const rot = createNodeInstance(
        'winding_rotor',
        { x: 40, y: 40 },
        {
          style: recipe.winding.rotorStyle ?? 'stamped',
          reversingType: recipe.winding.reversingType ?? 'twin_pawl',
        },
        'rotor_1',
      )
      nodes.push(rot)
      edge('rotor_1', 'windOut', 'barrel_1', 'windIn')
    }
    const bar = createNodeInstance(
      'mainspring_barrel',
      { x: 320, y: 40 },
      {
        count: recipe.power.count,
        reserveHours: recipe.power.reserveHours,
        barrelDiameterMm: recipe.power.barrelDiameterMm,
        finish: recipe.power.finish,
      },
      'barrel_1',
    )
    nodes.push(bar)
    powerOutNodeId = 'barrel_1'
    powerOutPortId = 'torqueOut'
  }

  let trainEndNodeId = powerOutNodeId
  let trainEndPortId = powerOutPortId

  // If battery + gear stages + chronoDeck, stages drive chronoDeck while battery feeds quartz_ic + chronoDeck
  const stagesForMainTimebase = recipe.power.kind === 'mainspring'
  if (stagesForMainTimebase) {
    recipe.gearStages.forEach((st, idx) => {
      const gid = `gear_${idx + 1}`
      nodes.push(
        createNodeInstance(
          'gear_stage',
          { x: 600 + idx * 270, y: 30 },
          { driverTeeth: st.driverTeeth, pinionTeeth: st.pinionTeeth, material: st.material },
          gid,
        ),
      )
      edge(trainEndNodeId, trainEndPortId, gid, 'driveIn')
      trainEndNodeId = gid
      trainEndPortId = 'driveOut'
    })
  } else {
    // Electronic power: still build gear stages if present (for hybrid chrono deck!)
    recipe.gearStages.forEach((st, idx) => {
      const gid = `gear_${idx + 1}`
      nodes.push(
        createNodeInstance(
          'gear_stage',
          { x: 340 + idx * 270, y: 210 },
          { driverTeeth: st.driverTeeth, pinionTeeth: st.pinionTeeth, material: st.material },
          gid,
        ),
      )
      if (idx > 0) {
        edge(`gear_${idx}`, 'driveOut', gid, 'driveIn')
      }
    })
  }

  if (recipe.chronoDeck) {
    const chr = createNodeInstance(
      'hybrid_chrono_deck',
      { x: 660, y: 210 },
      { pushers: recipe.chronoDeck.pushers, subCounters: recipe.chronoDeck.subCounters },
      'chr_1',
    )
    nodes.push(chr)
    if (recipe.power.kind === 'battery') {
      edge('bat_1', 'electricOut', 'chr_1', 'powerIn')
    }
    if (recipe.gearStages.length > 0) {
      edge(`gear_${recipe.gearStages.length}`, 'driveOut', 'chr_1', 'trainIn')
    }
    edge('chr_1', 'chronoOut', 'out_1', 'chronoIn')
  }

  if (recipe.regulator.kind === 'quartz_ic') {
    const qtz = createNodeInstance(
      'quartz_ic_stepper',
      { x: 340, y: 30 },
      { crystalHz: 32768, stepMode: recipe.regulator.stepMode },
      'qtz_1',
    )
    nodes.push(qtz)
    if (recipe.power.kind === 'battery') {
      edge('bat_1', 'electricOut', 'qtz_1', 'electricIn')
    }
    edge('qtz_1', 'timebaseOut', 'out_1', 'timebaseIn')
  } else if (recipe.regulator.kind === 'em_glide') {
    const em = createNodeInstance(
      'em_glide_regulator',
      { x: 1020, y: 30 },
      { brakeMode: 'silent_0db', glideSpeedRps: recipe.regulator.glideSpeedRps },
      'em_1',
    )
    nodes.push(em)
    edge(trainEndNodeId, trainEndPortId, 'em_1', 'trainIn')
    edge('em_1', 'timebaseOut', 'out_1', 'timebaseIn')
  } else {
    const esc = createNodeInstance(
      'mechanical_escapement',
      { x: 1040, y: 30 },
      {
        escapementType: recipe.regulator.escapementType,
        bridgeColor: recipe.regulator.bridgeColor,
      },
      'esc_1',
    )
    const bal = createNodeInstance(
      'balance_hairspring',
      { x: 1320, y: 30 },
      {
        beatRateVph: recipe.regulator.beatRateVph,
        hairspring: recipe.regulator.hairspring,
        bridge: recipe.regulator.balanceBridge,
      },
      'bal_1',
    )
    nodes.push(esc, bal)
    edge(trainEndNodeId, trainEndPortId, 'esc_1', 'trainIn')
    edge('esc_1', 'pulseOut', 'bal_1', 'impulseIn')
    if (recipe.regulator.tourbillon) {
      const tourb = createNodeInstance(
        'orbital_tourbillon_cage',
        { x: 1600, y: 30 },
        {
          cagePeriodSec: recipe.regulator.tourbillon.cagePeriodSec,
          carrySatellites: recipe.regulator.tourbillon.satellites,
        },
        'tourb_1',
      )
      nodes.push(tourb)
      edge('bal_1', 'timebaseOut', 'tourb_1', 'timebaseIn')
      edge('tourb_1', 'timebaseOut', 'out_1', 'timebaseIn')
    } else {
      edge('bal_1', 'timebaseOut', 'out_1', 'timebaseIn')
    }
  }

  nodes.push(caseNode, dialNode, outNode)

  const oldIds = currentDoc ? currentDoc.nodes.map((n) => n.id).join('|') : ''
  const newIds = nodes.map((n) => n.id).join('|')
  const baseDoc: NodeGraphDocument = {
    version: 1,
    templateId: recipe.template || currentDoc?.templateId || 'custom',
    nodes,
    edges,
  }

  if (currentDoc && oldIds === newIds) {
    const prevPosMap = new Map(currentDoc.nodes.map((n) => [n.id, n.position]))
    const prevColMap = new Map(currentDoc.nodes.map((n) => [n.id, Boolean(n.collapsed)]))
    return {
      ...baseDoc,
      nodes: baseDoc.nodes.map((n) => ({
        ...n,
        position: prevPosMap.get(n.id) ?? n.position,
        collapsed: prevColMap.get(n.id) ?? n.collapsed,
      })),
    }
  }

  return {
    ...baseDoc,
    nodes: autoArrangeGraph(baseDoc),
  }
}
