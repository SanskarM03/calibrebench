/**
 * Reusable horological 3D primitives & procedural geometry builders shared across
 * all 9 dedicated WatchLab caliber components under `src/components/movements/`.
 *
 * Strictly reusable primitives ONLY — each caliber file composes its own distinct
 * real-world architecture (no generic cloned movement templates).
 *
 * Coordinate convention:
 * - 1 scene unit = 1 mm
 * - XZ horizontal plane (+Y up toward caseback, -Y toward dial)
 * - Every flat Circle/Ring/Torus uses rotation={[-Math.PI / 2, 0, 0]} cleanly.
 */

import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { CaliberEngineType, LearnableCaliberId } from '../../data/calibers'
import { computeGearPose, type BeatRateVph, type GearPose } from '../../engine/kinematics'
import { useWatchStore } from '../../store/watchStore'
import { createGearGeometry, disposeGeometries } from '../gearGeometry'

export interface MovementComponentProps {
  caliberId?: LearnableCaliberId
  mode: 'educational' | 'realistic'
  theme: 'dark' | 'light'
  explodeAmount?: number
  layerVisibility?: {
    rotor?: boolean
    bridges?: boolean
    mainplate?: boolean
  }
  selectedPartId?: string | null
  onSelectPart?: (partId: string) => void
  installedSteps?: Set<string>
  isBenchMode?: boolean
  isOperational?: boolean
  amplitudeOverrideDeg?: number
  showJewels?: boolean
}

export function stepVisible(installed: Set<string> | undefined, ...stepIds: string[]): boolean {
  if (!installed) return true
  return stepIds.some((id) => installed.has(id))
}

export function setHoverCursor(pointer: boolean): void {
  if (typeof document !== 'undefined') {
    document.body.style.cursor = pointer ? 'pointer' : 'auto'
  }
}

/**
 * Computes live 60fps deterministic GearPose directly from Zustand state for any movement subassembly.
 */
export function sampleCaliberPose(opts: {
  engineType: CaliberEngineType
  defaultBeatRateVph: BeatRateVph
  powerReserveHours: number
  isBenchMode?: boolean
  isOperational?: boolean
  amplitudeOverrideDeg?: number
}): {
  pose: GearPose
  manualCrownAngleRad: number
  crownPosition: 0 | 1 | 2
  windingActive: boolean
} {
  const s = useWatchStore.getState()
  const running = opts.isBenchMode
    ? s.assembly.benchRunning && (opts.isOperational ?? s.assembly.movementHealth.isOperational)
    : true

  const beatRate: BeatRateVph =
    s.activeTab === 'learn' && opts.engineType === 'mechanical'
      ? s.beatRateVph
      : opts.defaultBeatRateVph

  const resetAgeSec =
    s.chronoResetAtMs > 0 ? (Date.now() - s.chronoResetAtMs) / 1000 : 99

  const pose = computeGearPose({
    phase: s.phase,
    powerReservePct: s.powerReservePct,
    beatRateVph: beatRate,
    crownPosition: opts.isBenchMode ? 0 : s.crownPosition,
    isPlaying: running && (s.activeTab === 'learn' ? s.isPlaying : true),
    speedMultiplier: s.activeTab === 'learn' ? s.speedMultiplier : 1,
    manualCrownAngleRad: opts.isBenchMode ? 0 : s.manualCrownAngleRad,
    steppedEscapement: s.steppedEscapement,
    rotorAngleRad: s.rotorAngleRad,
    amplitudeOverrideDeg:
      opts.amplitudeOverrideDeg ??
      (s.assembly.installedPartIds.length > 0
        ? s.assembly.movementHealth.simulatedAmplitudeDeg
        : undefined),
    powerReserveHours: opts.powerReserveHours,
    engineType: opts.engineType,
    chronoRunning: s.chronoRunning,
    chronoElapsedSeconds: s.chronoElapsedSeconds,
    chronoResetAgeSec: resetAgeSec,
  })

  return {
    pose,
    manualCrownAngleRad: s.manualCrownAngleRad,
    crownPosition: s.crownPosition,
    windingActive: Date.now() < s.windingActivityUntilMs,
  }
}

