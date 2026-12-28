/**
 * Clean-room procedural horological 3D geometry builders & layout coordinates
 * for CalibreBench's Caliber CB-216 Movement Lab.
 *
 * Coordinate convention:
 * - 1 scene unit = 1 mm (CB-216 mainplate Ø 27.4 mm -> radius 13.7 mm)
 * - +Y faces movement/caseback side; -Y faces dial/hands side (12 o'clock at -Z, 3 o'clock at -X)
 */

import * as THREE from 'three'
import { CB216_TRAIN_SPEC, computeMeshPhaseOffsetRad } from '../engine/kinematics'

export interface MovementLayoutCoords {
  readonly mainplateRadius: number
  readonly center: readonly [number, number]
  readonly barrel: readonly [number, number]
  readonly third: readonly [number, number]
  readonly fourth: readonly [number, number]
  readonly escape: readonly [number, number]
  readonly pallet: readonly [number, number]
  readonly balance: readonly [number, number]
  readonly minuteWheel: readonly [number, number]
  readonly crownWheel: readonly [number, number]
  readonly click: readonly [number, number]
  readonly windingPinion: readonly [number, number]
  readonly meshOffsets: {
    readonly barrel: number
    readonly center: number
    readonly third: number
    readonly fourth: number
    readonly escape: number
    readonly minuteWheel: number
  }
  readonly radii: {
    readonly barrelOuter: number
    readonly barrelPitch: number
    readonly centerPinionPitch: number
    readonly centerPitch: number
    readonly thirdPinionPitch: number
    readonly thirdPitch: number
    readonly fourthPinionPitch: number
    readonly fourthPitch: number
    readonly escapePinionPitch: number
    readonly escapeOuter: number
    readonly balanceOuter: number
    readonly ratchetOuter: number
  }
}

function polarOffset(
  origin: readonly [number, number],
  distance: number,
  angleDeg: number,
): readonly [number, number] {
  const rad = (angleDeg * Math.PI) / 180
  return [origin[0] + distance * Math.cos(rad), origin[1] + distance * Math.sin(rad)]
}

function buildCB216Layout(): MovementLayoutCoords {
  // Module-consistent pitch radii (mm) within Ø 27.4 mm mainplate
  const mBC = 0.17
  const barrelPitch = (mBC * CB216_TRAIN_SPEC.barrelTeeth) / 2 // 6.12 mm
  const centerPinionPitch = (mBC * CB216_TRAIN_SPEC.centerPinionLeaves) / 2 // 1.02 mm

  const mC3 = 0.16
  const centerPitch = (mC3 * CB216_TRAIN_SPEC.centerWheelTeeth) / 2 // 5.12 mm
  const thirdPinionPitch = (mC3 * CB216_TRAIN_SPEC.thirdPinionLeaves) / 2 // 0.64 mm

  const m34 = 0.14
  const thirdPitch = (m34 * CB216_TRAIN_SPEC.thirdWheelTeeth) / 2 // 4.20 mm
  const fourthPinionPitch = (m34 * CB216_TRAIN_SPEC.fourthPinionLeaves) / 2 // 0.56 mm

  const m4E = 0.09
  const fourthPitch = (m4E * CB216_TRAIN_SPEC.fourthWheelTeeth) / 2 // 3.78 mm
  const escapePinionPitch = (m4E * CB216_TRAIN_SPEC.escapePinionLeaves) / 2 // 0.315 mm

  const center: readonly [number, number] = [0, 0]
  const barrel = polarOffset(center, barrelPitch + centerPinionPitch, -135) // (-5.05, -5.05)
  const third = polarOffset(center, centerPitch + thirdPinionPitch, -20) // (5.41, -1.97)
  const fourth = polarOffset(third, thirdPitch + fourthPinionPitch, 85) // (5.83, 2.77)
  const escape = polarOffset(fourth, fourthPitch + escapePinionPitch, 128) // (3.31, 6.00)
  const pallet: readonly [number, number] = [-0.15, 7.35]
  const balance: readonly [number, number] = [-4.45, 7.25]
  const minuteWheel: readonly [number, number] = [-2.55, 1.45]
  const crownWheel: readonly [number, number] = [-9.65, -2.1]
  const click: readonly [number, number] = [-1.45, -8.3]
  const windingPinion: readonly [number, number] = [-11.3, 0]

  const centerOffset = 0
  const barrelOffset = computeMeshPhaseOffsetRad(
    CB216_TRAIN_SPEC.centerPinionLeaves,
    CB216_TRAIN_SPEC.barrelTeeth,
    center,
    barrel,
    centerOffset,
  )
  const thirdOffset = computeMeshPhaseOffsetRad(
    CB216_TRAIN_SPEC.centerWheelTeeth,
    CB216_TRAIN_SPEC.thirdPinionLeaves,
    center,
    third,
    centerOffset,
  )
  const fourthOffset = computeMeshPhaseOffsetRad(
    CB216_TRAIN_SPEC.thirdWheelTeeth,
    CB216_TRAIN_SPEC.fourthPinionLeaves,
    third,
    fourth,
    thirdOffset,
  )
  const escapeOffset = computeMeshPhaseOffsetRad(
    CB216_TRAIN_SPEC.fourthWheelTeeth,
    CB216_TRAIN_SPEC.escapePinionLeaves,
    fourth,
    escape,
    fourthOffset,
  )
  const minuteWheelOffset = computeMeshPhaseOffsetRad(
    CB216_TRAIN_SPEC.cannonPinionTeeth,
    CB216_TRAIN_SPEC.minuteWheelTeeth,
    center,
    minuteWheel,
    centerOffset,
  )

  return {
    mainplateRadius: 13.7,
    center,
    barrel,
    third,
    fourth,
    escape,
    pallet,
    balance,
    minuteWheel,
    crownWheel,
    click,
    windingPinion,
    meshOffsets: {
      barrel: barrelOffset,
      center: centerOffset,
      third: thirdOffset,
      fourth: fourthOffset,
      escape: escapeOffset,
      minuteWheel: minuteWheelOffset,
    },
    radii: {
      barrelOuter: barrelPitch + 0.24,
      barrelPitch,
      centerPinionPitch,
      centerPitch,
      thirdPinionPitch,
      thirdPitch,
      fourthPinionPitch,
      fourthPitch,
      escapePinionPitch,
      escapeOuter: 2.05,
      balanceOuter: 4.55,
      ratchetOuter: 4.35,
    },
  }
}

