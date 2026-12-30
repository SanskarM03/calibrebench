/**
 * Live Synchronized 3D & 2D Watch/Movement Preview for the CalibreBench Node Builder.
 *
 * Strictly obeys AGENTS.md rules:
 * - Zero rigid-body physics; deterministic kinematics derived from master `phase` clock.
 * - All discs, gears, plates, bezels & sapphire crystal lie strictly flat in XZ plane (`rotation.x = -Math.PI / 2`).
 * - Procedural Three.js geometries & CanvasTextures are cleanly disposed on change/unmount.
 * - Automatic WebGL fallback renders an interactive 2D Canvas schematic driven by computed node specs.
 */

import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { findCase, findCaseFinish, findDial, findHandShape } from '../data/partsCatalog'
import { drawDialToCanvas } from '../engine/dialCompositor'
import { computeGearPose, type BeatRateVph } from '../engine/kinematics'
import { useWatchStore, type MaterialMode, type ThemeMode } from '../store/watchStore'
import type { CustomWatchBlueprint } from '../types/nodeGraph'
import {
  createEscapeWheelGeometry,
  createGearGeometry,
  createHandLumeGeometry,
  createSecondsTipGeometry,
  createSpiralSpringGeometry,
  createWatchHandGeometry,
  disposeGeometries,
  getHandStyleColors,
  getMovementPalette,
} from './gearGeometry'
import { OrbitalTourbillonAssembly } from './HauteCaliber3D'
import {
  CoinBatteryWithClip,
  createCutoutRotorGeometry,
  createDualImpulseEscapeGeometry,
  createGlideWheelGeometry,
  createHeartCamGeometry,
  createHollowLatticeEscapeGeometry,
  createRaisedOvercoilGeometry,
  createTwinPawlLeverGeometry,
  GreenPCBWithIC,
  QuartzCrystalCanister,
  RubyJewelCup,
  SlottedScrew,
  WoundCopperCoil,
} from './movements/sharedParts'
import {
  MachinedMainplate,
  SapphireExhibitionGlass,
  WorkbenchGrounding,
} from './MovementParts3D'
import { WebGLViewportGuard } from './WebGLViewportGuard'

interface StagePlacement {
  x: number
  z: number
  outerR: number
  rootR: number
  pinionOuterR: number
}

function computeStagePlacements(spec: CustomWatchBlueprint): StagePlacement[] {
  const count = spec.stages.length
  if (count === 0) return []
  const barrelOrigin: [number, number] = [-4.9, -4.4]
  const arcTargets: Array<[number, number]> = [
    [0.0, -0.4],
    [4.9, -1.6],
    [5.4, 3.1],
    [2.6, 6.2],
  ]

  const out: StagePlacement[] = []
  let prevX = barrelOrigin[0]
  let prevZ = barrelOrigin[1]
  for (let i = 0; i < count; i += 1) {
    const st = spec.stages[i]
    const outerR = Math.max(1.85, Math.min(4.6, st.driverTeeth * 0.058))
    const rootR = Math.max(1.5, outerR - 0.28)
    const pinionOuterR = Math.max(0.45, Math.min(1.45, st.pinionTeeth * 0.082))

    let x: number
    let z: number
    if (i < arcTargets.length) {
      ;[x, z] = arcTargets[i]
    } else {
      const ang = (i / Math.max(4, count)) * Math.PI * 1.4 - Math.PI * 0.3
      x = Math.cos(ang) * 5.8
      z = Math.sin(ang) * 5.8
    }
    // Slight nudge away from previous hub so gears never clip center posts
    if (Math.hypot(x - prevX, z - prevZ) < outerR * 0.65) {
      x += 2.2
    }
    out.push({ x, z, outerR, rootR, pinionOuterR })
    prevX = x
    prevZ = z
  }
  return out
}

function materialHex(mat: 'brass' | 'steel' | 'rose_gold' | 'rhodium' | 'blackened'): string {
  switch (mat) {
    case 'brass':
      return '#DFB864'
    case 'rose_gold':
      return '#DDA08E'
    case 'blackened':
      return '#2D3440'
    case 'steel':
    case 'rhodium':
    default:
      return '#C6CCD5'
  }
}

function createLugProfileGeometry(
  rootZ: number,
  tipZ: number,
  startY: number,
  endY: number,
  widthX: number,
): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  shape.moveTo(rootZ, startY)
  shape.lineTo(tipZ - 0.6, endY + 0.5)
  shape.quadraticCurveTo(tipZ, endY + 0.1, tipZ, endY)
  shape.lineTo(rootZ, -startY * 0.75)
  shape.closePath()
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: widthX,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.1,
    bevelSegments: 2,
  })
  geom.translate(0, 0, -widthX / 2)
  geom.rotateY(-Math.PI / 2)
  geom.computeVertexNormals()
  return geom
}

function createStudioRing(
  innerR: number,
  outerR: number,
  height: number,
): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false)
  const hole = new THREE.Path()
  hole.absarc(0, 0, Math.max(0.5, innerR), 0, Math.PI * 2, true)
  shape.holes.push(hole)
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.1,
    bevelSegments: 2,
    curveSegments: 48,
  })
  geom.rotateX(Math.PI / 2)
  geom.translate(0, height * 0.5, 0)
  geom.computeVertexNormals()
  return geom
}

function createRectCaseFrame(
  w: number,
  h: number,
  iw: number,
  ih: number,
  depth: number,
): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  const hw = w / 2
  const hh = h / 2
  const r = 1.2
  shape.moveTo(-hw + r, -hh)
  shape.lineTo(hw - r, -hh)
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r)
  shape.lineTo(hw, hh - r)
  shape.quadraticCurveTo(hw, hh, hw - r, hh)
  shape.lineTo(-hw + r, hh)
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r)
  shape.lineTo(-hw, -hh + r)
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh)
  shape.closePath()

  const hole = new THREE.Path()
  hole.moveTo(-iw / 2, -ih / 2)
  hole.lineTo(iw / 2, -ih / 2)
  hole.lineTo(iw / 2, ih / 2)
  hole.lineTo(-iw / 2, ih / 2)
  hole.closePath()
  shape.holes.push(hole)

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.1,
    bevelSegments: 2,
  })
  geom.rotateX(Math.PI / 2)
  geom.translate(0, depth * 0.5, 0)
  geom.computeVertexNormals()
  return geom
}

function createNormalizedRectDialFace(
  widthMm: number,
  heightMm: number,
): THREE.BufferGeometry {
  const hw = widthMm / 2
  const hh = heightMm / 2
  const r = 1.1
  const shape = new THREE.Shape()
  shape.moveTo(-hw + r, -hh)
  shape.lineTo(hw - r, -hh)
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r)
  shape.lineTo(hw, hh - r)
  shape.quadraticCurveTo(hw, hh, hw - r, hh)
  shape.lineTo(-hw + r, hh)
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r)
  shape.lineTo(-hw, -hh + r)
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh)
  shape.closePath()

  const geom = new THREE.ShapeGeometry(shape, 12)
  const pos = geom.attributes.position
  const uv = geom.attributes.uv
  for (let i = 0; i < pos.count; i += 1) {
    uv.setXY(i, (pos.getX(i) + hw) / widthMm, (pos.getY(i) + hh) / heightMm)
  }
  uv.needsUpdate = true
  geom.rotateX(-Math.PI / 2)
  geom.computeVertexNormals()
  return geom
}