// ---------------------------------------------------------------------------
// Procedural Specialized Horology Geometries
// ---------------------------------------------------------------------------

/**
 * Generates a Breguet overcoil balance spring: inner spiral stays flat, final outer turn
 * rises physically upward in +Y via a smooth knee curve and loops back inward toward the stud.
 */
export function createBreguetOvercoilGeometry(
  innerR = 0.45,
  outerR = 2.45,
  turns = 5.2,
  tubeRadius = 0.048,
): THREE.BufferGeometry {
  const points: THREE.Vector3[] = []
  const flatSteps = Math.round(turns * 40)
  for (let i = 0; i <= flatSteps; i += 1) {
    const t = i / flatSteps
    const angle = t * turns * Math.PI * 2
    const r = innerR + (outerR - innerR) * t
    points.push(new THREE.Vector3(Math.cos(angle) * r, 0, Math.sin(angle) * r))
  }

  // Rising Breguet terminal overcoil knee (+Y = +0.42 mm over plane, sweeping inward)
  const overcoilSteps = 34
  const startAngle = turns * Math.PI * 2
  for (let j = 1; j <= overcoilSteps; j += 1) {
    const u = j / overcoilSteps
    const angle = startAngle + u * Math.PI * 0.85
    const yLift = Math.sin(Math.min(1, u * 1.45) * (Math.PI / 2)) * 0.44
    const r = outerR * (1 - 0.34 * u)
    points.push(new THREE.Vector3(Math.cos(angle) * r, yLift, Math.sin(angle) * r))
  }

  const curve = new THREE.CatmullRomCurve3(points)
  const geom = new THREE.TubeGeometry(curve, flatSteps + overcoilSteps, tubeRadius, 6, false)
  geom.computeVertexNormals()
  return geom
}

/**
 * Generates Omega Co-Axial 3-level dual-radius star escape wheel profile.
 */