export const CB216_LAYOUT = buildCB216Layout()

/**
 * Educational color map for CalibreBench functional horology coding.
 */
export const EDUCATIONAL_COLORS = {
  barrel: '#E75B55',
  thirdWheel: '#D3A832',
  centerWheel: '#E48850',
  fourthWheel: '#6D9C37',
  ratchet: '#6D9C37',
  cannonPinion: '#6D9C37',
  escapeWheel: '#4BAFA7',
  palletFork: '#4590CE',
  click: '#4590CE',
  crownWheel: '#4590CE',
  balanceWheel: '#AB70B6',
  jewel: '#DA8C9C',
  mainspring: '#999999',
  hairspring: '#999999',
  screw: '#999999',
  bridge: '#7E7E7E',
  mainplate: '#6B6E75',
  crown: '#666666',
  rotor: '#8B929E',
  hand: '#242424',
  turnHighlight: '#D87070',
  pullHighlight: '#738DC2',
} as const

export interface PartMetadata {
  id: string
  name: string
  subsystem: string
  role: string
  toothCountLabel: string
  colorHex: string
}

export const MOVEMENT_PARTS_CATALOG: Record<string, PartMetadata> = {
  mainspring_barrel: {
    id: 'mainspring_barrel',
    name: 'Mainspring Barrel & Arbor',
    subsystem: 'Power Source',
    role: 'Stores ~41 hours of elastic energy (~6.8 useful barrel turns) and drives the center pinion at a 6:1 ratio.',
    toothCountLabel: '72T (representative)',
    colorHex: EDUCATIONAL_COLORS.barrel,
  },
  ratchet_wheel: {
    id: 'ratchet_wheel',
    name: 'Ratchet Wheel & Click',
    subsystem: 'Power / Winding',
    role: 'Winds the mainspring arbor clockwise while the click pawl prevents the coiled spring from unwinding backwards.',
    toothCountLabel: '36T ratchet',
    colorHex: EDUCATIONAL_COLORS.ratchet,
  },
  center_wheel: {
    id: 'center_wheel',
    name: 'Center Wheel (Second Wheel)',
    subsystem: 'Going Train',
    role: 'Completes 1 revolution per hour, driving both the minute hand via the cannon pinion and the third wheel.',
    toothCountLabel: '64T wheel / 12L pinion',
    colorHex: EDUCATIONAL_COLORS.centerWheel,
  },
  third_wheel: {
    id: 'third_wheel',
    name: 'Third Wheel',
    subsystem: 'Going Train',
    role: 'Intermediate multiplier wheel transmitting torque from the center wheel to the fourth pinion (8x × 7.5x = 60:1 total).',
    toothCountLabel: '60T wheel / 8L pinion',
    colorHex: EDUCATIONAL_COLORS.thirdWheel,
  },
  fourth_wheel: {
    id: 'fourth_wheel',
    name: 'Fourth Wheel (Seconds)',
    subsystem: 'Going Train',
    role: 'Turns exactly once per minute (1 RPM) to drive the sweep seconds hand and speed up into the escape pinion (12:1 at 3 Hz).',
    toothCountLabel: '84T wheel / 8L pinion',
    colorHex: EDUCATIONAL_COLORS.fourthWheel,
  },
  escape_wheel: {
    id: 'escape_wheel',
    name: 'Escape Wheel',
    subsystem: 'Escapement',
    role: 'Advances 12° per beat (30 beats/rev) as the pallet fork locks and releases each club-shaped tooth.',
    toothCountLabel: '15T club teeth / 7L pinion',
    colorHex: EDUCATIONAL_COLORS.escapeWheel,
  },
  pallet_fork: {
    id: 'pallet_fork',
    name: 'Swiss Lever Pallet Fork',
    subsystem: 'Escapement',
    role: 'Rocks ±5.5° between banking pins during the ~52° lift-angle window, converting rotary gear torque into balance impulses.',
    toothCountLabel: '2 synthetic ruby pallet stones',
    colorHex: EDUCATIONAL_COLORS.palletFork,
  },
  balance_wheel: {
    id: 'balance_wheel',
    name: 'Balance Wheel & Hairspring',
    subsystem: 'Oscillator',
    role: 'Resonant timekeeper oscillating at 21,600 vph (3 Hz) or 28,800 vph (4 Hz); amplitude drops from ~270° toward ~160° as reserve falls.',
    toothCountLabel: 'Isochronous oscillator',
    colorHex: EDUCATIONAL_COLORS.balanceWheel,
  },
  automatic_rotor: {
    id: 'automatic_rotor',
    name: 'Automatic Oscillating Rotor',
    subsystem: 'Automatic Winding',
    role: 'Swings freely on a central ball bearing; CB-216 uses a Twin-Pawl Lever for bidirectional winding.',
    toothCountLabel: 'Bi-Directional Twin-Pawl Lever',
    colorHex: EDUCATIONAL_COLORS.rotor,
  },
  crown_stem: {
    id: 'crown_stem',
    name: 'Crown & Keyless Stem',
    subsystem: 'Keyless Works',
    role: 'Pos 0 winds the mainspring; Pos 1 selects quick-date plane; Pos 2 engages the hacking lever and sets hands.',
    toothCountLabel: '3-position keyless clutch',
    colorHex: EDUCATIONAL_COLORS.pullHighlight,
  },
  ruby_jewel: {
    id: 'ruby_jewel',
    name: 'Synthetic Ruby Bearings',
    subsystem: 'Mainplate & Bridges',
    role: 'Low-friction corundum jewel bearings supporting hardened steel gear pivots and shock-protected cap jewels.',
    toothCountLabel: 'Synthetic Corundum (Al₂O₃)',
    colorHex: EDUCATIONAL_COLORS.jewel,
  },
  reversing_wheels: {
    id: 'reversing_wheels',
    name: 'Crimson Anodized Reversing Wheels',
    subsystem: 'Bidirectional Automatic Winding',
    role: 'Twin red-anodized reversing clutch wheels rectifying clockwise and counter-clockwise rotor swing into barrel torque.',
    toothCountLabel: 'Twin 22T reversers (rep.)',
    colorHex: '#E11D48',
  },
  dual_impulse_escapement: {
    id: 'dual_impulse_escapement',
    name: '3-Level Dual-Impulse Escape Wheel & Fork',
    subsystem: 'Dual-Impulse Escapement',
    role: 'Three-tier radial impulse escapement and 3-stone anchor lever reducing sliding friction for 25,200 vph stability.',
    toothCountLabel: 'Dual-tier radial + 3 stones',
    colorHex: '#E3C068',
  },
  blue_overcoil: {
    id: 'blue_overcoil',
    name: 'Blue Alloy Raised Overcoil',
    subsystem: 'Oscillator',
    role: 'Paramagnetic Nb-Zr oxide-blue balance spring rising physically into a raised +Y terminal overcoil for concentric breathing.',
    toothCountLabel: 'Nb-Zr +Y Raised Overcoil',
    colorHex: '#2563EB',
  },
  peripheral_rotor: {
    id: 'peripheral_rotor',
    name: '22k Rose-Gold Skeleton / Peripheral Rotor',
    subsystem: 'Ultra-Thin Automatic',
    role: 'High-density 22k rose-gold outer inertia ring riding a central white ceramic ball-bearing race inside a 3.3 mm stack.',
    toothCountLabel: 'Ceramic bearings + 22k arc',
    colorHex: '#DDA08E',
  },
  copper_coil: {
    id: 'copper_coil',
    name: 'Exposed Enameled Copper Coil',
    subsystem: 'Electromagnetic Pulse',
    role: 'Thousands of fine copper turns converting microsecond IC pulses (CB-Q10 / CB-HC5) or 8 rps generator flux (CB-EG72) into stator magnetism.',
    toothCountLabel: '0.014 mm Cu windings (~rep.)',
    colorHex: '#B87333',
  },
  pcb_ic: {
    id: 'pcb_ic',
    name: 'Green FR4 PCB & CMOS Divider IC',
    subsystem: 'Electronic Divider',
    role: '15-stage binary divider IC counting 32,768 Hz quartz crystal oscillations down to 1 Hz time steps (or 5 bps CB-HC5 chrono).',
    toothCountLabel: '÷32,768 Binary CMOS IC',
    colorHex: '#155E3A',
  },
  quartz_canister: {
    id: 'quartz_canister',
    name: '32,768 Hz Quartz Tuning-Fork Crystal',
    subsystem: 'Electronic Timebase',
    role: 'Vacuum-sealed piezoelectric quartz crystal vibrating at 32,768 oscillations per second (~±15 s/month ref).',
    toothCountLabel: '32,768 Hz Resonator',
    colorHex: '#94A3B8',
  },
  coin_battery: {
    id: 'coin_battery',
    name: '1.55 V Silver-Oxide Coin Battery',
    subsystem: 'Electrical Power',
    role: 'Primary silver-oxide power cell held under a spring retention clip (~5 yr in CB-Q10; ~3 yr in CB-HC5 chrono).',
    toothCountLabel: '1.55 V Ag₂O Cell',
    colorHex: '#E2E8F0',
  },
  stepper_rotor: {
    id: 'stepper_rotor',
    name: '2-Pole Stepper Rotor & U-Stator',
    subsystem: 'Stepper Actuator',
    role: 'Magnetized 2-pole rotor centered inside an asymmetrically notched soft-iron stator flipping cleanly 180° once per second.',
    toothCountLabel: '180°/sec Stepper Flip',
    colorHex: '#4BAFA7',
  },
  heart_cams: {
    id: 'heart_cams',
    name: '3 Heart-Shaped Mechanical Reset Cams',
    subsystem: 'Hybrid Mechanical Chrono',
    role: 'Asymmetrical steel cams on center seconds, 60-min & 24h registers translating reset hammer pressure cleanly back to 00:00.',
    toothCountLabel: '3 Heart-Cam Lobes',
    colorHex: '#E2E8F0',
  },
  start_stop_lever: {
    id: 'start_stop_lever',
    name: '2h Start/Stop Operating Lever',
    subsystem: 'Hybrid Mechanical Chrono',
    role: 'Blanked steel pusher lever giving tactile mechanical detent engagement for 5 bps (1/5-sec) chronograph timing.',
    toothCountLabel: '5 bps Chrono Clutch',
    colorHex: '#CBD5E1',
  },
  reset_hammer: {
    id: 'reset_hammer',
    name: 'Spring-Loaded Dual-Beak Reset Hammer',
    subsystem: 'Hybrid Mechanical Chrono',
    role: 'Broad steel reset hammer slamming all 3 heart-shaped cams simultaneously for instantaneous zero snap-back.',
    toothCountLabel: '<0.02 s Zero Reset',
    colorHex: '#F06449',
  },
  glide_wheel: {
    id: 'glide_wheel',
    name: 'One-Way 3-Arm Glide Wheel (8 rps)',
    subsystem: 'Triple-Mode EM Regulator',
    role: 'Spins continuously in one direction at 480 RPM (8 rev/s) inside a copper coil—eliminating ticks and pallet friction completely.',
    toothCountLabel: '8 rev/s Silent Glide',
    colorHex: '#38BDF8',
  },
  em_brake_coil: {
    id: 'em_brake_coil',
    name: 'Triple-Mode EM Copper Coil & Zero-Battery IC',
    subsystem: 'Triple-Mode EM Regulator',
    role: 'Generates ~25 nW current straight from the spinning Glide Wheel and modulates eddy-current braking against a 32,768 Hz quartz crystal.',
    toothCountLabel: '0 dB Electromagnetic Brake',
    colorHex: '#B87333',
  },
  reserve_diff: {
    id: 'reserve_diff',
    name: '72h Power Reserve Differential Gear',
    subsystem: 'Power Indicator',
    role: 'Planetary differential comparing mainspring winding vs unwinding to drive the dial-side 7–8 o’clock power reserve fan needle.',
    toothCountLabel: '~72 h Differential',
    colorHex: '#D3A832',
  },
}