function DynamicMovementAssembly3D({
  spec,
  phaseRef,
  playing,
  explodeAmount,
  hasErrors,
  materialMode,
  theme,
}: {
  spec: CustomWatchBlueprint
  phaseRef: React.MutableRefObject<number>
  playing: boolean
  explodeAmount: number
  hasErrors: boolean
  materialMode: MaterialMode
  theme: ThemeMode
}) {
  const palette = getMovementPalette(materialMode)
  const placements = useMemo(() => computeStagePlacements(spec), [spec])
  const barrelOuterR = Math.max(3.6, Math.min(6.4, spec.barrelDiameterMm / 2))

  // Build dynamic procedural geometries whenever wired node specs change; dispose cleanly!
  const dynamicGeos = useMemo(() => {
    const barrelDrum = createGearGeometry(
      72,
      barrelOuterR,
      barrelOuterR - 0.35,
      0.95,
      0,
    )
    const ratchetWheel = createGearGeometry(
      36,
      barrelOuterR * 0.72,
      barrelOuterR * 0.58,
      0.26,
      0,
    )
    const mainspringSpiral = createSpiralSpringGeometry(0.95, barrelOuterR * 0.78, 5, 0.08, 0.48)
    const stageWheels = spec.stages.map((st, idx) => {
      const p = placements[idx]
      return {
        wheel: createGearGeometry(st.driverTeeth, p.outerR, p.rootR, 0.28, 5, 0.28),
        pinion: createGearGeometry(
          st.pinionTeeth,
          p.pinionOuterR,
          Math.max(0.32, p.pinionOuterR - 0.14),
          0.48,
          0,
        ),
      }
    })
    const escGeo =
      spec.escapementType === 'dual_impulse_3tier'
        ? createDualImpulseEscapeGeometry(2.15, 0.24)
        : spec.escapementType === 'hollow_lattice'
          ? createHollowLatticeEscapeGeometry(2.1, 0.24)
          : createEscapeWheelGeometry(2.05, 0.24)
    const hairspringGeo =
      spec.hairspringType === 'blue_overcoil'
        ? createRaisedOvercoilGeometry(0.45, 2.35, 5.2, 0.048)
        : createSpiralSpringGeometry(0.42, 2.3, 5.2, 0.045, 0.16)
    const rotorCutout = createCutoutRotorGeometry(1.7, 12.6, 0.44, 3)
    const twinPawl = createTwinPawlLeverGeometry(0.24)
    const glideWheel = createGlideWheelGeometry(2.75, 0.28)
    const heartCam = createHeartCamGeometry(1.35, 0.3)
    return {
      barrelDrum,
      ratchetWheel,
      mainspringSpiral,
      stageWheels,
      escGeo,
      hairspringGeo,
      rotorCutout,
      twinPawl,
      glideWheel,
      heartCam,
    }
  }, [
    barrelOuterR,
    spec.stages,
    spec.escapementType,
    spec.hairspringType,
    placements,
  ])

  useEffect(() => {
    return () => {
      const all: THREE.BufferGeometry[] = [
        dynamicGeos.barrelDrum,
        dynamicGeos.ratchetWheel,
        dynamicGeos.mainspringSpiral,
        dynamicGeos.escGeo,
        dynamicGeos.hairspringGeo,
        dynamicGeos.rotorCutout,
        dynamicGeos.twinPawl,
        dynamicGeos.glideWheel,
        dynamicGeos.heartCam,
      ]
      for (const sw of dynamicGeos.stageWheels) {
        all.push(sw.wheel, sw.pinion)
      }
      disposeGeometries(all)
    }
  }, [dynamicGeos])

  const barrel1Ref = useRef<THREE.Group>(null)
  const barrel2Ref = useRef<THREE.Group>(null)
  const stageRefs = useRef<Array<THREE.Group | null>>([])
  const escapeRef = useRef<THREE.Mesh>(null)
  const palletRef = useRef<THREE.Group>(null)
  const balanceRef = useRef<THREE.Group>(null)
  const hairspringRef = useRef<THREE.Mesh>(null)
  const rotorRef = useRef<THREE.Group>(null)
  const glideRef = useRef<THREE.Group>(null)
  const stepperRef = useRef<THREE.Group>(null)
  const traceMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const chronoCamRefs = useRef<Array<THREE.Mesh | null>>([])
  const hammerRef = useRef<THREE.Mesh>(null)

  useFrame(() => {
    const store = useWatchStore.getState()
    const activeVph: BeatRateVph =
      spec.beatRateVph === 28800
        ? 28800
        : spec.beatRateVph === 25200
          ? 25200
          : 21600
    const resetAge =
      store.chronoResetAtMs > 0 ? (Date.now() - store.chronoResetAtMs) / 1000 : 99
    const pose = computeGearPose({
      phase: phaseRef.current,
      powerReservePct: store.powerReservePct,
      beatRateVph: activeVph,
      crownPosition: 0,
      isPlaying: playing && !hasErrors,
      speedMultiplier: 1,
      manualCrownAngleRad: 0,
      steppedEscapement: !spec.isSilentGlide,
      rotorAngleRad: store.rotorAngleRad,
      engineType: spec.engineType,
      chronoRunning: store.chronoRunning,
      chronoElapsedSeconds: store.chronoElapsedSeconds,
      chronoResetAgeSec: resetAge,
      powerReserveHours: spec.powerReserveHours,
    })

    if (barrel1Ref.current) barrel1Ref.current.rotation.y = pose.barrelAngleRad
    if (barrel2Ref.current) barrel2Ref.current.rotation.y = -pose.barrelAngleRad * 1.15

    spec.stages.forEach((st, i) => {
      const grp = stageRefs.current[i]
      if (!grp) return
      const dir = i % 2 === 0 ? 1 : -1
      // Base speed visually crisp & scaled proportionally to computed rpmAt1x
      const visualAng =
        (phaseRef.current * Math.max(0.08, Math.min(8, st.rpmAt1x * 6)) * Math.PI * 2) / 60
      grp.rotation.y = dir * visualAng
    })

    if (escapeRef.current) escapeRef.current.rotation.y = pose.escapeWheelAngleRad
    if (palletRef.current) palletRef.current.rotation.y = pose.palletForkAngleRad
    if (balanceRef.current) balanceRef.current.rotation.y = pose.balanceWheelAngleRad
    if (hairspringRef.current) {
      hairspringRef.current.scale.set(pose.hairspringScale, 1, pose.hairspringScale)
    }
    if (rotorRef.current) {
      rotorRef.current.rotation.y =
        pose.rotorAngleRad + (playing && !hasErrors ? phaseRef.current * 0.35 : 0)
    }
    if (glideRef.current && playing && !hasErrors) {
      glideRef.current.rotation.y = phaseRef.current * spec.glideRps * Math.PI * 2
    }
    if (stepperRef.current) stepperRef.current.rotation.y = pose.stepperAngleRad
    if (traceMatRef.current) {
      traceMatRef.current.emissiveIntensity = 0.25 + pose.quartzPulseWave * 1.35
    }
    chronoCamRefs.current.forEach((cam, idx) => {
      if (!cam) return
      cam.rotation.y =
        idx === 0
          ? pose.chronoSecondsAngleRad
          : idx === 1
            ? pose.chronoMinutesAngleRad
            : pose.hourWheelAngleRad * 0.5
    })
    if (hammerRef.current) {
      hammerRef.current.rotation.y = pose.resetHammerAngleRad * 0.45
    }
  })

  const e = explodeAmount
  const yBarrels = 0.72 + e * 1.1
  const yTrain = 0.8 + e * 1.9
  const yReg = 1.25 + e * 2.8
  const yRotor = 2.6 + e * 4.2
  const plateColor = materialHex(spec.barrelFinish === 'rose_gold' ? 'rose_gold' : spec.bridgeColor)
  const hairspringColor =
    spec.hairspringType === 'blue_overcoil'
      ? '#2563EB'
      : spec.hairspringType === 'black_silicon'
        ? '#1A1E26'
        : '#7E8D9F'
  const bridgeColor = materialHex(spec.bridgeColor)

  return (
    <group>
      <MachinedMainplate palette={{ ...palette, mainplate: plateColor, bridge: bridgeColor }} theme={theme} isRealistic={materialMode === 'realistic'} y={0} />

      {/* Mechanical Mainspring Barrels (1 or Twin Series) */}
      {spec.barrelCount >= 1 && (
        <group>
          <group ref={barrel1Ref} position={[-4.9, yBarrels, -4.4]}>
            <mesh geometry={dynamicGeos.barrelDrum} castShadow receiveShadow>
              <meshStandardMaterial
                color={materialMode === 'educational' ? '#E75B55' : materialHex(spec.barrelFinish)}
                metalness={0.85}
                roughness={0.26}
              />
            </mesh>
            <mesh geometry={dynamicGeos.mainspringSpiral} position={[0, 0.08, 0]}>
              <meshStandardMaterial color="#64748B" metalness={0.8} roughness={0.32} />
            </mesh>
            <mesh geometry={dynamicGeos.ratchetWheel} position={[0, 0.62, 0]} castShadow>
              <meshStandardMaterial color="#CBD5E1" metalness={0.88} roughness={0.2} />
            </mesh>
            <SlottedScrew position={[0, 0.78, 0]} color="#1E4D8C" radius={0.35} />
          </group>

          {spec.barrelCount === 2 && (
            <group ref={barrel2Ref} position={[3.8, yBarrels, -6.2]}>
              <mesh geometry={dynamicGeos.barrelDrum} scale={[0.84, 1, 0.84]} castShadow receiveShadow>
                <meshStandardMaterial
                  color={materialMode === 'educational' ? '#E75B55' : materialHex(spec.barrelFinish)}
                  metalness={0.85}
                  roughness={0.26}
                />
              </mesh>
              <mesh geometry={dynamicGeos.ratchetWheel} position={[0, 0.62, 0]} scale={[0.84, 1, 0.84]} castShadow>
                <meshStandardMaterial color="#CBD5E1" metalness={0.88} roughness={0.2} />
              </mesh>
              <SlottedScrew position={[0, 0.78, 0]} color="#1E4D8C" radius={0.32} />
            </group>
          )}
        </group>
      )}

      {/* Coin Battery + Green PCB + Crystal Canister + Stepper when Quartz / Chrono electric */}
      {(spec.isQuartz || spec.isMecaQuartz || spec.batteryLifeYears !== null) && (
        <group position={[0, 0.55 + e * 1.3, 0]}>
          <CoinBatteryWithClip position={[-5.4, 0.3, -4.6]} radius={3.9} thickness={0.88} />
          <GreenPCBWithIC position={[-3.2, 0.15, 3.6]} width={8.0} depth={4.8} />
          <QuartzCrystalCanister position={[1.8, 0.45, 5.2]} rotationY={Math.PI / 6} />
          <WoundCopperCoil position={[4.8, 0.45, -4.2]} rotationY={Math.PI / 2} length={4.2} radius={0.92} />

          {/* Magnetized 2-pole stepper rotor */}
          <group ref={stepperRef} position={[4.8, 0.45, 0.6]}>
            <mesh castShadow>
              <cylinderGeometry args={[1.1, 1.1, 0.32, 20]} />
              <meshStandardMaterial color="#38BDF8" metalness={0.65} roughness={0.3} />
            </mesh>
            <mesh position={[0.48, 0.02, 0]}>
              <boxGeometry args={[0.92, 0.34, 0.92]} />
              <meshStandardMaterial color="#EF4444" metalness={0.5} roughness={0.35} />
            </mesh>
          </group>
          <mesh position={[-3.2, 0.32, 3.6]}>
            <boxGeometry args={[7.4, 0.04, 0.25]} />
            <meshStandardMaterial ref={traceMatRef} color="#E3C068" emissive="#FBBF24" emissiveIntensity={0.3} />
          </mesh>
        </group>
      )}

      {/* Dynamic Chained Gear Stages */}
      {spec.stages.map((st, idx) => {
        const p = placements[idx]
        const pair = dynamicGeos.stageWheels[idx]
        if (!p || !pair) return null
        const col =
          materialMode === 'educational'
            ? ['#E48850', '#D3A832', '#6D9C37', '#4BAFA7'][idx % 4]
            : materialHex(st.material)
        return (
          <group
            key={st.nodeId}
            ref={(el) => {
              stageRefs.current[idx] = el
            }}
            position={[p.x, yTrain + idx * (0.28 + e * 0.22), p.z]}
          >
            <mesh geometry={pair.wheel} castShadow receiveShadow>
              <meshStandardMaterial color={col} metalness={0.84} roughness={0.24} />
            </mesh>
            <mesh geometry={pair.pinion} position={[0, 0.26, 0]} castShadow>
              <meshStandardMaterial color="#CFD5DF" metalness={0.9} roughness={0.2} />
            </mesh>
            <RubyJewelCup position={[0, 0.52, 0]} radius={0.34} />
          </group>
        )
      })}

      {/* Hybrid Chrono Deck: 3 Heart Cams + Operating Lever + Reset Hammer */}
      {spec.hasChrono && (
        <group position={[0, yTrain + 0.9 + e * 0.8, 0]}>
          {Array.from({ length: spec.chronoSubCounters }).map((_, ci) => {
            const pos: [number, number] =
              ci === 0 ? [0, 0] : ci === 1 ? [-5.8, 0.4] : [5.8, 0.4]
            return (
              <mesh
                key={`hcam_${ci}`}
                ref={(el) => {
                  chronoCamRefs.current[ci] = el
                }}
                geometry={dynamicGeos.heartCam}
                position={[pos[0], 0.25, pos[1]]}
                castShadow
              >
                <meshStandardMaterial color="#E2E8F0" metalness={0.9} roughness={0.18} />
              </mesh>
            )
          })}
          <mesh ref={hammerRef} position={[0, 0.55, 2.2]} castShadow>
            <boxGeometry args={[10.5, 0.22, 1.1]} />
            <meshStandardMaterial color="#F06449" metalness={0.78} roughness={0.25} />
          </mesh>
        </group>
      )}

      {/* Mechanical Escapement & Pallet Fork */}
      {spec.escapementType && (
        <group position={[0, yReg, 0]}>
          <mesh
            ref={escapeRef}
            geometry={dynamicGeos.escGeo}
            position={[3.3, 0, 5.9]}
            castShadow
          >
            <meshStandardMaterial
              color={materialMode === 'educational' ? '#4BAFA7' : '#DFB864'}
              metalness={0.86}
              roughness={0.22}
            />
          </mesh>
          <group ref={palletRef} position={[0.0, 0.08, 7.1]}>
            <mesh rotation={[0, 0, 0]} castShadow>
              <boxGeometry args={[3.2, 0.16, 0.34]} />
              <meshStandardMaterial
                color={materialMode === 'educational' ? '#4590CE' : '#CBD5E1'}
                metalness={0.88}
                roughness={0.2}
              />
            </mesh>
            <RubyJewelCup position={[0, 0.12, 0]} radius={0.26} />
          </group>
        </group>
      )}

      {/* Balance Wheel + Chosen Hairspring + Bridge */}
      {spec.hairspringType && (
        <group position={[-4.5, yReg + 0.15, 7.1]}>
          <group ref={balanceRef}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} castShadow>
              <torusGeometry args={[3.95, 0.26, 12, 48]} />
              <meshStandardMaterial
                color={materialMode === 'educational' ? '#AB70B6' : '#E3C068'}
                metalness={0.86}
                roughness={0.22}
              />
            </mesh>
            {[0, 1, 2].map((sIdx) => (
              <mesh key={sIdx} rotation={[0, (sIdx * Math.PI * 2) / 3, 0]}>
                <boxGeometry args={[7.8, 0.14, 0.26]} />
                <meshStandardMaterial
                  color={materialMode === 'educational' ? '#AB70B6' : '#E3C068'}
                  metalness={0.84}
                  roughness={0.24}
                />
              </mesh>
            ))}
          </group>

          <mesh ref={hairspringRef} geometry={dynamicGeos.hairspringGeo} position={[0, 0.26, 0]}>
            <meshStandardMaterial color={hairspringColor} metalness={0.82} roughness={0.26} />
          </mesh>

          {/* Balance Cock vs Full Traversing Bridge */}
          {spec.balanceBridgeType === 'full_traversing' ? (
            <group position={[0, 0.72, 0]}>
              <mesh castShadow>
                <boxGeometry args={[9.4, 0.34, 1.85]} />
                <meshStandardMaterial color={bridgeColor} metalness={0.86} roughness={0.25} />
              </mesh>
              <SlottedScrew position={[-4.0, 0.22, 0]} color="#1E4D8C" />
              <SlottedScrew position={[4.0, 0.22, 0]} color="#1E4D8C" />
              <RubyJewelCup position={[0, 0.22, 0]} radius={0.44} />
            </group>
          ) : (
            <group position={[-2.1, 0.72, 0]}>
              <mesh castShadow>
                <boxGeometry args={[5.2, 0.32, 1.65]} />
                <meshStandardMaterial color={bridgeColor} metalness={0.86} roughness={0.25} />
              </mesh>
              <SlottedScrew position={[-2.0, 0.22, 0]} color="#1E4D8C" />
              <RubyJewelCup position={[2.1, 0.22, 0]} radius={0.42} />
            </group>
          )}
        </group>
      )}

      {/* EM-Glide Crescent Copper Stator + Spinning 8 rps Glide Wheel */}
      {spec.isSpringDrive && (
        <group position={[2.8, yReg + 0.1, 6.4]}>
          <WoundCopperCoil position={[0, 0.05, 2.2]} length={4.8} radius={0.85} pulseGlow={0.75} />
          <group ref={glideRef} position={[0, 0.25, 0]}>
            <mesh geometry={dynamicGeos.glideWheel} castShadow>
              <meshStandardMaterial color="#E2E8F0" metalness={0.92} roughness={0.18} />
            </mesh>
          </group>
          <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[2.8, 3.35, 36]} />
            <meshStandardMaterial
              color="#38BDF8"
              emissive="#38BDF8"
              emissiveIntensity={playing && !hasErrors ? 0.9 : 0.2}
              transparent
              opacity={0.45}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      )}

      {/* Orbital Tourbillon Cage Satellite Carrier */}
      {spec.hasTourbillon && (
        <OrbitalTourbillonAssembly
          scale={0.78}
          yOffset={yReg + 1.0 + e * 1.4}
          educational={materialMode === 'educational'}
          visibleParts={{
            baseplate: false,
            carrier: true,
            tourbillon: true,
            globe: spec.tourbillonSatellites,
            diamond: spec.tourbillonSatellites,
            diffDial: spec.tourbillonSatellites,
          }}
        />
      )}

      {/* Automatic Rotor + Reversing Mechanism */}
      {spec.hasRotor && (
        <group>
          {spec.reversingType === 'red_reversers' ? (
            <group position={[-1.4, yTrain + 0.45, -7.2]}>
              {[-1.5, 1.5].map((rx, idx) => (
                <mesh key={idx} position={[rx, 0, 0]} castShadow>
                  <cylinderGeometry args={[1.35, 1.35, 0.28, 24]} />
                  <meshStandardMaterial color="#E11D48" metalness={0.78} roughness={0.26} />
                </mesh>
              ))}
            </group>
          ) : (
            <mesh
              geometry={dynamicGeos.twinPawl}
              position={[-2.4, yTrain + 0.45, -6.5]}
              castShadow
            >
              <meshStandardMaterial color="#CBD5E1" metalness={0.88} roughness={0.22} />
            </mesh>
          )}

          <group
            ref={rotorRef}
            position={[
              spec.rotorStyle === 'offcenter_guilloche' ? 2.1 : 0,
              yRotor,
              spec.rotorStyle === 'offcenter_guilloche' ? -1.4 : 0,
            ]}
          >
            <mesh
              geometry={dynamicGeos.rotorCutout}
              scale={spec.rotorStyle === 'offcenter_guilloche' ? [0.76, 1, 0.76] : [1, 1, 1]}
              castShadow
            >
              <meshStandardMaterial
                color={
                  spec.rotorStyle === 'stamped'
                    ? '#BCC4CE'
                    : spec.rotorStyle === 'skeleton_22k'
                      ? '#DDA08E'
                      : '#E3C068'
                }
                metalness={0.88}
                roughness={0.24}
                transparent
                opacity={0.92}
              />
            </mesh>
            <mesh position={[0, 0.08, 0]}>
              <cylinderGeometry args={[1.6, 1.6, 0.48, 28]} />
              <meshStandardMaterial color="#94A3B8" metalness={0.9} roughness={0.2} />
            </mesh>
          </group>
        </group>
      )}

      {/* Subtle Red Wireframe Collision / Error Envelope Ring */}
      {hasErrors && (
        <mesh position={[0, 1.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <torusGeometry args={[spec.estimatedDiameterMm / 2, 0.22, 10, 64]} />
          <meshStandardMaterial
            color="#E75B55"
            emissive="#E75B55"
            emissiveIntensity={0.8}
          />
        </mesh>
      )}
    </group>
  )
}

