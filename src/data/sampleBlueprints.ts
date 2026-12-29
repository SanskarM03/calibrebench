/**
 * Downloadable, User-Editable Node Builder Sample Blueprints (`public/blueprints/*.json`).
 * Strictly white-labeled under CalibreBench / `CB-Series` nomenclature.
 */

import type { NodeGraphDocument } from '../types/nodeGraph'

export interface SampleBlueprintMeta {
  id: string
  title: string
  subtitle: string
  architectureTag: string
  highlights: string[]
  fileName: string
  publicUrl: string
  document: NodeGraphDocument
}

export const SAMPLE_BLUEPRINTS: SampleBlueprintMeta[] = [
  {
    id: 'cb_sample_twin_reserve',
    title: 'Twin-Reserve Dual-Impulse Chronometer',
    subtitle: '25,200 vph dual-barrel architecture driving a black silicon hairspring inside a 41 mm wave diver.',
    architectureTag: '25.2k DUAL-BARREL',
    highlights: [
      '2 Barrels in series (70 h reserve)',
      '22k Skeleton Rotor + Crimson Reversers',
      '3-Tier Dual-Impulse Escapement + Silicon Coil',
    ],
    fileName: 'cb-sample-twin-reserve.json',
    publicUrl: '/blueprints/cb-sample-twin-reserve.json',
    document: {
      version: 1,
      templateId: 'cb_sample_twin_reserve',
      nodes: [
        {
          id: 'rotor_1',
          kind: 'winding_rotor',
          position: { x: 40, y: 40 },
          config: { style: 'skeleton_22k', reversingType: 'red_reversers' },
        },
        {
          id: 'barrel_1',
          kind: 'mainspring_barrel',
          position: { x: 310, y: 40 },
          config: {
            count: 2,
            reserveHours: 70,
            barrelDiameterMm: 11.4,
            finish: 'steel',
          },
        },
        {
          id: 'gear_1',
          kind: 'gear_stage',
          position: { x: 590, y: 30 },
          config: { driverTeeth: 72, pinionTeeth: 12, material: 'brass' },
        },
        {
          id: 'gear_2',
          kind: 'gear_stage',
          position: { x: 860, y: 30 },
          config: { driverTeeth: 70, pinionTeeth: 8, material: 'steel' },
        },
        {
          id: 'esc_1',
          kind: 'mechanical_escapement',
          position: { x: 1130, y: 30 },
          config: { escapementType: 'dual_impulse_3tier', bridgeColor: 'blackened' },
        },
        {
          id: 'bal_1',
          kind: 'balance_hairspring',
          position: { x: 1410, y: 30 },
          config: {
            beatRateVph: 25200,
            hairspring: 'black_silicon',
            bridge: 'full_traversing',
          },
        },
        {
          id: 'case_1',
          kind: 'case_silhouette',
          position: { x: 860, y: 290 },
          config: { caseId: 'case_wave_diver_41', finish: 'silver_brushed' },
        },
        {
          id: 'dial_1',
          kind: 'dial_and_hands',
          position: { x: 1130, y: 290 },
          config: {
            dialId: 'wave_diver_blue',
            indexStyle: 'baton',
            handShape: 'sword',
            handFinish: 'rhodium_lume',
            showSecondsHand: true,
          },
        },
        {
          id: 'out_1',
          kind: 'watch_output',
          position: { x: 1700, y: 150 },
          config: { label: 'Twin-Reserve Dual-Impulse' },
        },
      ],
      edges: [
        {
          id: 'e_rotor_1_windOut__barrel_1_windIn',
          sourceNodeId: 'rotor_1',
          sourcePortId: 'windOut',
          targetNodeId: 'barrel_1',
          targetPortId: 'windIn',
        },
        {
          id: 'e_barrel_1_torqueOut__gear_1_driveIn',
          sourceNodeId: 'barrel_1',
          sourcePortId: 'torqueOut',
          targetNodeId: 'gear_1',
          targetPortId: 'driveIn',
        },
        {
          id: 'e_gear_1_driveOut__gear_2_driveIn',
          sourceNodeId: 'gear_1',
          sourcePortId: 'driveOut',
          targetNodeId: 'gear_2',
          targetPortId: 'driveIn',
        },
        {
          id: 'e_gear_2_driveOut__esc_1_trainIn',
          sourceNodeId: 'gear_2',
          sourcePortId: 'driveOut',
          targetNodeId: 'esc_1',
          targetPortId: 'trainIn',
        },
        {
          id: 'e_esc_1_pulseOut__bal_1_impulseIn',
          sourceNodeId: 'esc_1',
          sourcePortId: 'pulseOut',
          targetNodeId: 'bal_1',
          targetPortId: 'impulseIn',
        },
        {
          id: 'e_bal_1_timebaseOut__out_1_timebaseIn',
          sourceNodeId: 'bal_1',
          sourcePortId: 'timebaseOut',
          targetNodeId: 'out_1',
          targetPortId: 'timebaseIn',
        },
        {
          id: 'e_case_1_exteriorOut__out_1_caseIn',
          sourceNodeId: 'case_1',
          sourcePortId: 'exteriorOut',
          targetNodeId: 'out_1',
          targetPortId: 'caseIn',
        },
        {
          id: 'e_dial_1_exteriorOut__out_1_dialIn',
          sourceNodeId: 'dial_1',
          sourcePortId: 'exteriorOut',
          targetNodeId: 'out_1',
          targetPortId: 'dialIn',
        },
      ],
    },
  },
  {
    id: 'cb_sample_silent_glide',
    title: 'Silent 72h EM-Glide Atelier',
    subtitle: '72-hour rose-gold mainspring barrel feeding 2 gear stages straight into a zero-tick 8 rps electromagnetic brake.',
    architectureTag: '0 dB EM-GLIDE',
    highlights: [
      '72 h Rose-Gold Barrel + Twin-Pawl Winding',
      '2 Chained Gear Stages (58.5:1 ratio)',
      'EM-Glide 8 rps Brake + Frosted Drift Dial',
    ],
    fileName: 'cb-sample-silent-glide.json',
    publicUrl: '/blueprints/cb-sample-silent-glide.json',
    document: {
      version: 1,
      templateId: 'cb_sample_silent_glide',
      nodes: [
        {
          id: 'rotor_1',
          kind: 'winding_rotor',
          position: { x: 40, y: 40 },
          config: { style: 'stamped', reversingType: 'twin_pawl' },
        },
        {
          id: 'barrel_1',
          kind: 'mainspring_barrel',
          position: { x: 310, y: 40 },
          config: {
            count: 1,
            reserveHours: 72,
            barrelDiameterMm: 11.2,
            finish: 'rose_gold',
          },
        },
        {
          id: 'gear_1',
          kind: 'gear_stage',
          position: { x: 590, y: 30 },
          config: { driverTeeth: 78, pinionTeeth: 10, material: 'steel' },
        },
        {
          id: 'gear_2',
          kind: 'gear_stage',
          position: { x: 860, y: 30 },
          config: { driverTeeth: 60, pinionTeeth: 8, material: 'brass' },
        },
        {
          id: 'em_1',
          kind: 'em_glide_regulator',
          position: { x: 1150, y: 30 },
          config: { brakeMode: 'silent_0db', glideSpeedRps: 8 },
        },
        {
          id: 'case_1',
          kind: 'case_silhouette',
          position: { x: 590, y: 280 },
          config: { caseId: 'case_field_40', finish: 'silver_brushed' },
        },
        {
          id: 'dial_1',
          kind: 'dial_and_hands',
          position: { x: 890, y: 280 },
          config: {
            dialId: 'frosted_drift',
            indexStyle: 'baton',
            handShape: 'dauphine',
            handFinish: 'blued_steel',
            showSecondsHand: true,
          },
        },
        {
          id: 'out_1',
          kind: 'watch_output',
          position: { x: 1460, y: 140 },
          config: { label: 'Silent 72h EM-Glide' },
        },
      ],
      edges: [
        {
          id: 'e_rotor_1_windOut__barrel_1_windIn',
          sourceNodeId: 'rotor_1',
          sourcePortId: 'windOut',
          targetNodeId: 'barrel_1',
          targetPortId: 'windIn',
        },
        {
          id: 'e_barrel_1_torqueOut__gear_1_driveIn',
          sourceNodeId: 'barrel_1',
          sourcePortId: 'torqueOut',
          targetNodeId: 'gear_1',
          targetPortId: 'driveIn',
        },
        {
          id: 'e_gear_1_driveOut__gear_2_driveIn',
          sourceNodeId: 'gear_1',
          sourcePortId: 'driveOut',
          targetNodeId: 'gear_2',
          targetPortId: 'driveIn',
        },
        {
          id: 'e_gear_2_driveOut__em_1_trainIn',
          sourceNodeId: 'gear_2',
          sourcePortId: 'driveOut',
          targetNodeId: 'em_1',
          targetPortId: 'trainIn',
        },
        {
          id: 'e_em_1_timebaseOut__out_1_timebaseIn',
          sourceNodeId: 'em_1',
          sourcePortId: 'timebaseOut',
          targetNodeId: 'out_1',
          targetPortId: 'timebaseIn',
        },
        {
          id: 'e_case_1_exteriorOut__out_1_caseIn',
          sourceNodeId: 'case_1',
          sourcePortId: 'exteriorOut',
          targetNodeId: 'out_1',
          targetPortId: 'caseIn',
        },
        {
          id: 'e_dial_1_exteriorOut__out_1_dialIn',
          sourceNodeId: 'dial_1',
          sourcePortId: 'exteriorOut',
          targetNodeId: 'out_1',
          targetPortId: 'dialIn',
        },
      ],
    },
  },
  {
    id: 'cb_sample_hybrid_chrono',
    title: 'Hybrid 1/5s Mechanical Reset Chrono',
    subtitle: 'Electronic 32,768 Hz timebase coupled beside a 5 bps mechanical heart-cam chronograph deck & panda dial.',
    architectureTag: '5 bps HYBRID CHRONO',
    highlights: [
      '1.55 V Coin Cell powering both IC & Chrono Clutch',
      'Hybrid Chrono Deck (3 Heart Reset Cams)',
      'Field 40 Case + Racing Panda Dial + Coral Tip',
    ],
    fileName: 'cb-sample-hybrid-chrono.json',
    publicUrl: '/blueprints/cb-sample-hybrid-chrono.json',
    document: {
      version: 1,
      templateId: 'cb_sample_hybrid_chrono',
      nodes: [
        {
          id: 'bat_1',
          kind: 'coin_battery',
          position: { x: 40, y: 40 },
          config: { chemistry: 'silver_oxide', lifeYears: 3 },
        },
        {
          id: 'qtz_1',
          kind: 'quartz_ic_stepper',
          position: { x: 340, y: 20 },
          config: { crystalHz: 32768, stepMode: '5bps_chrono' },
        },
        {
          id: 'gear_1',
          kind: 'gear_stage',
          position: { x: 340, y: 210 },
          config: { driverTeeth: 72, pinionTeeth: 12, material: 'brass' },
        },
        {
          id: 'chr_1',
          kind: 'hybrid_chrono_deck',
          position: { x: 650, y: 180 },
          config: { pushers: 'start_stop_reset', subCounters: 3 },
        },
        {
          id: 'case_1',
          kind: 'case_silhouette',
          position: { x: 340, y: 410 },
          config: { caseId: 'case_field_40', finish: 'silver_brushed' },
        },
        {
          id: 'dial_1',
          kind: 'dial_and_hands',
          position: { x: 650, y: 410 },
          config: {
            dialId: 'panda_chrono_white',
            indexStyle: 'baton',
            handShape: 'baton',
            handFinish: 'coral_tip',
            showSecondsHand: true,
          },
        },
        {
          id: 'out_1',
          kind: 'watch_output',
          position: { x: 980, y: 170 },
          config: { label: 'Hybrid Racing Chrono 1/5s' },
        },
      ],
      edges: [
        {
          id: 'e_bat_1_electricOut__qtz_1_electricIn',
          sourceNodeId: 'bat_1',
          sourcePortId: 'electricOut',
          targetNodeId: 'qtz_1',
          targetPortId: 'electricIn',
        },
        {
          id: 'e_bat_1_electricOut__chr_1_powerIn',
          sourceNodeId: 'bat_1',
          sourcePortId: 'electricOut',
          targetNodeId: 'chr_1',
          targetPortId: 'powerIn',
        },
        {
          id: 'e_qtz_1_timebaseOut__out_1_timebaseIn',
          sourceNodeId: 'qtz_1',
          sourcePortId: 'timebaseOut',
          targetNodeId: 'out_1',
          targetPortId: 'timebaseIn',
        },
        {
          id: 'e_gear_1_driveOut__chr_1_trainIn',
          sourceNodeId: 'gear_1',
          sourcePortId: 'driveOut',
          targetNodeId: 'chr_1',
          targetPortId: 'trainIn',
        },
        {
          id: 'e_chr_1_chronoOut__out_1_chronoIn',
          sourceNodeId: 'chr_1',
          sourcePortId: 'chronoOut',
          targetNodeId: 'out_1',
          targetPortId: 'chronoIn',
        },
        {
          id: 'e_case_1_exteriorOut__out_1_caseIn',
          sourceNodeId: 'case_1',
          sourcePortId: 'exteriorOut',
          targetNodeId: 'out_1',
          targetPortId: 'caseIn',
        },
        {
          id: 'e_dial_1_exteriorOut__out_1_dialIn',
          sourceNodeId: 'dial_1',
          sourcePortId: 'exteriorOut',
          targetNodeId: 'out_1',
          targetPortId: 'dialIn',
        },
      ],
    },
  },
]