/**
 * Generates an extruded spoked watch gear geometry centered at origin in XZ plane
 * (extruded symmetrically around Y=0).
 */
export function createGearGeometry(
  teeth: number,
  outerRadius: number,
  rootRadius: number,
  thickness: number,
  spokeCount = 5,
  hubRadiusRatio = 0.28,
): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  const step = (Math.PI * 2) / teeth
  const dedendum = rootRadius

  for (let i = 0; i < teeth; i += 1) {
    const a0 = i * step
    const a1 = a0 + step * 0.22
    const a2 = a0 + step * 0.36
    const a3 = a0 + step * 0.64
    const a4 = a0 + step * 0.78

    const p0x = Math.cos(a0) * dedendum
    const p0y = Math.sin(a0) * dedendum
    if (i === 0) {
      shape.moveTo(p0x, p0y)
    } else {
      shape.lineTo(p0x, p0y)
    }

    shape.lineTo(Math.cos(a1) * dedendum, Math.sin(a1) * dedendum)
    shape.lineTo(Math.cos(a2) * outerRadius, Math.sin(a2) * outerRadius)
    shape.lineTo(Math.cos(a3) * outerRadius, Math.sin(a3) * outerRadius)
    shape.lineTo(Math.cos(a4) * dedendum, Math.sin(a4) * dedendum)
  }
  shape.closePath()

  // Center arbor bore
  const boreR = Math.max(0.14, rootRadius * 0.11)
  const borePath = new THREE.Path()
  borePath.absarc(0, 0, boreR, 0, Math.PI * 2, true)
  shape.holes.push(borePath)

  // Spoke windows when large enough
  const rimInner = rootRadius * 0.8
  const hubOuter = rootRadius * hubRadiusRatio
  if (spokeCount >= 3 && rimInner - hubOuter > 0.36) {
    const windowSpan = (Math.PI * 2) / spokeCount
    const armHalfAngle = Math.min(0.14, windowSpan * 0.14)
    for (let s = 0; s < spokeCount; s += 1) {
      const startA = s * windowSpan + armHalfAngle
      const endA = (s + 1) * windowSpan - armHalfAngle
      if (endA <= startA + 0.08) continue

      const hole = new THREE.Path()
      const segments = 10
      hole.moveTo(Math.cos(startA) * hubOuter, Math.sin(startA) * hubOuter)
      for (let j = 0; j <= segments; j += 1) {
        const a = startA + ((endA - startA) * j) / segments
        hole.lineTo(Math.cos(a) * rimInner, Math.sin(a) * rimInner)
      }
      for (let j = segments; j >= 0; j -= 1) {
        const a = startA + ((endA - startA) * j) / segments
        hole.lineTo(Math.cos(a) * hubOuter, Math.sin(a) * hubOuter)
      }
      hole.closePath()
      shape.holes.push(hole)
    }
  }

  const bevel = Math.min(0.025, thickness * 0.12)
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 1,
    curveSegments: 12,
  })
  // Rotate so XY 2D profile lies flat in XZ plane, centered vertically around Y=0
  geom.rotateX(Math.PI / 2)
  geom.translate(0, thickness * 0.5, 0)
  geom.computeVertexNormals()
  return geom
}