function CustomWatchFrontView3D({
  spec,
  phaseRef,
  playing,
  hasErrors,
}: {
  spec: CustomWatchBlueprint
  phaseRef: React.MutableRefObject<number>
  playing: boolean
  hasErrors: boolean
}) {
  const caseItem = findCase(spec.caseId)
  const caseFinish = findCaseFinish(spec.caseFinish)
  const dialMeta = findDial(spec.dialId)
  const handShape = findHandShape(spec.handShape)
  const handColors = getHandStyleColors(spec.handFinish)

  const isRound = caseItem.shape === 'round'
  const outerR = isRound ? (caseItem.diameterMm ?? 40) / 2 : 14
  const dialR = isRound ? (caseItem.dialWindowMm ?? 28.5) / 2 : 10
  const rectW = caseItem.widthMm ?? 25.5
  const rectL = caseItem.lengthMm ?? 33.7
  const rectDialW = caseItem.dialWindowWidthMm ?? 19.6
  const rectDialH = caseItem.dialWindowHeightMm ?? 24.4
  const halfL2L = caseItem.lugToLugMm / 2
  const lugHalfW = caseItem.lugWidthMm / 2
  const caseThick = Math.min(7.2, Math.max(4.0, caseItem.thicknessMm * 0.56))
  const dialSurfaceY = caseThick * 0.5 - 0.11
  const crystalY = Math.max(caseThick * 0.5 + 0.96, dialSurfaceY + 0.85)

  const [dialTex, setDialTex] = useState<THREE.CanvasTexture | null>(null)
  useEffect(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 1024
    canvas.height = 1024
    const ctx = canvas.getContext('2d')
    if (ctx) {
      drawDialToCanvas(ctx, 1024, {
        dialId: spec.dialId,
        shape: caseItem.shape,
        aspectRatio: isRound ? 1 : rectDialW / rectDialH,
        indexStyle: spec.indexStyle,
        showDateWindow: false,
        lumeMode: false,
        showSafeZones: false,
        isObservatory: spec.hasTourbillon,
        isAtelier160Caliber: spec.powerReserveHours >= 120,
        logoImage: null,
        logoTransform: { x: 0, y: -38, scale: 60, rotation: 0, opacity: 100, tint: 'gold_foil' },
        dialText: {
          line1: 'CALIBREBENCH',
          line2: spec.name.toUpperCase().slice(0, 22),
          font: 'sans',
          size: 26,
          color: '#E8EEF5',
          yOffset: 42,
          arc: 0,
        },
      })
    }
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 8
    tex.needsUpdate = true
    setDialTex(tex)
    return () => tex.dispose()
  }, [spec.dialId, spec.indexStyle, spec.name, spec.hasTourbillon, spec.powerReserveHours, caseItem.shape, isRound, rectDialW, rectDialH])

  const watchGeos = useMemo(() => {
    const wf = handShape.id === 'dauphine' ? 1.15 : handShape.id === 'baton' ? 0.72 : 0.95
    const roundLugRootZ = Math.sqrt(Math.max(9, outerR * outerR - (lugHalfW + 1.1) ** 2)) - 2.6
    return {
      roundMid: createStudioRing(dialR - 0.5, outerR, caseThick),
      roundBezel: createStudioRing(dialR, outerR - 0.2, 1.05),
      roundLug: createLugProfileGeometry(roundLugRootZ, halfL2L, caseThick * 0.36, -caseThick * 0.44, 2.4),
      rectMid: createRectCaseFrame(rectW, rectL, caseItem.cavityWidthMm ?? 21.2, caseItem.cavityLengthMm ?? 26.8, caseThick),
      rectBezel: createRectCaseFrame(rectW - 0.45, rectL - 1.1, rectDialW, rectDialH, 0.9),
      rectDialFace: createNormalizedRectDialFace(rectDialW, rectDialH),
      hourBlade: createWatchHandGeometry(handShape.hourLengthMm, 0.92 * wf, 0.28, 1.4, 0.055, false),
      hourLume: createHandLumeGeometry(1.4, handShape.hourLengthMm * 0.8, 0.32 * wf, 0.025),
      minuteBlade: createWatchHandGeometry(handShape.minuteLengthMm, 0.66 * wf, 0.2, 1.75, 0.055, false),
      minuteLume: createHandLumeGeometry(1.6, handShape.minuteLengthMm * 0.85, 0.22 * wf, 0.025),
      secShaft: createWatchHandGeometry(handShape.secondsLengthMm * 0.65, 0.22, 0.12, 2.1, 0.035, false),
      secTip: createSecondsTipGeometry(handShape.secondsLengthMm * 0.65, handShape.secondsLengthMm, 0.12, 0.06, 0.035, false),
    }
  }, [outerR, dialR, caseThick, lugHalfW, halfL2L, rectW, rectL, rectDialW, rectDialH, caseItem.cavityWidthMm, caseItem.cavityLengthMm, handShape])

  useEffect(() => () => disposeGeometries(Object.values(watchGeos)), [watchGeos])

  const hRef = useRef<THREE.Group>(null)
  const mRef = useRef<THREE.Group>(null)
  const sRef = useRef<THREE.Group>(null)

  useFrame(() => {
    const store = useWatchStore.getState()
    const vph: BeatRateVph =
      spec.beatRateVph === 28800 ? 28800 : spec.beatRateVph === 25200 ? 25200 : 21600
    const pose = computeGearPose({
      phase: phaseRef.current,
      powerReservePct: store.powerReservePct,
      beatRateVph: vph,
      crownPosition: 0,
      isPlaying: playing && !hasErrors,
      speedMultiplier: 1,
      manualCrownAngleRad: 0,
      steppedEscapement: !spec.isSilentGlide,
      engineType: spec.engineType,
      chronoRunning: store.chronoRunning,
      chronoElapsedSeconds: store.chronoElapsedSeconds,
      powerReserveHours: spec.powerReserveHours,
    })
    if (hRef.current) hRef.current.rotation.y = -pose.hourWheelAngleRad
    if (mRef.current) mRef.current.rotation.y = -pose.centerWheelAngleRad
    if (sRef.current) {
      const ang = spec.isMecaQuartz
        ? pose.chronoSecondsAngleRad
        : spec.isQuartz
          ? pose.quartzSecondsAngleRad
          : pose.fourthWheelAngleRad
      sRef.current.rotation.y = -ang
    }
  })

  return (
    <group>
      {isRound ? (
        <>
          <mesh geometry={watchGeos.roundMid} castShadow receiveShadow>
            <meshStandardMaterial color={caseFinish.hex} metalness={caseFinish.metalness} roughness={caseFinish.roughness} />
          </mesh>
          <mesh geometry={watchGeos.roundBezel} position={[0, caseThick * 0.5 + 0.35, 0]} castShadow>
            <meshStandardMaterial color={caseFinish.hex} metalness={caseFinish.metalness} roughness={Math.max(0.14, caseFinish.roughness - 0.06)} />
          </mesh>
          {[-1, 1].map((zs) =>
            [-1, 1].map((xs) => (
              <mesh
                key={`${xs}_${zs}`}
                geometry={watchGeos.roundLug}
                position={[xs * (lugHalfW + 1.2), 0, 0]}
                scale={[1, 1, zs]}
                castShadow
              >
                <meshStandardMaterial color={caseFinish.hex} metalness={caseFinish.metalness} roughness={caseFinish.roughness} />
              </mesh>
            )),
          )}
          <mesh position={[0, dialSurfaceY, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[dialR, 64]} />
            <meshPhysicalMaterial
              key={dialTex?.uuid ?? 'rnd-dial'}
              color={dialTex ? '#ffffff' : dialMeta.baseHex}
              map={dialTex ?? undefined}
              roughness={0.28}
              metalness={0.2}
              clearcoat={0.5}
            />
          </mesh>
          <SapphireExhibitionGlass y={crystalY} radius={dialR + 0.4} />
        </>
      ) : (
        <>
          <mesh geometry={watchGeos.rectMid} castShadow receiveShadow>
            <meshStandardMaterial color={caseFinish.hex} metalness={caseFinish.metalness} roughness={caseFinish.roughness} />
          </mesh>
          <mesh geometry={watchGeos.rectBezel} position={[0, caseThick * 0.5 + 0.3, 0]} castShadow>
            <meshStandardMaterial color={caseFinish.hex} metalness={caseFinish.metalness} roughness={Math.max(0.14, caseFinish.roughness - 0.06)} />
          </mesh>
          <mesh geometry={watchGeos.rectDialFace} position={[0, dialSurfaceY, 0]}>
            <meshPhysicalMaterial
              key={dialTex?.uuid ?? 'rect-dial'}
              color={dialTex ? '#ffffff' : dialMeta.baseHex}
              map={dialTex ?? undefined}
              roughness={0.28}
              metalness={0.2}
              clearcoat={0.5}
            />
          </mesh>
          <mesh position={[0, crystalY, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[rectDialW + 0.4, rectDialH + 0.4]} />
            <meshPhysicalMaterial
              color="#E6F2FF"
              transparent
              opacity={0.14}
              roughness={0.05}
              clearcoat={1}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </>
      )}

      {!spec.hasTourbillon && (
        <group>
          <group ref={hRef} position={[0, dialSurfaceY + 0.16, 0]}>
            <mesh geometry={watchGeos.hourBlade}>
              <meshStandardMaterial color={handColors.hourMinuteBody} metalness={0.86} roughness={0.2} />
            </mesh>
            <mesh geometry={watchGeos.hourLume} position={[0, 0.06, 0]}>
              <meshStandardMaterial color={handColors.lumeInlay} emissive={handColors.lumeEmissive} emissiveIntensity={0.35} />
            </mesh>
          </group>
          <group ref={mRef} position={[0, dialSurfaceY + 0.3, 0]}>
            <mesh geometry={watchGeos.minuteBlade}>
              <meshStandardMaterial color={handColors.hourMinuteBody} metalness={0.86} roughness={0.2} />
            </mesh>
            <mesh geometry={watchGeos.minuteLume} position={[0, 0.062, 0]}>
              <meshStandardMaterial color={handColors.lumeInlay} emissive={handColors.lumeEmissive} emissiveIntensity={0.35} />
            </mesh>
          </group>
          {spec.showSecondsHand && (
            <group ref={sRef} position={[0, dialSurfaceY + 0.44, 0]}>
              <mesh geometry={watchGeos.secShaft}>
                <meshStandardMaterial color={handColors.secondsShaft} metalness={0.82} roughness={0.22} />
              </mesh>
              <mesh geometry={watchGeos.secTip}>
                <meshStandardMaterial color={handColors.secondsTip} metalness={0.6} roughness={0.25} />
              </mesh>
            </group>
          )}
        </group>
      )}

      {spec.hasTourbillon && (
        <OrbitalTourbillonAssembly scale={0.78} yOffset={dialSurfaceY + 0.8} visibleParts={{ baseplate: false, carrier: true, tourbillon: true, globe: spec.tourbillonSatellites, diamond: spec.tourbillonSatellites, diffDial: spec.tourbillonSatellites }} />
      )}

      {hasErrors && (
        <mesh position={[0, dialSurfaceY + 0.55, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[outerR - 0.8, outerR + 0.4, 48]} />
          <meshStandardMaterial color="#E75B55" emissive="#E75B55" emissiveIntensity={0.7} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  )
}

function NodeSceneCamera({ controlsRef }: { controlsRef: React.RefObject<OrbitControlsImpl | null> }) {
  const { camera } = useThree()
  useEffect(() => {
    camera.position.set(0, 27, 21)
    if (controlsRef.current) {
      controlsRef.current.target.set(0, 0, 0)
      controlsRef.current.update()
    }
  }, [camera, controlsRef])
  return null
}

function NodePreviewCanvas2D({
  spec,
  phaseRef,
  playing,
  hasErrors,
  viewMode,
  reason,
}: {
  spec: CustomWatchBlueprint
  phaseRef: React.MutableRefObject<number>
  playing: boolean
  hasErrors: boolean
  viewMode: 'movement' | 'watch'
  reason: string
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const offscreenDialRef = useRef<HTMLCanvasElement | null>(null)
  const theme = useWatchStore((s) => s.theme)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    if (!offscreenDialRef.current) {
      offscreenDialRef.current = document.createElement('canvas')
      offscreenDialRef.current.width = 512
      offscreenDialRef.current.height = 512
    }

    const syncCanvasDpr = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      const targetW = Math.max(1, Math.round(rect.width * dpr))
      const targetH = Math.max(1, Math.round(rect.height * dpr))
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW
        canvas.height = targetH
      }
      return { w: rect.width, h: rect.height, dpr }
    }

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            syncCanvasDpr()
          })
        : null
    resizeObserver?.observe(canvas)

    const drawToothedGear = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      r: number,
      teeth: number,
      rotRad: number,
      fillHex: string,
      spokes = 5,
    ) => {
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(-rotRad)
      ctx.beginPath()
      const innerR = r * 0.86
      const step = (Math.PI * 2) / teeth
      for (let i = 0; i < teeth; i += 1) {
        const a0 = i * step
        const a1 = a0 + step * 0.25
        const a2 = a0 + step * 0.38
        const a3 = a0 + step * 0.62
        const a4 = a0 + step * 0.75
        if (i === 0) ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR)
        else ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR)
        ctx.lineTo(Math.cos(a1) * innerR, Math.sin(a1) * innerR)
        ctx.lineTo(Math.cos(a2) * r, Math.sin(a2) * r)
        ctx.lineTo(Math.cos(a3) * r, Math.sin(a3) * r)
        ctx.lineTo(Math.cos(a4) * innerR, Math.sin(a4) * innerR)
      }
      ctx.closePath()
      ctx.fillStyle = fillHex
      ctx.fill()
      ctx.lineWidth = 0.14
      ctx.strokeStyle = '#111827'
      ctx.stroke()

      if (spokes > 0 && r > 1.55) {
        ctx.fillStyle = 'rgba(15, 20, 26, 0.4)'
        for (let s = 0; s < spokes; s += 1) {
          const sa = (s * Math.PI * 2) / spokes + 0.18
          const ea = ((s + 1) * Math.PI * 2) / spokes - 0.18
          ctx.beginPath()
          ctx.arc(0, 0, r * 0.68, sa, ea)
          ctx.arc(0, 0, r * 0.28, ea, sa, true)
          ctx.closePath()
          ctx.fill()
        }
      }
      ctx.beginPath()
      ctx.arc(0, 0, Math.max(0.22, r * 0.13), 0, Math.PI * 2)
      ctx.fillStyle = '#DA8C9C'
      ctx.fill()
      ctx.restore()
    }

    let rafId = 0
    const render = () => {
      const { w, h, dpr } = syncCanvasDpr()
      const ctx = canvas.getContext('2d')
      if (ctx && w > 0 && h > 0) {
        ctx.save()
        ctx.scale(dpr, dpr)
        ctx.fillStyle = theme === 'dark' ? '#121417' : '#F8F8F8'
        ctx.fillRect(0, 0, w, h)
        ctx.translate(w / 2, h / 2)
        const scale = Math.min(w, h) / 42
        ctx.scale(scale, scale)

        const tPhase = playing && !hasErrors ? phaseRef.current : 10 * 3600 + 10 * 60 + 32
        const caseItem = findCase(spec.caseId)
        const caseFinish = findCaseFinish(spec.caseFinish)
        const dialMeta = findDial(spec.dialId)
        const handColors = getHandStyleColors(spec.handFinish)

        const quartzSec = Math.floor(tPhase)
        const chronoSec = Math.floor(tPhase * 5) / 5
        const secAngle =
          spec.isQuartz && !spec.isHybridChrono
            ? -((quartzSec % 60) / 60) * Math.PI * 2
            : spec.isHybridChrono
              ? -((chronoSec % 60) / 60) * Math.PI * 2
              : -((tPhase % 60) / 60) * Math.PI * 2
        const minAngle = -(((tPhase / 60) % 60) / 60) * Math.PI * 2
        const hrAngle = -(((tPhase / 3600) % 12) / 12) * Math.PI * 2

        if (viewMode === 'watch') {
          const isRound = caseItem.shape === 'round'
          const lugHalfW = caseItem.lugWidthMm / 2
          const halfL2L = caseItem.lugToLugMm / 2

          // Lugs
          ctx.fillStyle = caseFinish.hex
          const outerHalfH = isRound ? (caseItem.diameterMm ?? 40) / 2 : (caseItem.lengthMm ?? 33.7) / 2
          for (const zDir of [-1, 1]) {
            for (const xDir of [-1, 1]) {
              const lx = xDir > 0 ? lugHalfW : -lugHalfW - 2.3
              const ly = zDir < 0 ? -halfL2L : outerHalfH - 2.4
              const lh = halfL2L - outerHalfH + 2.4
              ctx.beginPath()
              ctx.roundRect(lx, ly, 2.3, lh, 0.55)
              ctx.fill()
            }
          }

          // Case body & crown
          const crownX = isRound ? (caseItem.diameterMm ?? 40) / 2 + 0.8 : (caseItem.widthMm ?? 25.5) / 2 + 0.7
          ctx.beginPath()
          ctx.roundRect(crownX - 1.0, -1.5, 2.0, 3.0, 0.4)
          ctx.fill()

          ctx.beginPath()
          if (isRound) {
            ctx.arc(0, 0, (caseItem.diameterMm ?? 40) / 2, 0, Math.PI * 2)
          } else {
            const rw = caseItem.widthMm ?? 25.5
            const rl = caseItem.lengthMm ?? 33.7
            ctx.roundRect(-rw / 2, -rl / 2, rw, rl, 2.1)
          }
          ctx.fillStyle = caseFinish.hex
          ctx.fill()
          ctx.strokeStyle = hasErrors ? '#E75B55' : 'rgba(0,0,0,0.35)'
          ctx.lineWidth = hasErrors ? 0.55 : 0.3
          ctx.stroke()

          // Dial artwork via compositor
          const dCanvas = offscreenDialRef.current
          if (dCanvas) {
            const dCtx = dCanvas.getContext('2d')
            if (dCtx) {
              drawDialToCanvas(dCtx, dCanvas.width, {
                dialId: spec.dialId,
                shape: isRound ? 'round' : 'rectangular',
                aspectRatio: isRound ? 1 : (caseItem.dialWindowWidthMm ?? 19.6) / (caseItem.dialWindowHeightMm ?? 24.4),
                indexStyle: spec.indexStyle,
                showDateWindow: false,
                lumeMode: false,
                showSafeZones: false,
                isObservatory: spec.hasTourbillon,
                isAtelier160Caliber: spec.powerReserveHours >= 120,
                logoImage: null,
                logoTransform: {
                  x: 0,
                  y: -38,
                  scale: 60,
                  rotation: 0,
                  opacity: 100,
                  tint: 'gold_foil',
                },
                dialText: {
                  line1: 'CALIBREBENCH',
                  line2: spec.isQuartz ? 'QUARTZ · 32,768 Hz' : spec.isEMGlide ? 'EM-GLIDE · SILENT' : spec.name.toUpperCase().slice(0, 18),
                  font: 'sans',
                  size: 26,
                  color: dialMeta.id === 'porcelain_white' || dialMeta.id === 'frosted_drift' || dialMeta.id === 'champagne_gilt' ? '#181A1F' : '#E8EEF5',
                  yOffset: 42,
                  arc: 0,
                },
              })
            }
            ctx.save()
            ctx.beginPath()
            if (isRound) {
              const dr = (caseItem.dialWindowMm ?? 28.5) / 2
              ctx.arc(0, 0, dr, 0, Math.PI * 2)
              ctx.clip()
              ctx.drawImage(dCanvas, -dr, -dr, dr * 2, dr * 2)
            } else {
              const dw = caseItem.dialWindowWidthMm ?? 19.6
              const dh = caseItem.dialWindowHeightMm ?? 24.4
              ctx.roundRect(-dw / 2, -dh / 2, dw, dh, 1.1)
              ctx.clip()
              ctx.drawImage(dCanvas, -dw / 2, -dh / 2, dw, dh)
            }
            ctx.restore()
          }

          // Hands
          const drawWatchHand = (ang: number, len: number, width: number, color: string) => {
            ctx.save()
            ctx.rotate(-ang)
            ctx.beginPath()
            ctx.moveTo(0, 1.3)
            ctx.lineTo(0, -len)
            ctx.lineWidth = width
            ctx.lineCap = 'round'
            ctx.strokeStyle = color
            ctx.stroke()
            ctx.restore()
          }
          const scaleFactor = isRound ? (caseItem.dialWindowMm ?? 28.5) / 28.5 : 0.72
          drawWatchHand(hrAngle, 7.2 * scaleFactor, 0.75, handColors.hourMinuteBody)
          drawWatchHand(minAngle, 11.0 * scaleFactor, 0.5, handColors.hourMinuteBody)
          if (spec.showSecondsHand) {
            drawWatchHand(secAngle, 12.2 * scaleFactor, 0.24, handColors.secondsTip)
          }
        } else {
          // Movement Schematic Mode (supports Mechanical, Quartz, Hybrid Chrono, EM-Glide, Orbital, & Partial Graphs)
          const plateR = Math.max(12.2, spec.estimatedDiameterMm / 2)
          ctx.beginPath()
          ctx.arc(0, 0, plateR + 1.2, 0, Math.PI * 2)
          ctx.strokeStyle = hasErrors
            ? '#E75B55'
            : theme === 'dark'
              ? '#2A303B'
              : '#CBD5E1'
          ctx.lineWidth = 0.45
          ctx.stroke()

          ctx.beginPath()
          ctx.arc(0, 0, plateR, 0, Math.PI * 2)
          ctx.fillStyle = spec.hasTourbillon
            ? '#172554'
            : spec.isQuartz
              ? theme === 'dark'
                ? '#1E293B'
                : '#CBD5E1'
              : spec.barrelFinish === 'rose_gold'
                ? '#B57B6B'
                : theme === 'dark'
                  ? '#1E2430'
                  : '#DCE2EC'
          ctx.fill()
          ctx.strokeStyle = hasErrors ? '#E75B55' : '#64748B'
          ctx.lineWidth = 0.3
          ctx.stroke()

          // Electronic / Quartz & Hybrid Sub-Assemblies
          if (spec.hasBattery) {
            ctx.save()
            ctx.beginPath()
            ctx.arc(-4.8, -4.6, 3.7, 0, Math.PI * 2)
            ctx.fillStyle = '#E2E8F0'
            ctx.fill()
            ctx.lineWidth = 0.28
            ctx.strokeStyle = '#94A3B8'
            ctx.stroke()
            ctx.beginPath()
            ctx.arc(-4.8, -4.6, 2.8, 0, Math.PI * 2)
            ctx.strokeStyle = 'rgba(100,116,139,0.45)'
            ctx.lineWidth = 0.14
            ctx.stroke()
            // Metallic spring retention clip
            ctx.fillStyle = '#94A3B8'
            ctx.fillRect(-6.4, -7.8, 3.2, 1.0)
            ctx.fillStyle = '#475569'
            ctx.font = 'bold 1.5px ui-monospace, monospace'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'middle'
            ctx.fillText('+', -4.8, -4.5)
            ctx.restore()
          }

          if (spec.hasQuartzIC) {
            // Emerald FR4 PCB + gold traces + black CMOS divider IC + 32,768 Hz canister
            ctx.fillStyle = '#15803D'
            ctx.beginPath()
            ctx.roundRect(-7.8, -0.2, 9.0, 7.6, 0.9)
            ctx.fill()
            ctx.strokeStyle = '#D4AF63'
            ctx.lineWidth = 0.22
            ctx.beginPath()
            ctx.moveTo(-6.2, 1.2)
            ctx.lineTo(-2.4, 1.2)
            ctx.lineTo(0.2, 2.4)
            ctx.lineTo(4.8, -2.0)
            ctx.moveTo(-5.8, 5.4)
            ctx.lineTo(-1.4, 5.4)
            ctx.stroke()
            // Black CMOS IC chip
            ctx.fillStyle = '#111827'
            ctx.fillRect(-5.6, 1.5, 3.4, 2.8)
            // Cylindrical 32,768 Hz quartz crystal canister
            ctx.fillStyle = '#CBD5E1'
            ctx.beginPath()
            ctx.roundRect(-2.0, 4.4, 3.4, 1.45, 0.5)
            ctx.fill()
            ctx.strokeStyle = '#475569'
            ctx.lineWidth = 0.14
            ctx.stroke()
          }

          if (spec.hasCoilStator && !spec.isEMGlide) {
            // Ribbed copper coil bobbin + U-shaped notched soft-iron stator + flipping 2-pole stepper rotor
            ctx.fillStyle = '#B87333'
            ctx.beginPath()
            ctx.roundRect(2.6, -7.2, 4.4, 4.8, 0.5)
            ctx.fill()
            ctx.strokeStyle = '#F59E0B'
            ctx.lineWidth = 0.15
            for (let wi = -6.6; wi <= -2.8; wi += 0.55) {
              ctx.beginPath()
              ctx.moveTo(2.7, wi)
              ctx.lineTo(6.9, wi)
              ctx.stroke()
            }

            // U-shaped notched soft-iron stator
            ctx.strokeStyle = '#94A3B8'
            ctx.lineWidth = 0.6
            ctx.beginPath()
            ctx.moveTo(2.4, -2.1)
            ctx.lineTo(2.4, 4.2)
            ctx.lineTo(7.2, 4.2)
            ctx.lineTo(7.2, -2.1)
            ctx.stroke()

            // Flipping 2-pole N/S stepper rotor (180 deg per step!)
            const stepCount =
              spec.stepMode === '5bps_chrono' || spec.isHybridChrono
                ? Math.floor(tPhase * 5)
                : Math.floor(tPhase)
            const stepperAng = stepCount * Math.PI
            ctx.save()
            ctx.translate(4.8, 1.5)
            ctx.rotate(stepperAng)
            ctx.beginPath()
            ctx.arc(0, 0, 1.5, 0, Math.PI)
            ctx.fillStyle = '#EF4444'
            ctx.fill()
            ctx.beginPath()
            ctx.arc(0, 0, 1.5, Math.PI, Math.PI * 2)
            ctx.fillStyle = '#38BDF8'
            ctx.fill()
            ctx.restore()

            // Golden signal flow pulse dot along trace (Crystal -> IC -> Coil -> Stator)
            if (playing && !hasErrors && spec.hasQuartzIC) {
              const pulseT = tPhase % 1
              let sx = -0.3
              let sy = 5.1
              if (pulseT < 0.35) {
                const k = pulseT / 0.35
                sx = -0.3 + (-3.9 - -0.3) * k
                sy = 5.1 + (2.9 - 5.1) * k
              } else if (pulseT < 0.72) {
                const k = (pulseT - 0.35) / 0.37
                sx = -3.9 + (4.8 - -3.9) * k
                sy = 2.9 + (-4.6 - 2.9) * k
              } else {
                const k = (pulseT - 0.72) / 0.28
                sx = 4.8
                sy = -4.6 + (1.5 - -4.6) * k
              }
              ctx.beginPath()
              ctx.arc(sx, sy, 0.45, 0, Math.PI * 2)
              ctx.fillStyle = '#FACC15'
              ctx.fill()
            }
          }

          // Quartz lightweight stepping train (even when Gear Stage nodes aren't used)
          if (spec.isQuartz && spec.stages.length === 0) {
            drawToothedGear(ctx, 2.3, 0.8, 1.9, 24, tPhase * 1.4, '#D3A832', 4)
            drawToothedGear(ctx, 0, 0, 2.9, 44, -minAngle * 6, '#E48850', 5)
            drawToothedGear(ctx, -1.8, -1.6, 1.6, 20, -hrAngle * 4, '#6D9C37', 3)
          }

          // Mechanical Barrels
          if (spec.barrelCount >= 1) {
            drawToothedGear(
              ctx,
              -4.9,
              -4.4,
              spec.barrelDiameterMm / 2,
              72,
              tPhase * 0.04,
              spec.barrelFinish === 'rose_gold' ? '#DDA08E' : '#E75B55',
              0,
            )
            if (spec.barrelCount === 2) {
              drawToothedGear(ctx, 3.6, -5.8, spec.barrelDiameterMm * 0.42, 64, -tPhase * 0.05, '#D4AF63', 0)
            }
          }

          // Explicit Gear Stage Nodes
          const placements = computeStagePlacements(spec)
          spec.stages.forEach((st, idx) => {
            const p = placements[idx]
            if (!p) return
            const wheelCol =
              st.material === 'steel'
                ? '#94A3B8'
                : st.material === 'rose_gold'
                  ? '#DDA08E'
                  : '#E48850'
            drawToothedGear(
              ctx,
              p.x,
              p.z,
              p.outerR,
              st.driverTeeth,
              (playing && !hasErrors ? tPhase : 0) * (idx % 2 === 0 ? 1 : -1) * st.rpmAt1x * 0.4,
              wheelCol,
              5,
            )
          })

          // Hybrid Chrono Mechanical Deck (3 Heart Cams + Start/Stop Lever + Reset Hammer)
          if (spec.hasChrono) {
            const drawHeartCam = (cx: number, cy: number, ang: number) => {
              ctx.save()
              ctx.translate(cx, cy)
              ctx.rotate(-ang)
              ctx.beginPath()
              ctx.moveTo(0, -1.45)
              ctx.bezierCurveTo(1.3, -0.45, 1.25, 1.25, 0, 1.35)
              ctx.bezierCurveTo(-1.25, 1.25, -1.3, -0.45, 0, -1.45)
              ctx.fillStyle = '#E2E8F0'
              ctx.fill()
              ctx.strokeStyle = '#334155'
              ctx.lineWidth = 0.14
              ctx.stroke()
              ctx.restore()
            }
            drawHeartCam(0, 0, -secAngle)
            drawHeartCam(-6.0, 0, -minAngle)
            drawHeartCam(6.0, 0, -hrAngle)

            ctx.fillStyle = '#F06449'
            ctx.fillRect(-5.6, 2.0, 9.2, 0.9)
            ctx.fillStyle = '#7CC4FA'
            ctx.fillRect(1.8, -3.4, 5.8, 0.8)
          }

          // EM-Glide Regulator (3-Arm Glide Wheel + Crescent Copper Yoke)
          if (spec.isEMGlide) {
            ctx.beginPath()
            ctx.arc(2.8, 6.4, 3.2, -0.3, Math.PI + 0.3)
            ctx.strokeStyle = '#B87333'
            ctx.lineWidth = 1.15
            ctx.stroke()
            ctx.save()
            ctx.translate(2.8, 6.4)
            ctx.rotate(tPhase * spec.glideRps * Math.PI * 2)
            ctx.strokeStyle = '#38BDF8'
            ctx.lineWidth = 0.42
            ctx.beginPath()
            ctx.arc(0, 0, 2.0, 0, Math.PI * 2)
            ctx.stroke()
            for (let k = 0; k < 3; k += 1) {
              const a = (k * Math.PI * 2) / 3
              ctx.beginPath()
              ctx.moveTo(0, 0)
              ctx.lineTo(Math.cos(a) * 2.0, Math.sin(a) * 2.0)
              ctx.stroke()
            }
            ctx.restore()
          }

          // Mechanical Escapement
          if (spec.hasEscapement) {
            drawToothedGear(ctx, 1.4, 6.4, 1.9, 15, tPhase * 4.2, '#4BAFA7', 3)
            ctx.save()
            ctx.translate(-1.3, 6.7)
            ctx.rotate(Math.sin(tPhase * 12) * 0.1)
            ctx.strokeStyle = '#4590CE'
            ctx.lineWidth = 0.36
            ctx.beginPath()
            ctx.moveTo(-2.1, 0)
            ctx.lineTo(0.8, 0.7)
            ctx.moveTo(0, 0)
            ctx.lineTo(0.8, -0.7)
            ctx.stroke()
            ctx.restore()
          }

          // Balance Wheel & Hairspring
          if (spec.hasBalance || spec.hairspringType) {
            ctx.save()
            ctx.translate(-4.5, 7.1)
            ctx.rotate(Math.sin(tPhase * 18.8) * 1.4)
            ctx.beginPath()
            ctx.arc(0, 0, 3.6, 0, Math.PI * 2)
            ctx.strokeStyle = '#AB70B6'
            ctx.lineWidth = 0.5
            ctx.stroke()
            for (let s = 0; s < 3; s += 1) {
              const a = (s * Math.PI * 2) / 3
              ctx.beginPath()
              ctx.moveTo(0, 0)
              ctx.lineTo(Math.cos(a) * 3.6, Math.sin(a) * 3.6)
              ctx.lineWidth = 0.24
              ctx.stroke()
            }
            ctx.restore()
            ctx.beginPath()
            ctx.arc(-4.5, 7.1, 1.85, 0, Math.PI * 2)
            ctx.strokeStyle = spec.hairspringType === 'blue_overcoil' ? '#2563EB' : spec.hairspringType === 'black_silicon' ? '#1E293B' : '#AB70B6'
            ctx.lineWidth = 0.38
            ctx.stroke()
          }

          // Orbital Tourbillon Carrier
          if (spec.hasTourbillon) {
            ctx.save()
            ctx.rotate(tPhase * 0.12)
            ctx.strokeStyle = '#DDA08E'
            ctx.lineWidth = 0.68
            ctx.beginPath()
            ctx.moveTo(-7.0, 0)
            ctx.lineTo(7.0, 0)
            ctx.moveTo(0, -7.0)
            ctx.lineTo(0, 7.0)
            ctx.stroke()
            ctx.beginPath()
            ctx.arc(7.0, 0, 2.0, 0, Math.PI * 2)
            ctx.strokeStyle = '#E3C068'
            ctx.stroke()
            ctx.restore()
          }

          // Translucent Winding Rotor Overlay
          if (spec.hasRotor) {
            ctx.save()
            ctx.rotate(tPhase * 0.45)
            ctx.beginPath()
            const rOut = plateR * 0.94
            if (spec.rotorStyle === 'skeleton_22k') {
              ctx.arc(0, 0, rOut, -Math.PI * 0.45, Math.PI * 0.45)
              ctx.arc(0, 0, rOut * 0.72, Math.PI * 0.45, -Math.PI * 0.45, true)
            } else {
              ctx.arc(0, 0, rOut, -Math.PI * 0.45, Math.PI * 0.45)
              ctx.arc(0, 0, 1.6, Math.PI * 0.45, -Math.PI * 0.45, true)
            }
            ctx.closePath()
            ctx.fillStyle = spec.rotorStyle === 'stamped' ? '#94A3B8' : '#DDA08E'
            ctx.globalAlpha = 0.25
            ctx.fill()
            ctx.restore()
          }

          // Subtle Ghost Hands Showing Live Cadence (1 Hz tick / 5 bps chrono / sweep)
          const drawGhostHand = (ang: number, len: number, width: number, color: string) => {
            ctx.save()
            ctx.rotate(-ang)
            ctx.beginPath()
            ctx.moveTo(0, 1.2)
            ctx.lineTo(0, -len)
            ctx.lineWidth = width
            ctx.lineCap = 'round'
            ctx.strokeStyle = color
            ctx.globalAlpha = 0.65
            ctx.stroke()
            ctx.restore()
          }
          drawGhostHand(hrAngle, 6.2, 0.52, handColors.hourMinuteBody)
          drawGhostHand(minAngle, 9.6, 0.34, handColors.hourMinuteBody)
          if (spec.showSecondsHand) {
            drawGhostHand(secAngle, 10.8, 0.18, handColors.secondsTip)
          }
        }
        ctx.restore()
      }
      rafId = window.requestAnimationFrame(render)
    }
    rafId = window.requestAnimationFrame(render)
    return () => {
      window.cancelAnimationFrame(rafId)
      resizeObserver?.disconnect()
    }
  }, [spec, playing, hasErrors, viewMode, theme, phaseRef])

  return (
    <div className="relative h-full w-full">
      <canvas ref={canvasRef} className="block h-full w-full" />
      <div className="pointer-events-none absolute bottom-2.5 right-2.5 z-10 rounded-full border border-[var(--wl-border)] bg-[var(--wl-surface)]/90 px-2.5 py-0.5 text-[10px] text-[var(--wl-text-muted)]">
        2D Schematic ({reason})
      </div>
    </div>
  )
}