export function createCoAxialEscapeGeometry(
  outerRadius = 2.25,
  thickness = 0.18,
): THREE.BufferGeometry {
  const teeth = 8
  const shape = new THREE.Shape()
  const step = (Math.PI * 2) / teeth
  for (let i = 0; i < teeth; i += 1) {
    const a0 = i * step
    const aTip = a0 + step * 0.14
    const aBack = a0 + step * 0.32
    const aInner = a0 + step * 0.65
    if (i === 0) shape.moveTo(Math.cos(a0) * (outerRadius * 0.64), Math.sin(a0) * (outerRadius * 0.64))
    else shape.lineTo(Math.cos(a0) * (outerRadius * 0.64), Math.sin(a0) * (outerRadius * 0.64))
    shape.lineTo(Math.cos(aTip) * outerRadius, Math.sin(aTip) * outerRadius)
    shape.lineTo(Math.cos(aBack) * (outerRadius * 0.9), Math.sin(aBack) * (outerRadius * 0.9))
    shape.lineTo(Math.cos(aInner) * (outerRadius * 0.62), Math.sin(aInner) * (outerRadius * 0.62))
  }
  shape.closePath()

  const bore = new THREE.Path()
  bore.absarc(0, 0, 0.24, 0, Math.PI * 2, true)
  shape.holes.push(bore)

  for (let s = 0; s < 3; s += 1) {
    const sa = (s * Math.PI * 2) / 3 + 0.22
    const ea = ((s + 1) * Math.PI * 2) / 3 - 0.22
    const cut = new THREE.Path()
    cut.absarc(0, 0, outerRadius * 0.5, sa, ea, false)
    cut.absarc(0, 0, outerRadius * 0.24, ea, sa, true)
    cut.closePath()
    shape.holes.push(cut)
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
 * Generates Rolex Chronergy hollow-lattice skeletonized escape wheel geometry.
 */
export function createChronergyEscapeGeometry(
  outerRadius = 2.15,
  thickness = 0.2,
): THREE.BufferGeometry {
  const teeth = 15
  const shape = new THREE.Shape()
  const step = (Math.PI * 2) / teeth
  for (let i = 0; i < teeth; i += 1) {
    const a0 = i * step
    const aHook = a0 + step * 0.28
    const aTip = a0 + step * 0.44
    const aDrop = a0 + step * 0.72
    const rx = (r: number, a: number) => Math.cos(a) * r
    const ry = (r: number, a: number) => Math.sin(a) * r
    if (i === 0) shape.moveTo(rx(outerRadius * 0.72, a0), ry(outerRadius * 0.72, a0))
    else shape.lineTo(rx(outerRadius * 0.72, a0), ry(outerRadius * 0.72, a0))
    shape.lineTo(rx(outerRadius * 0.94, aHook), ry(outerRadius * 0.94, aHook))
    shape.lineTo(rx(outerRadius, aTip), ry(outerRadius, aTip))
    shape.lineTo(rx(outerRadius * 0.74, aDrop), ry(outerRadius * 0.74, aDrop))
  }
  shape.closePath()

  const bore = new THREE.Path()
  bore.absarc(0, 0, 0.22, 0, Math.PI * 2, true)
  shape.holes.push(bore)

  // Thin openworked lattice openings (3 wide windows)
  for (let s = 0; s < 3; s += 1) {
    const sa = (s * Math.PI * 2) / 3 + 0.16
    const ea = ((s + 1) * Math.PI * 2) / 3 - 0.16
    const w = new THREE.Path()
    w.absarc(0, 0, outerRadius * 0.65, sa, ea, false)
    w.absarc(0, 0, 0.36, ea, sa, true)
    w.closePath()
    shape.holes.push(w)
  }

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
 * Generates an asymmetrical heart-shaped chronograph zero-reset cam (Adolphe Nicole profile).
 */
export function createHeartCamGeometry(
  radius = 1.45,
  thickness = 0.34,
): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  const steps = 40
  for (let i = 0; i <= steps; i += 1) {
    const t = (i / steps) * Math.PI * 2
    // Cardioid/heart horological cam lobe: narrow cusp on -Z (+X/Y oriented), wide base opposite
    const r = radius * (0.62 + 0.38 * Math.cos(t) + 0.12 * Math.cos(2 * t))
    const x = Math.sin(t) * r * 0.86
    const y = Math.cos(t) * r
    if (i === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  shape.closePath()

  const arbor = new THREE.Path()
  arbor.absarc(0, 0, 0.3, 0, Math.PI * 2, true)
  shape.holes.push(arbor)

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
 * Generates an authentic Seiko V-shaped twin-pawl Magic Lever arm.
 */
export function createVMagicLeverGeometry(thickness = 0.24): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  // Right arm (pulling pawl) + left arm (pushing pawl) meeting at eccentric cam ring
  shape.moveTo(-0.7, 0.45)
  shape.lineTo(2.4, 2.2)
  shape.lineTo(2.65, 1.85)
  shape.lineTo(0.35, 0.15)
  shape.lineTo(0.35, -0.15)
  shape.lineTo(2.65, -1.85)
  shape.lineTo(2.4, -2.2)
  shape.lineTo(-0.7, -0.45)
  shape.lineTo(-1.15, 0)
  shape.closePath()

  const hole = new THREE.Path()
  hole.absarc(-0.35, 0, 0.42, 0, Math.PI * 2, true)
  shape.holes.push(hole)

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
 * Generates Grand Seiko 9R65 unidirectional 3-arm low-inertia Glide Wheel.
 */
export function createGlideWheelGeometry(
  outerRadius = 2.65,
  thickness = 0.28,
): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  shape.absarc(0, 0, outerRadius, 0, Math.PI * 2, false)

  const bore = new THREE.Path()
  bore.absarc(0, 0, 0.26, 0, Math.PI * 2, true)
  shape.holes.push(bore)

  for (let i = 0; i < 3; i += 1) {
    const sa = (i * Math.PI * 2) / 3 + 0.14
    const ea = ((i + 1) * Math.PI * 2) / 3 - 0.14
    const win = new THREE.Path()
    win.absarc(0, 0, outerRadius * 0.78, sa, ea, false)
    win.absarc(0, 0, 0.52, ea, sa, true)
    win.closePath()
    shape.holes.push(win)
  }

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
 * Generates a skeletonized openworked watch rotor (cuts 3 broad architectural windows).
 */
export function createCutoutRotorGeometry(
  innerR = 1.65,
  outerR = 12.6,
  thickness = 0.44,
  windowCount = 3,
): THREE.BufferGeometry {
  const arcSpan = Math.PI * 0.94
  const start = -arcSpan * 0.5
  const end = arcSpan * 0.5
  const shape = new THREE.Shape()
  shape.absarc(0, 0, outerR, start, end, false)
  shape.absarc(0, 0, innerR, end, start, true)
  shape.closePath()

  for (let i = 0; i < windowCount; i += 1) {
    const sa = start + (i / windowCount) * arcSpan + 0.11
    const ea = start + ((i + 1) / windowCount) * arcSpan - 0.11
    const win = new THREE.Path()
    win.absarc(0, 0, outerR * 0.82, sa, ea, false)
    win.absarc(0, 0, innerR + 1.1, ea, sa, true)
    win.closePath()
    shape.holes.push(win)
  }

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 1,
    curveSegments: 36,
  })
  geom.rotateX(Math.PI / 2)
  geom.translate(0, thickness * 0.5, 0)
  geom.computeVertexNormals()
  return geom
}

/**
 * U-shaped asymmetrical notched stator yoke framing a Lavet stepper rotor opening.
 */
export function createUStatorGeometry(
  length = 8.4,
  width = 3.2,
  rotorHoleRadius = 1.25,
  thickness = 0.36,
): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  const hl = length / 2
  const hw = width / 2
  shape.moveTo(-hl, -hw)
  shape.lineTo(hl, -hw)
  shape.lineTo(hl, hw)
  shape.lineTo(-hl, hw)
  shape.closePath()

  const hole = new THREE.Path()
  hole.absarc(0, 0, rotorHoleRadius, 0, Math.PI * 2, true)
  shape.holes.push(hole)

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

// ---------------------------------------------------------------------------
// Reusable React Three Fiber Primitive Components
// ---------------------------------------------------------------------------

export function SlottedScrew({
  position,
  rotationY = 0,
  color = '#1E4D8C',
  radius = 0.38,
}: {
  position: [number, number, number]
  rotationY?: number
  color?: string
  radius?: number
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh>
        <cylinderGeometry args={[radius, radius, 0.14, 18]} />
        <meshStandardMaterial color={color} metalness={0.86} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.08, 0]}>
        <boxGeometry args={[radius * 1.65, 0.04, radius * 0.28]} />
        <meshStandardMaterial color="#121417" roughness={0.85} />
      </mesh>
    </group>
  )
}

export function RubyJewelCup({
  position,
  color = '#D6336C',
  radius = 0.42,
  onClick,
}: {
  position: [number, number, number]
  color?: string
  radius?: number
  onClick?: () => void
}) {
  return (
    <group
      position={position}
      onClick={
        onClick
          ? (e) => {
              e.stopPropagation()
              onClick()
            }
          : undefined
      }
      onPointerOver={onClick ? () => setHoverCursor(true) : undefined}
      onPointerOut={onClick ? () => setHoverCursor(false) : undefined}
    >
      <mesh>
        <cylinderGeometry args={[radius + 0.12, radius + 0.14, 0.1, 20]} />
        <meshStandardMaterial color="#DFB864" metalness={0.88} roughness={0.22} />
      </mesh>
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[radius, radius, 0.14, 20]} />
        <meshPhysicalMaterial color={color} transparent opacity={0.88} roughness={0.12} />
      </mesh>
    </group>
  )
}