/**
 * Generates Swiss club-tooth 15T escape wheel geometry.
 */
export function createEscapeWheelGeometry(
  teeth = 15,
  outerRadius = 2.05,
  thickness = 0.22,
): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  const rootR = outerRadius * 0.62
  const step = (Math.PI * 2) / teeth

  for (let i = 0; i < teeth; i += 1) {
    const a0 = i * step
    // Asymmetrical club-tooth impulse face angled forward
    const aRootLead = a0 + step * 0.18
    const aTipHeel = a0 + step * 0.44
    const aTipToe = a0 + step * 0.58
    const aUnder = a0 + step * 0.49
    const aNextRoot = a0 + step * 0.86

    const x0 = Math.cos(a0) * rootR
    const y0 = Math.sin(a0) * rootR
    if (i === 0) shape.moveTo(x0, y0)
    else shape.lineTo(x0, y0)

    shape.lineTo(Math.cos(aRootLead) * rootR, Math.sin(aRootLead) * rootR)
    shape.lineTo(
      Math.cos(aTipHeel) * (outerRadius * 0.96),
      Math.sin(aTipHeel) * (outerRadius * 0.96),
    )
    shape.lineTo(Math.cos(aTipToe) * outerRadius, Math.sin(aTipToe) * outerRadius)
    shape.lineTo(
      Math.cos(aUnder) * (rootR + (outerRadius - rootR) * 0.42),
      Math.sin(aUnder) * (rootR + (outerRadius - rootR) * 0.42),
    )
    shape.lineTo(Math.cos(aNextRoot) * rootR, Math.sin(aNextRoot) * rootR)
  }
  shape.closePath()

  const bore = new THREE.Path()
  bore.absarc(0, 0, 0.22, 0, Math.PI * 2, true)
  shape.holes.push(bore)

  for (let s = 0; s < 3; s += 1) {
    const aStart = (s * Math.PI * 2) / 3 + 0.24
    const aEnd = ((s + 1) * Math.PI * 2) / 3 - 0.24
    const hole = new THREE.Path()
    hole.moveTo(Math.cos(aStart) * 0.44, Math.sin(aStart) * 0.44)
    for (let j = 0; j <= 6; j += 1) {
      const a = aStart + ((aEnd - aStart) * j) / 6
      hole.lineTo(Math.cos(a) * (rootR * 0.84), Math.sin(a) * (rootR * 0.84))
    }
    for (let j = 6; j >= 0; j -= 1) {
      const a = aStart + ((aEnd - aStart) * j) / 6
      hole.lineTo(Math.cos(a) * 0.44, Math.sin(a) * 0.44)
    }
    hole.closePath()
    shape.holes.push(hole)
  }

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 1,
  })
  geom.rotateX(Math.PI / 2)
  geom.translate(0, thickness * 0.5, 0)
  geom.computeVertexNormals()
  return geom
}