export function NodePreview3D({
  spec,
  phaseRef,
  playing,
  explodeAmount,
  hasErrors,
  viewMode,
}: {
  spec: CustomWatchBlueprint
  phaseRef: React.MutableRefObject<number>
  playing: boolean
  explodeAmount: number
  hasErrors: boolean
  viewMode: 'movement' | 'watch'
}) {
  const theme = useWatchStore((s) => s.theme)
  const qualityMode = useWatchStore((s) => s.qualityMode)
  const materialMode = useWatchStore((s) => s.materialMode)
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const sceneBg = theme === 'dark' ? '#121417' : '#F8F8F8'

  return (
    <WebGLViewportGuard
      cameraPosition={[0, 27, 21]}
      fov={38}
      isAnimating={playing && !hasErrors}
      invalidateToken={`${spec.id}-${explodeAmount}-${viewMode}-${theme}-${materialMode}-${hasErrors}`}
      renderFallback={(reason) => (
        <NodePreviewCanvas2D
          spec={spec}
          phaseRef={phaseRef}
          playing={playing}
          hasErrors={hasErrors}
          viewMode={viewMode}
          reason={reason}
        />
      )}
    >
      <color attach="background" args={[sceneBg]} />
      <ambientLight intensity={theme === 'dark' ? 0.5 : 0.72} />
      <directionalLight position={[14, 24, 16]} intensity={theme === 'dark' ? 2.1 : 1.7} castShadow />
      <directionalLight position={[-12, 10, -14]} intensity={0.85} color="#7CC4FA" />

      <Environment resolution={qualityMode === 'eco' ? 128 : 256} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.6}
          color="#FFFFFF"
          position={[0, 14, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[18, 18, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.0}
          color="#FFF3E0"
          position={[14, 6, 4]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[12, 8, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.8}
          color="#E0F2FE"
          position={[-14, 6, -4]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[12, 8, 1]}
        />
      </Environment>

      <WorkbenchGrounding theme={theme} y={-2.8} radius={34} showHolderRing={viewMode === 'movement'} />

      {viewMode === 'movement' ? (
        <DynamicMovementAssembly3D
          spec={spec}
          phaseRef={phaseRef}
          playing={playing}
          explodeAmount={explodeAmount}
          hasErrors={hasErrors}
          materialMode={materialMode}
          theme={theme}
        />
      ) : (
        <CustomWatchFrontView3D
          spec={spec}
          phaseRef={phaseRef}
          playing={playing}
          hasErrors={hasErrors}
        />
      )}

      <NodeSceneCamera controlsRef={controlsRef} />
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={12}
        maxDistance={60}
      />
    </WebGLViewportGuard>
  )
}