/**
 * Exposed wound enameled copper electromagnetic coil bobbin (#B87333) on laminated core feet.
 */
export function WoundCopperCoil({
  position,
  rotationY = 0,
  length = 4.6,
  radius = 1.05,
  pulseGlow = 0,
  onClick,
}: {
  position: [number, number, number]
  rotationY?: number
  length?: number
  radius?: number
  pulseGlow?: number
  onClick?: () => void
}) {
  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={
        onClick
          ? (e) => {
              e.stopPropagation()
              onClick()
            }
          : undefined
      }
      onPointerOver={onClick ? () => setHoverCursor(true) : undefined}
      onPointerOut={onClick ? () => setHoverCursor(false) : undefined}
    >
      {/* Laminated permalloy iron core bar extending into stator */}
      <mesh position={[0, -0.1, 0]} castShadow>
        <boxGeometry args={[length + 2.2, 0.34, radius * 1.15]} />
        <meshStandardMaterial color="#94A3B8" metalness={0.85} roughness={0.26} />
      </mesh>
      {/* Copper wire core cylinder */}
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[radius * 0.92, radius * 0.92, length, 24]} />
        <meshStandardMaterial
          color="#B87333"
          metalness={0.78}
          roughness={0.3}
          emissive="#F59E0B"
          emissiveIntensity={pulseGlow * 0.45}
        />
      </mesh>
      {/* Fine copper winding ribs */}
      {Array.from({ length: 11 }).map((_, idx) => {
        const x = -length * 0.45 + (idx / 10) * (length * 0.9)
        return (
          <mesh key={idx} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
            <torusGeometry args={[radius * 0.92, 0.08, 8, 24]} />
            <meshStandardMaterial
              color="#C87E3C"
              metalness={0.82}
              roughness={0.26}
              emissive="#FBBF24"
              emissiveIntensity={pulseGlow * 0.5}
            />
          </mesh>
        )
      })}
      {/* Plastic bobbin end flanges */}
      {[-1, 1].map((sgn) => (
        <mesh
          key={sgn}
          position={[sgn * (length * 0.5 + 0.12), 0, 0]}
          rotation={[0, 0, Math.PI / 2]}
        >
          <cylinderGeometry args={[radius * 1.12, radius * 1.12, 0.18, 24]} />
          <meshStandardMaterial color="#1E293B" roughness={0.65} />
        </mesh>
      ))}
    </group>
  )
}