/**
 * Generates Swiss lever pallet fork anchor & lever arm extending toward the balance roller.
 * Lever arm extends along -X toward balance wheel (-4.45, 7.25), while the anchor mouth
 * angles slightly (-20 deg in XZ) toward the escape wheel at (3.31, 6.00).
 */
export function createPalletForkGeometry(thickness = 0.22): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  const rot = -0.35 // tilt anchor head toward escape wheel center
  const rx = (x: number, y: number) => x * Math.cos(rot) - y * Math.sin(rot)
  const ry = (x: number, y: number) => x * Math.sin(rot) + y * Math.cos(rot)

  shape.moveTo(-3.55, 0.24)
  shape.lineTo(-3.75, 0.34)
  shape.lineTo(-3.3, 0.14)
  shape.lineTo(-0.35, 0.2)
  // Upper anchor horn angled toward escape wheel
  shape.lineTo(rx(0.85, 1.38), ry(0.85, 1.38))
  shape.lineTo(rx(1.56, 1.05), ry(1.56, 1.05))
  shape.lineTo(rx(1.24, 0.7), ry(1.24, 0.7))
  shape.lineTo(rx(0.55, 0.92), ry(0.55, 0.92))
  shape.lineTo(rx(0.28, 0.0), ry(0.28, 0.0))
  // Lower anchor horn angled toward escape wheel
  shape.lineTo(rx(0.55, -0.92), ry(0.55, -0.92))
  shape.lineTo(rx(1.24, -0.7), ry(1.24, -0.7))
  shape.lineTo(rx(1.56, -1.05), ry(1.56, -1.05))
  shape.lineTo(rx(0.85, -1.38), ry(0.85, -1.38))
  shape.lineTo(-0.35, -0.2)
  shape.lineTo(-3.3, -0.14)
  shape.lineTo(-3.75, -0.34)
  shape.lineTo(-3.55, -0.24)
  shape.lineTo(-3.35, 0)
  shape.closePath()

  const pivotHole = new THREE.Path()
  pivotHole.absarc(0, 0, 0.14, 0, Math.PI * 2, true)
  shape.holes.push(pivotHole)

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 1,
  })
  geom.rotateX(Math.PI / 2)
  geom.translate(0, thickness * 0.5, 0)
  geom.computeVertexNormals()
  return geom
}

/**
 * Generates an Archimedes spiral curve geometry for the mainspring or balance hairspring.
 */
export function createSpiralSpringGeometry(
  innerR: number,
  outerR: number,
  turns: number,
  tubeRadius: number,
  height = 0.22,
): THREE.BufferGeometry {
  const points: THREE.Vector3[] = []
  const steps = Math.max(80, Math.round(turns * 44))
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps
    const angle = t * turns * Math.PI * 2
    const r = innerR + (outerR - innerR) * t
    points.push(new THREE.Vector3(Math.cos(angle) * r, 0, Math.sin(angle) * r))
  }
  const curve = new THREE.CatmullRomCurve3(points)
  const geom = new THREE.TubeGeometry(curve, steps, tubeRadius, 6, false)
  // Slightly flatten/stretch along Y to resemble rectangular watch spring ribbon
  geom.scale(1, Math.max(1, height / (tubeRadius * 2)), 1)
  geom.computeVertexNormals()
  return geom
}

/**
 * Generates a semi-circular automatic winding rotor with brushed outer heavy segment.
 */
export function createRotorGeometry(
  innerHubR = 1.65,
  outerR = 12.6,
  thickness = 0.48,
): { body: THREE.BufferGeometry; heavyRim: THREE.BufferGeometry } {
  const bodyShape = new THREE.Shape()
  const halfAngle = Math.PI * 0.46
  const startA = -halfAngle
  const endA = halfAngle

  bodyShape.absarc(0, 0, outerR * 0.84, startA, endA, false)
  bodyShape.absarc(0, 0, innerHubR, endA, startA, true)
  bodyShape.closePath()

  // Skeleton cutouts inside rotor web so movement stays visible
  for (const side of [-1, 1]) {
    const a1 = side * 0.16
    const a2 = side * 0.96
    const lo = Math.min(a1, a2)
    const hi = Math.max(a1, a2)
    const hole = new THREE.Path()
    hole.absarc(0, 0, outerR * 0.72, lo, hi, false)
    hole.absarc(0, 0, innerHubR + 1.15, hi, lo, true)
    hole.closePath()
    bodyShape.holes.push(hole)
  }

  const body = new THREE.ExtrudeGeometry(bodyShape, {
    depth: thickness * 0.7,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 1,
  })
  body.rotateX(Math.PI / 2)
  body.translate(0, thickness * 0.35, 0)
  body.computeVertexNormals()

  const rimShape = new THREE.Shape()
  rimShape.absarc(0, 0, outerR, startA - 0.04, endA + 0.04, false)
  rimShape.absarc(0, 0, outerR * 0.82, endA + 0.04, startA - 0.04, true)
  rimShape.closePath()

  const heavyRim = new THREE.ExtrudeGeometry(rimShape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.035,
    bevelSegments: 1,
  })
  heavyRim.rotateX(Math.PI / 2)
  heavyRim.translate(0, thickness * 0.5, 0)
  heavyRim.computeVertexNormals()

  return { body, heavyRim }
}

/**
 * Generates skeletonized / windowed horological bridges so gears remain clearly visible
 * even when bridges are toggled on.
 */
export function createTrainBridgeGeometry(thickness = 0.42): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  // Curved bridge plate spanning from barrel arbor over center, third, fourth, and escape arbors
  shape.moveTo(-6.2, -6.8)
  shape.quadraticCurveTo(-2.5, -8.2, 3.0, -5.6)
  shape.quadraticCurveTo(8.2, -3.2, 7.7, 2.2)
  shape.quadraticCurveTo(7.1, 6.2, 3.8, 7.2)
  shape.lineTo(1.7, 6.5)
  shape.quadraticCurveTo(4.0, 4.2, 3.8, 1.5)
  shape.quadraticCurveTo(3.4, -1.5, 0.2, -1.4)
  shape.quadraticCurveTo(-2.6, -1.3, -4.8, -3.2)
  shape.closePath()

  // Viewing cutouts over gear rims
  const cutouts: Array<[number, number, number]> = [
    [5.41, -1.97, 1.35],
    [5.83, 2.77, 1.25],
    [-2.5, -4.8, 1.4],
  ]
  for (const [cx, cz, r] of cutouts) {
    const hole = new THREE.Path()
    hole.absarc(cx, cz, r, 0, Math.PI * 2, true)
    shape.holes.push(hole)
  }

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 1,
  })
  geom.rotateX(Math.PI / 2)
  geom.translate(0, thickness * 0.5, 0)
  geom.computeVertexNormals()
  return geom
}

export function createBalanceCockGeometry(thickness = 0.4): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  // Classic CB-216 balance cock spanning from mainplate rim (-12.5, 6.2) to balance pivot (-4.45, 7.25)
  shape.moveTo(-12.2, 4.4)
  shape.quadraticCurveTo(-13.1, 6.6, -11.4, 8.6)
  shape.quadraticCurveTo(-7.8, 8.9, -4.1, 8.4)
  shape.absarc(-4.45, 7.25, 1.4, Math.PI * 0.35, -Math.PI * 0.45, true)
  shape.quadraticCurveTo(-7.8, 5.8, -10.4, 4.2)
  shape.closePath()

  const centerCap = new THREE.Path()
  centerCap.absarc(-4.45, 7.25, 0.55, 0, Math.PI * 2, true)
  shape.holes.push(centerCap)

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 1,
  })
  geom.rotateX(Math.PI / 2)
  geom.translate(0, thickness * 0.5, 0)
  geom.computeVertexNormals()
  return geom
}

/**
 * Generates tapered horological watch hand geometry pointing along -Z (12 o'clock)
 * with hub centered at (0, 0).
 */
export function createWatchHandGeometry(
  length: number,
  baseWidth: number,
  tipWidth: number,
  tailLength: number,
  thickness = 0.055,
  bevel = false,
): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  // Counter-clockwise winding in XY so rotateX(PI/2) points tip cleanly along -Z (12 o'clock)
  shape.moveTo(-baseWidth * 0.42, tailLength)
  shape.lineTo(-baseWidth * 0.5, 0)
  shape.lineTo(-tipWidth * 0.5, -length)
  shape.lineTo(0, -length - tipWidth * 1.1)
  shape.lineTo(tipWidth * 0.5, -length)
  shape.lineTo(baseWidth * 0.5, 0)
  shape.lineTo(baseWidth * 0.42, tailLength)
  shape.closePath()

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: bevel,
    bevelThickness: bevel ? 0.008 : 0,
    bevelSize: bevel ? 0.008 : 0,
    bevelSegments: bevel ? 1 : 0,
  })
  geom.rotateX(Math.PI / 2)
  geom.translate(0, thickness * 0.5, 0)
  geom.computeVertexNormals()
  return geom
}

/**
 * Generates compact curved pallet cock bridge spanning over the pallet fork pivot.
 */
export function createPalletCockGeometry(thickness = 0.28): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  shape.moveTo(-1.15, 6.7)
  shape.quadraticCurveTo(-0.15, 6.35, 1.9, 7.65)
  shape.quadraticCurveTo(2.15, 8.6, 1.1, 8.95)
  shape.quadraticCurveTo(-0.4, 8.2, -1.25, 7.65)
  shape.closePath()

  const jewelHole = new THREE.Path()
  jewelHole.absarc(-0.15, 7.35, 0.28, 0, Math.PI * 2, true)
  shape.holes.push(jewelHole)

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 1,
  })
  geom.rotateX(Math.PI / 2)
  geom.translate(0, thickness * 0.5, 0)
  geom.computeVertexNormals()
  return geom
}

/**
 * Generates Twin-Pawl Lever Y-pawl arm & automatic winding framework plate.
 */