/**
 * Green FR4 Fiberglass PCB with metallic gold copper traces, contact pads & black 15-stage CMOS IC chip.
 */
export function GreenPCBWithIC({
  position,
  rotationY = 0,
  width = 8.4,
  depth = 5.2,
  pulseGlow = 0,
  onClick,
}: {
  position: [number, number, number]
  rotationY?: number
  width?: number
  depth?: number
  pulseGlow?: number
  onClick?: () => void
}) {
  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={
        onClick
          ? (e) => {
              e.stopPropagation()
              onClick()
            }
          : undefined
      }
      onPointerOver={onClick ? () => setHoverCursor(true) : undefined}
      onPointerOut={onClick ? () => setHoverCursor(false) : undefined}
    >
      {/* FR4 Emerald PCB slab */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[width, 0.28, depth]} />
        <meshStandardMaterial color="#155E3A" roughness={0.45} metalness={0.18} />
      </mesh>
      {/* Gold PCB signal traces */}
      {[-1.4, -0.5, 0.5, 1.4].map((tz, i) => (
        <mesh key={i} position={[0, 0.16, tz]}>
          <boxGeometry args={[width * 0.78, 0.04, 0.14]} />
          <meshStandardMaterial
            color="#E3C068"
            metalness={0.9}
            roughness={0.18}
            emissive="#FBBF24"
            emissiveIntensity={pulseGlow * 0.75}
          />
        </mesh>
      ))}
      {/* Black epoxy CMOS Divider IC + silver gull-wing pins */}
      <mesh position={[0, 0.34, 0]} castShadow>
        <boxGeometry args={[width * 0.42, 0.38, depth * 0.52]} />
        <meshStandardMaterial color="#111827" roughness={0.42} metalness={0.15} />
      </mesh>
      {[-0.9, -0.3, 0.3, 0.9].map((px, i) => (
        <mesh key={i} position={[px, 0.22, 0]}>
          <boxGeometry args={[0.16, 0.14, depth * 0.68]} />
          <meshStandardMaterial color="#E2E8F0" metalness={0.92} roughness={0.16} />
        </mesh>
      ))}
    </group>
  )
}