export function createTwinPawlBridgeGeometry(thickness = 0.24): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  shape.moveTo(-2.6, -0.3)
  shape.quadraticCurveTo(-3.4, -2.5, -2.8, -5.2)
  shape.lineTo(-1.2, -5.0)
  shape.quadraticCurveTo(-1.3, -2.6, -0.5, -0.8)
  shape.lineTo(1.2, -0.5)
  shape.lineTo(1.1, 0.4)
  shape.closePath()

  const centerHole = new THREE.Path()
  centerHole.absarc(0, 0, 0.72, 0, Math.PI * 2, true)
  shape.holes.push(centerHole)

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 1,
  })
  geom.rotateX(Math.PI / 2)
  geom.translate(0, thickness * 0.5, 0)
  geom.computeVertexNormals()
  return geom
}

/**
 * Generates a CB-216 Ø 28.5 mm dial disc with center hand-tube bore and 3 o'clock (-X) date aperture.
 */
export function createDialPlateGeometry(
  outerRadius = 14.25,
  thickness = 0.4,
): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  shape.absarc(0, 0, outerRadius, 0, Math.PI * 2, false)

  const centerBore = new THREE.Path()
  centerBore.absarc(0, 0, 0.95, 0, Math.PI * 2, true)
  shape.holes.push(centerBore)

  // 3 o'clock date window on dial side (-X)
  const dateWin = new THREE.Path()
  dateWin.moveTo(-11.2, -1.25)
  dateWin.lineTo(-7.2, -1.25)
  dateWin.lineTo(-7.2, 1.25)
  dateWin.lineTo(-11.2, 1.25)
  dateWin.closePath()
  shape.holes.push(dateWin)

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 1,
    curveSegments: 48,
  })
  geom.rotateX(Math.PI / 2)
  geom.translate(0, thickness * 0.5, 0)
  geom.computeVertexNormals()
  return geom
}

/**
 * Generates a machined watchmaker mainplate outer shoulder rim (recessed gear well wall)
 * centered in XZ with thickness along Y.
 */
export function createMainplateRimGeometry(
  outerR = 13.7,
  innerWellR = 11.95,
  height = 0.86,
): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false)

  const wellHole = new THREE.Path()
  wellHole.absarc(0, 0, innerWellR, 0, Math.PI * 2, true)
  shape.holes.push(wellHole)

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 2,
    curveSegments: 64,
  })
  geom.rotateX(Math.PI / 2)
  geom.translate(0, height * 0.5, 0)
  geom.computeVertexNormals()
  return geom
}

/**
 * Generates a thin lume inlay strip seated cleanly along the dial-facing side (-Y) of a watch hand.
 */
export function createHandLumeGeometry(
  startDist: number,
  endDist: number,
  width: number,
  thickness = 0.03,
): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  // Counter-clockwise winding in XY
  shape.moveTo(-width * 0.5, -startDist)
  shape.lineTo(-width * 0.38, -endDist)
  shape.lineTo(width * 0.38, -endDist)
  shape.lineTo(width * 0.5, -startDist)
  shape.closePath()

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
  })
  geom.rotateX(Math.PI / 2)
  geom.translate(0, thickness * 0.5, 0)
  geom.computeVertexNormals()
  return geom
}

/**
 * Generates the distinct tip segment of a sweep seconds hand (-Z pointer tip).
 */
export function createSecondsTipGeometry(
  startDist = 7.4,
  endDist = 11.5,
  baseWidth = 0.14,
  tipWidth = 0.07,
  thickness = 0.035,
  bevel = false,
): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  // Counter-clockwise winding in XY
  shape.moveTo(-baseWidth * 0.5, -startDist)
  shape.lineTo(-tipWidth * 0.5, -endDist)
  shape.lineTo(0, -endDist - tipWidth * 1.1)
  shape.lineTo(tipWidth * 0.5, -endDist)
  shape.lineTo(baseWidth * 0.5, -startDist)
  shape.closePath()

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: bevel,
    bevelThickness: bevel ? 0.006 : 0,
    bevelSize: bevel ? 0.006 : 0,
    bevelSegments: bevel ? 1 : 0,
  })
  geom.rotateX(Math.PI / 2)
  geom.translate(0, thickness * 0.5, 0)
  geom.computeVertexNormals()
  return geom
}

export interface HandStyleColors {
  label: string
  hourMinuteBody: string
  lumeInlay: string
  lumeEmissive: string
  lumeEmissiveIntensity: number
  secondsShaft: string
  secondsTip: string
  capColor: string
}

export type HandFinishChoice =
  | 'rhodium_lume'
  | 'blued_steel'
  | 'gilt_gold'
  | 'coral_tip'
  | 'rose_gold'
  | 'obsidian_lume'

export const HAND_FINISH_OPTIONS: Array<{
  id: HandFinishChoice
  label: string
  colors: HandStyleColors
}> = [
  {
    id: 'rhodium_lume',
    label: 'Rhodium + Lume',
    colors: {
      label: 'Rhodium + Lume',
      hourMinuteBody: '#E8EEF5',
      lumeInlay: '#BEE3F8',
      lumeEmissive: '#BEE3F8',
      lumeEmissiveIntensity: 0.25,
      secondsShaft: '#E2BE72',
      secondsTip: '#F06449',
      capColor: '#F1F5F9',
    },
  },
  {
    id: 'blued_steel',
    label: 'Blued Steel',
    colors: {
      label: 'Blued Steel',
      hourMinuteBody: '#2563EB',
      lumeInlay: '#93C5FD',
      lumeEmissive: '#60A5FA',
      lumeEmissiveIntensity: 0.14,
      secondsShaft: '#2563EB',
      secondsTip: '#DC2626',
      capColor: '#1D4ED8',
    },
  },
  {
    id: 'gilt_gold',
    label: 'Gilt Gold',
    colors: {
      label: 'Gilt Gold',
      hourMinuteBody: '#DFB864',
      lumeInlay: '#FEF3C7',
      lumeEmissive: '#FDE68A',
      lumeEmissiveIntensity: 0.22,
      secondsShaft: '#DFB864',
      secondsTip: '#F06449',
      capColor: '#E8C97A',
    },
  },
  {
    id: 'coral_tip',
    label: 'Coral Tip',
    colors: {
      label: 'Coral Tip',
      hourMinuteBody: '#E8EEF5',
      lumeInlay: '#E2E8F0',
      lumeEmissive: '#BEE3F8',
      lumeEmissiveIntensity: 0.18,
      secondsShaft: '#F06449',
      secondsTip: '#F06449',
      capColor: '#F06449',
    },
  },
  {
    id: 'rose_gold',
    label: 'Rose Gold',
    colors: {
      label: 'Rose Gold',
      hourMinuteBody: '#D59E8C',
      lumeInlay: '#FDE68A',
      lumeEmissive: '#FCD34D',
      lumeEmissiveIntensity: 0.18,
      secondsShaft: '#D59E8C',
      secondsTip: '#E75B55',
      capColor: '#C99281',
    },
  },
  {
    id: 'obsidian_lume',
    label: 'Obsidian + Lume',
    colors: {
      label: 'Obsidian + Lume',
      hourMinuteBody: '#24272D',
      lumeInlay: '#7CC4FA',
      lumeEmissive: '#7CC4FA',
      lumeEmissiveIntensity: 0.3,
      secondsShaft: '#24272D',
      secondsTip: '#7CC4FA',
      capColor: '#374151',
    },
  },
]

export function getHandStyleColors(finish: HandFinishChoice): HandStyleColors {
  return (
    HAND_FINISH_OPTIONS.find((opt) => opt.id === finish)?.colors ??
    HAND_FINISH_OPTIONS[0].colors
  )
}

/**
 * Generates a 316L round watch case mid-case housing with 20 mm lugs (12 & 6 o'clock).
 */
export function createCaseHousingGeometry(
  innerR = 14.35,
  outerR = 17.6,
  height = 5.4,
): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false)

  const innerHole = new THREE.Path()
  innerHole.absarc(0, 0, innerR, 0, Math.PI * 2, true)
  shape.holes.push(innerHole)

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.14,
    bevelSegments: 2,
    curveSegments: 48,
  })
  geom.rotateX(Math.PI / 2)
  geom.translate(0, height * 0.5, 0)
  geom.computeVertexNormals()
  return geom
}

export interface MovementPaletteConfig {
  barrel: string
  centerWheel: string
  thirdWheel: string
  fourthWheel: string
  escapeWheel: string
  palletFork: string
  balanceWheel: string
  ratchet: string
  click: string
  crownWheel: string
  mainspring: string
  hairspring: string
  screw: string
  bridge: string
  mainplate: string
  rotor: string
  rotorRim: string
  crown: string
  jewel: string
  hand: string
  secondsHand: string
  metalnessWheel: number
  roughnessWheel: number
  metalnessBridge: number
  roughnessBridge: number
}

export function getMovementPalette(
  mode: 'educational' | 'realistic',
): MovementPaletteConfig {
  if (mode === 'educational') {
    return {
      barrel: EDUCATIONAL_COLORS.barrel,
      centerWheel: EDUCATIONAL_COLORS.centerWheel,
      thirdWheel: EDUCATIONAL_COLORS.thirdWheel,
      fourthWheel: EDUCATIONAL_COLORS.fourthWheel,
      escapeWheel: EDUCATIONAL_COLORS.escapeWheel,
      palletFork: EDUCATIONAL_COLORS.palletFork,
      balanceWheel: EDUCATIONAL_COLORS.balanceWheel,
      ratchet: EDUCATIONAL_COLORS.ratchet,
      click: EDUCATIONAL_COLORS.click,
      crownWheel: EDUCATIONAL_COLORS.crownWheel,
      mainspring: EDUCATIONAL_COLORS.mainspring,
      hairspring: EDUCATIONAL_COLORS.hairspring,
      screw: EDUCATIONAL_COLORS.screw,
      bridge: EDUCATIONAL_COLORS.bridge,
      mainplate: EDUCATIONAL_COLORS.mainplate,
      rotor: EDUCATIONAL_COLORS.rotor,
      rotorRim: '#6D7480',
      crown: '#666666',
      jewel: EDUCATIONAL_COLORS.jewel,
      hand: EDUCATIONAL_COLORS.hand,
      secondsHand: '#E75B55',
      metalnessWheel: 0.28,
      roughnessWheel: 0.42,
      metalnessBridge: 0.22,
      roughnessBridge: 0.56,
    }
  }
  return {
    barrel: '#C9A458',
    centerWheel: '#D4AF5A',
    thirdWheel: '#CCA44E',
    fourthWheel: '#D9B866',
    escapeWheel: '#CBD2DC',
    palletFork: '#D4DAE3',
    balanceWheel: '#D9B35C',
    ratchet: '#C7CDD6',
    click: '#B7BFC9',
    crownWheel: '#C3C9D2',
    mainspring: '#565D68',
    hairspring: '#7E8D9F',
    screw: '#1E4D8C',
    bridge: '#C4CAD2',
    mainplate: '#B4BBC4',
    rotor: '#BFC5CE',
    rotorRim: '#8D95A1',
    crown: '#C8CED6',
    jewel: '#D6336C',
    hand: '#ECEFF4',
    secondsHand: '#C8A96A',
    metalnessWheel: 0.88,
    roughnessWheel: 0.24,
    metalnessBridge: 0.84,
    roughnessBridge: 0.3,
  }
}

/**
 * Disposes an array or record of Three.js BufferGeometries cleanly.
 */
export function disposeGeometries(
  geometries: Iterable<THREE.BufferGeometry | null | undefined>,
): void {
  for (const g of geometries) {
    if (g) g.dispose()
  }
}