/**
 * Shiny cylindrical vacuum-sealed 32,768 Hz quartz tuning-fork canister with wire leads.
 */
export function QuartzCrystalCanister({
  position,
  rotationY = 0,
  onClick,
}: {
  position: [number, number, number]
  rotationY?: number
  onClick?: () => void
}) {
  return (
    <group
      position={position}
      rotation={[0, rotationY, 0]}
      onClick={
        onClick
          ? (e) => {
              e.stopPropagation()
              onClick()
            }
          : undefined
      }
      onPointerOver={onClick ? () => setHoverCursor(true) : undefined}
      onPointerOut={onClick ? () => setHoverCursor(false) : undefined}
    >
      <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.78, 0.78, 4.4, 24]} />
        <meshStandardMaterial color="#E2E8F0" metalness={0.92} roughness={0.15} />
      </mesh>
      <mesh position={[-2.2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.76, 0.76, 0.3, 24]} />
        <meshStandardMaterial color="#1E293B" roughness={0.5} />
      </mesh>
      {/* Twin crystal leads */}
      {[-0.28, 0.28].map((lz, i) => (
        <mesh key={i} position={[-2.75, -0.05, lz]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.08, 0.08, 0.95, 8]} />
          <meshStandardMaterial color="#E3C068" metalness={0.9} roughness={0.2} />
        </mesh>
      ))}
    </group>
  )
}

/**
 * Silver-oxide coin battery (e.g., SR920SW / SR936SW) held inside a spring stainless `+` clamp.
 */
export function CoinBatteryWithClip({
  position,
  radius = 4.4,
  thickness = 0.95,
  label = 'SR920SW',
  onClick,
}: {
  position: [number, number, number]
  radius?: number
  thickness?: number
  label?: string
  onClick?: () => void
}) {
  return (
    <group
      position={position}
      name={label}
      onClick={
        onClick
          ? (e) => {
              e.stopPropagation()
              onClick()
            }
          : undefined
      }
      onPointerOver={onClick ? () => setHoverCursor(true) : undefined}
      onPointerOut={onClick ? () => setHoverCursor(false) : undefined}
    >
      {/* Coin cell drum */}
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius, thickness, 36]} />
        <meshStandardMaterial color="#E5E7EB" metalness={0.92} roughness={0.16} />
      </mesh>
      {/* Crisp insulating gasket ring flat on top face (XZ) */}
      <mesh position={[0, thickness * 0.51, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[radius * 0.84, radius * 0.96, 36]} />
        <meshStandardMaterial color="#334155" roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
      {/* Spring metal + battery retention clip bridging across */}
      <mesh position={[0, thickness * 0.58, 0]} castShadow>
        <boxGeometry args={[radius * 1.9, 0.14, 1.35]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.86} roughness={0.22} />
      </mesh>
    </group>
  )
}

/**
 * Shared disposable helper hook for simple local geometry dictionaries inside caliber modules.
 */
export function useDisposedGeometries<T extends Record<string, THREE.BufferGeometry>>(
  factory: () => T,
): T {
  const geos = useMemo(factory, [])
  useEffect(() => () => disposeGeometries(Object.values(geos)), [geos])
  return geos
}

/**
 * Convenience helper for stepped wheel stacks across several calibers.
 */
export function createStandardWheelGeos() {
  return {
    gear36: createGearGeometry(36, 4.2, 3.85, 0.28, 6, 0.3),
  }
}
