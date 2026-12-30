/**
 * CalibreBench — Build Mode: Guided Assembly Bench & Consequence Diagnostics.
 *
 * Phase 2.5 upgrades:
 * - Strictly horizontal XZ orientations for mainplate, holder ring, gasket & sapphire glass
 * - High-contrast luminous / coral-tipped WatchHandsAssembly synced with handFinish
 * - Eased drop-in arc + settle bounce + expanding lock-ring + 3D tool micro-actors (screwdriver, oiler, hand press)
 * - Cinematic 6-second Replay Build + Crystal Glass toggle + rich horology Part Info card & Tray summaries
 * - Full 2D HTML5 <canvas> schematic fallback if WebGL is unavailable/lost
 */

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Droplets,
  Eye,
  EyeOff,
  FlipHorizontal2,
  Info,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Square,
  Undo2,
  Volume2,
  VolumeX,
  Wand2,
  Wrench,
  X,
} from 'lucide-react'
import {
  ASSEMBLY_TOOLS,
  getAssemblyStepsForCaliber,
  getNextValidSteps,
  getStepById,
  getToolLabel,
  type AssemblyBuildMode,
  type AssemblyPresetId,
  type AssemblyStepDef,
} from '../data/assemblySteps'
import { findCaliber, SHOWCASE_CALIBERS, type LearnableCaliberId } from '../data/calibers'
import { computeGearPose } from '../engine/kinematics'
import { getOperationalStepId, useWatchStore } from '../store/watchStore'
import { getCaliberVisualPalette } from './HauteCaliber3D'
import { DedicatedMovement3D } from './movements'
import {
  createCaseHousingGeometry,
  createDialPlateGeometry,
  disposeGeometries,
  getHandStyleColors,
  HAND_FINISH_OPTIONS,
  CB216_LAYOUT,
} from './gearGeometry'
import {
  SapphireExhibitionGlass,
  WatchHandsAssembly,
  WorkbenchGrounding,
} from './MovementParts3D'
import { InfoTip } from './InfoTip'
import { WebGLViewportGuard } from './WebGLViewportGuard'

function mapPartIdToAssemblyStep(
  partId: string,
  caliberId: LearnableCaliberId,
): string {
  if (caliberId === 'cb_q10') {
    const map: Record<string, string> = {
      mainplate: 'mainplate',
      center_wheel: 'gear_train',
      third_wheel: 'gear_train',
      fourth_wheel: 'gear_train',
      stepper_rotor: 'stepper_rotor',
      copper_coil: 'copper_coil',
      pcb_ic: 'pcb_quartz',
      quartz_canister: 'pcb_quartz',
      coin_battery: 'battery_clamp',
      crown_stem: 'dial_hands',
    }
    return map[partId] ?? 'mainplate'
  }
  if (caliberId === 'cb_hc5') {
    const map: Record<string, string> = {
      mainplate: 'mainplate',
      copper_coil: 'quartz_train',
      stepper_rotor: 'quartz_train',
      pcb_ic: 'pcb_battery',
      coin_battery: 'pcb_battery',
      heart_cams: 'chrono_cams',
      start_stop_lever: 'start_stop_lever',
      reset_hammer: 'reset_hammer',
      crown_stem: 'case_pushers',
    }
    return map[partId] ?? 'mainplate'
  }
  if (caliberId === 'cb_eg72') {
    const map: Record<string, string> = {
      mainplate: 'mainplate',
      mainspring_barrel: 'barrel',
      center_wheel: 'gear_train',
      third_wheel: 'gear_train',
      fourth_wheel: 'gear_train',
      reserve_diff: 'reserve_diff',
      glide_wheel: 'glide_wheel',
      crown_stem: 'winding_stem',
      automatic_rotor: 'rotor',
      em_brake_coil: 'em_brake_coil',
      pcb_ic: 'quartz_flex_ic',
      quartz_canister: 'quartz_flex_ic',
    }
    return map[partId] ?? 'mainplate'
  }
  if (caliberId === 'cb_ot4') {
    const map: Record<string, string> = {
      mainplate: 'mainplate',
      barrel: 'magic_lever',
      mainspring_barrel: 'barrel',
      center_wheel: 'pallet_cock',
      balance_wheel: 'balance_assembly',
      pallet_fork: 'rotor',
      rotor: 'magic_lever',
    }
    return map[partId] ?? 'mainplate'
  }
  const mechMap: Record<string, string> = {
    mainplate: 'mainplate',
    ruby_jewel: 'mainplate',
    mainspring_barrel: 'barrel',
    center_wheel: 'gear_train',
    third_wheel: 'gear_train',
    fourth_wheel: 'gear_train',
    escape_wheel: 'gear_train',
    ratchet_wheel: 'ratchet_click',
    reversing_wheels: 'ratchet_click',
    crown_stem: 'winding_stem',
    pallet_fork: 'pallet_fork',
    balance_wheel: 'balance_assembly',
    blue_overcoil: 'balance_assembly',
    automatic_rotor: 'rotor',
    peripheral_rotor: 'rotor',
  }
  return mechMap[partId] ?? 'mainplate'
}

function formatStopwatch(totalSeconds: number): string {
  const secs = Math.max(0, Math.floor(totalSeconds))
  const mm = String(Math.floor(secs / 60)).padStart(2, '0')
  const ss = String(secs % 60).padStart(2, '0')
  return `${mm}:${ss}`
}

/**
 * Smoothly glides camera between Movement side (+Y), Escapement close-up, and Dial side (-Y),
 * immediately releasing OrbitControls when the user drags.
 */
function BenchCameraRig({
  cameraSide,
  focusHintStepId,
}: {
  cameraSide: 'movement' | 'dial'
  focusHintStepId: string | null
}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const { camera, invalidate } = useThree()
  const isAnimatingRef = useRef(false)
  const desiredPosRef = useRef(new THREE.Vector3(0, 27, 21))
  const desiredTargetRef = useRef(new THREE.Vector3(0, 1.4, 0))

  useEffect(() => {
    if (cameraSide === 'dial') {
      desiredPosRef.current.set(0, -28, -12)
      desiredTargetRef.current.set(0, -0.6, 0)
    } else if (
      focusHintStepId === 'pallet_fork' ||
      focusHintStepId === 'pallet_cock' ||
      focusHintStepId === 'balance_assembly'
    ) {
      desiredPosRef.current.set(-1.0, 16.5, 17.5)
      desiredTargetRef.current.set(-1.6, 2.2, 6.8)
    } else {
      desiredPosRef.current.set(0, 27, 21)
      desiredTargetRef.current.set(0, 1.4, 0)
    }
    isAnimatingRef.current = true
    invalidate()
  }, [cameraSide, focusHintStepId, invalidate])

  useFrame((_, delta) => {
    if (!isAnimatingRef.current || !controlsRef.current) return
    const alpha = Math.min(1, delta * 5.2)
    camera.position.lerp(desiredPosRef.current, alpha)
    controlsRef.current.target.lerp(desiredTargetRef.current, alpha)
    controlsRef.current.update()
    invalidate()

    if (
      camera.position.distanceTo(desiredPosRef.current) < 0.08 &&
      controlsRef.current.target.distanceTo(desiredTargetRef.current) < 0.08
    ) {
      isAnimatingRef.current = false
    }
  })

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={8}
      maxDistance={62}
      minPolarAngle={0.06}
      maxPolarAngle={Math.PI * 0.94}
      onStart={() => {
        isAnimatingRef.current = false
      }}
    />
  )
}

/**
 * Eased cubic drop-in arc with subtle crisp settle bounce (~460 ms).
 */
function AnimatedSeat({
  startOffset,
  children,
}: {
  startOffset: [number, number, number]
  children: ReactNode
}) {
  const groupRef = useRef<THREE.Group | null>(null)
  const progressRef = useRef(0)

  useEffect(() => {
    progressRef.current = 0
    if (groupRef.current) {
      groupRef.current.position.set(startOffset[0], startOffset[1], startOffset[2])
    }
  }, [startOffset])

  useFrame((_, delta) => {
    if (!groupRef.current || progressRef.current >= 1) return
    progressRef.current = Math.min(1, progressRef.current + delta * 2.2)
    const t = progressRef.current
    // Cubic ease-out + subtle damped settle bounce at t > 0.72
    const inv = 1 - t
    const cubicInv = inv * inv * inv
    const settleBounce =
      t > 0.72 ? Math.sin(((t - 0.72) / 0.28) * Math.PI) * 0.14 * (1 - t) : 0
    groupRef.current.position.set(
      startOffset[0] * cubicInv,
      startOffset[1] * cubicInv + settleBounce,
      startOffset[2] * cubicInv,
    )
  })

  return <group ref={groupRef}>{children}</group>
}

/**
 * Expanding concentric lock-ring pulse emitted when a component seats (0.5 s fade).
 */
function SeatLockPulseRing() {
  const lastSeatEvent = useWatchStore((s) => s.assembly.lastSeatEvent)
  const meshRef = useRef<THREE.Mesh | null>(null)
  const matRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const ageRef = useRef(1)

  useEffect(() => {
    if (!lastSeatEvent) return
    ageRef.current = 0
    if (meshRef.current) {
      meshRef.current.position.set(
        lastSeatEvent.pos[0],
        lastSeatEvent.pos[1] + 0.15,
        lastSeatEvent.pos[2],
      )
      meshRef.current.scale.setScalar(1)
      meshRef.current.visible = true
    }
  }, [lastSeatEvent])

  useFrame((_, delta) => {
    if (!meshRef.current || !matRef.current || ageRef.current >= 0.5) {
      if (meshRef.current) meshRef.current.visible = false
      return
    }
    ageRef.current += delta
    const p = Math.min(1, ageRef.current / 0.5)
    meshRef.current.scale.setScalar(1 + p * 1.9)
    matRef.current.opacity = 0.85 * (1 - p)
  })

  return (
    <mesh
      ref={meshRef}
      visible={false}
      rotation={[-Math.PI / 2, 0, 0]}
    >
      <ringGeometry args={[1.2, 1.58, 36]} />
      <meshStandardMaterial
        ref={matRef}
        color="#C8A96A"
        emissive="#7CC4FA"
        emissiveIntensity={0.65}
        transparent
        opacity={0}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  )
}

/**
 * Sleek 3D tool micro-actors animated for ~0.6 s on screw tightening, oil drops, and hand pressing.
 */
function ToolActionActor() {
  const lastToolAction = useWatchStore((s) => s.assembly.lastToolAction)
  const actorRef = useRef<THREE.Group | null>(null)
  const screwShaftRef = useRef<THREE.Group | null>(null)
  const oilRingRef = useRef<THREE.Mesh | null>(null)
  const oilMatRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const pressCollarRef = useRef<THREE.Mesh | null>(null)
  const ageRef = useRef(1)

  useEffect(() => {
    if (!lastToolAction) return
    ageRef.current = 0
  }, [lastToolAction])

  useFrame((_, delta) => {
    if (!lastToolAction || !actorRef.current) return
    if (ageRef.current >= 0.65) {
      actorRef.current.visible = false
      return
    }
    actorRef.current.visible = true
    ageRef.current += delta
    const t = Math.min(1, ageRef.current / 0.65)
    const [tx, ty, tz] = lastToolAction.pos

    if (lastToolAction.kind === 'screw' && screwShaftRef.current) {
      const lift = t < 0.2 ? (1 - t / 0.2) * 3.5 : t > 0.78 ? ((t - 0.78) / 0.22) * 3.5 : 0
      screwShaftRef.current.position.set(tx, ty + 0.2 + lift, tz)
      screwShaftRef.current.rotation.y = t * Math.PI * 3 // 540° turn
    } else if (lastToolAction.kind === 'oil' && oilRingRef.current && oilMatRef.current) {
      const beadY = t < 0.25 ? (1 - t / 0.25) * 1.8 : 0.04
      oilRingRef.current.position.set(tx, ty + beadY, tz)
      oilRingRef.current.scale.setScalar(0.4 + t * 1.45)
      oilMatRef.current.opacity = 0.9 * (1 - Math.pow(t, 1.5))
    } else if (lastToolAction.kind === 'hand_press' && pressCollarRef.current) {
      const pressDepth = t < 0.4 ? -2.8 + (t / 0.4) * 2.75 : -0.05 - ((t - 0.4) / 0.6) * 2.8
      pressCollarRef.current.position.set(tx, ty + pressDepth, tz)
    }
  })

  if (!lastToolAction) return null

  return (
    <group ref={actorRef} visible={false}>
      {lastToolAction.kind === 'screw' && (
        <group ref={screwShaftRef}>
          <mesh position={[0, 1.8, 0]}>
            <cylinderGeometry args={[0.16, 0.16, 3.2, 12]} />
            <meshStandardMaterial color="#3B82F6" metalness={0.85} roughness={0.22} />
          </mesh>
          <mesh position={[0, 0.15, 0]}>
            <boxGeometry args={[0.55, 0.3, 0.12]} />
            <meshStandardMaterial color="#E2E8F0" metalness={0.9} roughness={0.18} />
          </mesh>
        </group>
      )}

      {lastToolAction.kind === 'oil' && (
        <mesh ref={oilRingRef} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.25, 0.72, 24]} />
          <meshStandardMaterial
            ref={oilMatRef}
            color={lastToolAction.colorHex ?? '#4BAFA7'}
            emissive={lastToolAction.colorHex ?? '#4BAFA7'}
            emissiveIntensity={0.8}
            transparent
            opacity={0.9}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}

      {lastToolAction.kind === 'hand_press' && (
        <mesh ref={pressCollarRef}>
          <cylinderGeometry args={[0.85, 0.75, 2.2, 20]} />
          <meshStandardMaterial color="#C8A96A" metalness={0.75} roughness={0.28} />
        </mesh>
      )}
    </group>
  )
}

/**
 * Interactive 3D Assembly Bench scene.
 */
function CaliberBenchScene() {
  const activeCaliberId = useWatchStore((s) => s.activeCaliberId)
  const theme = useWatchStore((s) => s.theme)
  const qualityMode = useWatchStore((s) => s.qualityMode)
  const materialMode = useWatchStore((s) => s.materialMode)
  const handFinish = useWatchStore((s) => s.handFinish)
  const crystalGlassVisible = useWatchStore((s) => s.crystalGlassVisible)
  const installedPartIds = useWatchStore((s) => s.assembly.installedPartIds)
  const oiledCheckpointIds = useWatchStore((s) => s.assembly.oiledCheckpointIds)
  const oilApplications = useWatchStore((s) => s.assembly.oilApplications)
  const tightenedScrewIds = useWatchStore((s) => s.assembly.tightenedScrewIds)
  const buildMode = useWatchStore((s) => s.assembly.buildMode)
  const cameraSide = useWatchStore((s) => s.assembly.cameraSide)

  const attemptInstallPart = useWatchStore((s) => s.attemptInstallPart)
  const attemptOilPoint = useWatchStore((s) => s.attemptOilPoint)
  const attemptTightenScrew = useWatchStore((s) => s.attemptTightenScrew)
  const setInspectedStepId = useWatchStore((s) => s.setInspectedStepId)

  useEffect(() => {
    return () => {
      if (typeof document !== 'undefined') {
        document.body.style.cursor = 'auto'
      }
    }
  }, [])

  const calSteps = useMemo(
    () => getAssemblyStepsForCaliber(activeCaliberId),
    [activeCaliberId],
  )
  const installedSet = useMemo(() => new Set(installedPartIds), [installedPartIds])
  const nextGuidedStep = useMemo(() => {
    if (buildMode !== 'guided') return null
    return getNextValidSteps(installedPartIds, activeCaliberId)[0] ?? null
  }, [buildMode, installedPartIds, activeCaliberId])

  const nextActiveStepId = useMemo(
    () => getNextValidSteps(installedPartIds, activeCaliberId)[0]?.id ?? null,
    [installedPartIds, activeCaliberId],
  )

  const sceneBg = theme === 'dark' ? '#121417' : '#F8F8F8'
  const isRealistic = materialMode === 'realistic'
  const activeCal = useMemo(() => findCaliber(activeCaliberId), [activeCaliberId])
  const isOperational = useWatchStore((s) => s.assembly.movementHealth.isOperational)
  const simAmplitudeDeg = useWatchStore(
    (s) => s.assembly.movementHealth.simulatedAmplitudeDeg,
  )

  const geos = useMemo(
    () => ({
      dialPlate: createDialPlateGeometry(14.25, 0.4),
      caseHousing: createCaseHousingGeometry(14.35, 17.6, 5.4),
    }),
    [],
  )

  useEffect(() => {
    return () => {
      disposeGeometries(Object.values(geos))
    }
  }, [geos])

  const hourHandRef = useRef<THREE.Group | null>(null)
  const minuteHandRef = useRef<THREE.Group | null>(null)
  const secondsHandRef = useRef<THREE.Group | null>(null)
  const ghostMatRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const guideBeamMatRef = useRef<THREE.MeshStandardMaterial | null>(null)

  useFrame((stateClock, delta) => {
    const s = useWatchStore.getState()
    if (s.assembly.benchRunning) {
      s.tickSimulation(delta)
    }

    if (ghostMatRef.current) {
      ghostMatRef.current.opacity =
        0.38 + 0.25 * Math.sin(stateClock.clock.elapsedTime * 4.5)
    }
    if (guideBeamMatRef.current) {
      guideBeamMatRef.current.opacity =
        0.45 + 0.25 * Math.sin(stateClock.clock.elapsedTime * 5.2)
    }

    const updated = useWatchStore.getState()
    const cal = findCaliber(updated.activeCaliberId)
    const isRunningLive =
      updated.assembly.benchRunning && updated.assembly.movementHealth.isOperational

    const pose = computeGearPose({
      phase: updated.phase,
      powerReservePct: updated.powerReservePct,
      beatRateVph: updated.beatRateVph,
      crownPosition: 0,
      isPlaying: isRunningLive,
      speedMultiplier: 1,
      manualCrownAngleRad: updated.manualCrownAngleRad,
      steppedEscapement: updated.steppedEscapement,
      rotorAngleRad: updated.rotorAngleRad,
      engineType: cal.engineType,
      chronoRunning: updated.chronoRunning,
      chronoElapsedSeconds: updated.chronoElapsedSeconds,
      chronoResetAgeSec: updated.chronoResetAtMs
        ? (Date.now() - updated.chronoResetAtMs) / 1000
        : 99,
      amplitudeOverrideDeg: cal.isMechanical
        ? updated.assembly.movementHealth.simulatedAmplitudeDeg
        : undefined,
    })

    if (hourHandRef.current) hourHandRef.current.rotation.y = pose.hourWheelAngleRad
    if (minuteHandRef.current) minuteHandRef.current.rotation.y = pose.centerWheelAngleRad
    if (secondsHandRef.current) {
      secondsHandRef.current.rotation.y =
        cal.engineType === 'meca_quartz'
          ? pose.chronoSecondsAngleRad
          : cal.engineType === 'quartz'
            ? pose.quartzSecondsAngleRad
            : pose.fourthWheelAngleRad
    }
  })

  const setCursor = (pointer: boolean) => {
    if (typeof document !== 'undefined') {
      document.body.style.cursor = pointer ? 'pointer' : 'auto'
    }
  }

  const getStepOffset = (id: string): [number, number, number] =>
    getStepById(id, activeCaliberId)?.startOffset ?? [0, 8, 0]

  const inspectStep = (stepId: string) => {
    setInspectedStepId(stepId)
  }

  const exposedOilCheckpoints = useMemo(() => {
    if (buildMode !== 'expert') return []
    return calSteps
      .filter(
        (st) =>
          st.oilCheckpoint &&
          installedSet.has(st.id) &&
          !installedSet.has(st.oilCheckpoint.coveredByStepId),
      )
      .map((st) => st.oilCheckpoint!)
  }, [buildMode, installedSet, calSteps])

  const exposedScrewCheckpoints = useMemo(() => {
    if (buildMode !== 'expert') return []
    return calSteps
      .filter(
        (st) =>
          st.screwCheckpoint &&
          installedSet.has(st.id) &&
          !installedSet.has(st.screwCheckpoint.coveredByStepId),
      )
      .map((st) => st.screwCheckpoint!)
  }, [buildMode, installedSet, calSteps])

  const showDial = installedSet.has('dial') || installedSet.has('dial_hands')
  const showHandsHM = installedSet.has('hands_hm') || installedSet.has('dial_hands')
  const showHandSec = installedSet.has('hand_sec') || installedSet.has('dial_hands')

  return (
    <>
      <color attach="background" args={[sceneBg]} />

      <ambientLight intensity={theme === 'dark' ? 0.5 : 0.74} />
      <directionalLight
        position={[14, 24, 16]}
        intensity={theme === 'dark' ? 1.55 : 1.35}
        castShadow
      />
      <directionalLight
        position={[-16, -20, -12]}
        intensity={theme === 'dark' ? 0.95 : 0.8}
        color={theme === 'dark' ? '#E6E8EC' : '#FFFFFF'}
      />

      <Environment resolution={qualityMode === 'eco' ? 128 : 256} frames={1}>
        <Lightformer
          form="rect"
          intensity={isRealistic ? 2.8 : 1.5}
          position={[0, 18, 0]}
          scale={[18, 18, 1]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={isRealistic ? 2.2 : 1.1}
          position={[-16, 8, -8]}
          scale={[18, 8, 1]}
          rotation={[0, Math.PI / 3, 0]}
          color="#FFF5E6"
        />
        <Lightformer
          form="rect"
          intensity={isRealistic ? 2.0 : 1.0}
          position={[16, -8, 8]}
          scale={[18, 8, 1]}
          rotation={[0, -Math.PI / 3, 0]}
          color="#E6F2FF"
        />
      </Environment>

      <BenchCameraRig
        cameraSide={cameraSide}
        focusHintStepId={nextActiveStepId}
      />

      {/* Horizontal Movement Holder Ring + Swiss Atelier Bench Mat */}
      <WorkbenchGrounding theme={theme} />

      <DedicatedMovement3D
        caliberId={activeCaliberId}
        mode={materialMode}
        theme={theme}
        installedSteps={installedSet}
        isBenchMode
        isOperational={isOperational}
        amplitudeOverrideDeg={activeCal.isMechanical ? simAmplitudeDeg : undefined}
        onSelectPart={(pid) => inspectStep(mapPartIdToAssemblyStep(pid, activeCaliberId))}
      />

      {/* CB-HC5 Side Chrono Pushers step */}
      {activeCaliberId === 'cb_hc5' && installedSet.has('case_pushers') && (
        <AnimatedSeat startOffset={getStepOffset('case_pushers')}>
          <group
            onClick={(ev) => {
              ev.stopPropagation()
              inspectStep('case_pushers')
            }}
          >
            {[-Math.PI / 6, Math.PI / 6].map((ang, idx) => (
              <mesh
                key={idx}
                position={[Math.cos(ang) * 15.2, 1.4, Math.sin(ang) * 15.2]}
                rotation={[0, -ang, Math.PI / 2]}
                castShadow
              >
                <cylinderGeometry args={[0.95, 1.1, 2.2, 18]} />
                <meshStandardMaterial color="#CBD5E1" metalness={0.88} roughness={0.22} />
              </mesh>
            ))}
          </group>
        </AnimatedSeat>
      )}

      {/* Dial step (-Y facing) */}
      {showDial && activeCaliberId !== 'cb_ot4' && (
        <AnimatedSeat startOffset={getStepOffset(installedSet.has('dial_hands') ? 'dial_hands' : 'dial')}>
          <group
            position={[0, -0.58, 0]}
            onClick={(ev) => {
              ev.stopPropagation()
              inspectStep(installedSet.has('dial_hands') ? 'dial_hands' : 'dial')
            }}
            onPointerOver={() => setCursor(true)}
            onPointerOut={() => setCursor(false)}
          >
            <mesh geometry={geos.dialPlate} receiveShadow>
              <meshStandardMaterial
                color={
                  activeCaliberId === 'cb_eg72' || activeCaliberId === 'cb_hc5'
                    ? '#EEF2F6'
                    : theme === 'dark'
                      ? '#1E2430'
                      : '#E9ECF2'
                }
                metalness={0.45}
                roughness={0.34}
              />
            </mesh>
            {Array.from({ length: 12 }).map((_, i) => {
              if (i === 3 && activeCaliberId !== 'cb_hc5') return null
              const a = (i / 12) * Math.PI * 2
              return (
                <mesh
                  key={i}
                  position={[-Math.sin(a) * 12.2, -0.24, -Math.cos(a) * 12.2]}
                  rotation={[0, a, 0]}
                >
                  <boxGeometry args={[i === 0 ? 0.65 : 0.35, 0.14, 1.4]} />
                  <meshStandardMaterial color="#C8A96A" metalness={0.88} roughness={0.22} />
                </mesh>
              )
            })}
          </group>
        </AnimatedSeat>
      )}

      {/* Watch Hands (-Y facing) */}
      {(showHandsHM || showHandSec) && activeCaliberId !== 'cb_ot4' && (
        <group
          onClick={(ev) => {
            ev.stopPropagation()
            inspectStep(
              installedSet.has('dial_hands')
                ? 'dial_hands'
                : showHandSec
                  ? 'hand_sec'
                  : 'hands_hm',
            )
          }}
        >
          <WatchHandsAssembly
            handFinish={handFinish}
            showHourMinute={showHandsHM}
            showSeconds={showHandSec}
            yHour={-0.94}
            yMinute={-1.12}
            ySeconds={-1.32}
            hourRef={hourHandRef}
            minuteRef={minuteHandRef}
            secondsRef={secondsHandRef}
          />
        </group>
      )}

      {/* Case Housing, Gasket & Crystal */}
      {installedSet.has('case_caseback') && (
        <AnimatedSeat startOffset={getStepOffset('case_caseback')}>
          {activeCaliberId === 'cb_ot4' ? (
            <group
              position={[0, 0.5, 0]}
              onClick={(ev) => {
                ev.stopPropagation()
                inspectStep('case_caseback')
              }}
            >
              <mesh geometry={geos.caseHousing} position={[0, 1.25, 0]} castShadow>
                <meshStandardMaterial color="#DDA08E" metalness={0.84} roughness={0.26} />
              </mesh>
              {crystalGlassVisible && (
                <mesh position={[0, 3.05, 0]}>
                  <sphereGeometry args={[14.25, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.45]} />
                  <meshPhysicalMaterial
                    color="#EEF6FF"
                    transparent
                    opacity={0.14}
                    roughness={0.04}
                    metalness={0.05}
                    clearcoat={1}
                    depthWrite={false}
                  />
                </mesh>
              )}
            </group>
          ) : (
            <group
              position={[0, 1.75, 0]}
              onClick={(ev) => {
                ev.stopPropagation()
                inspectStep('case_caseback')
              }}
              onPointerOver={() => setCursor(true)}
              onPointerOut={() => setCursor(false)}
            >
              <mesh geometry={geos.caseHousing} castShadow receiveShadow>
                <meshStandardMaterial color="#B8C0CA" metalness={0.9} roughness={0.22} />
              </mesh>
              <mesh position={[0, 2.75, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <torusGeometry args={[15.1, 0.2, 10, 56]} />
                <meshStandardMaterial color="#181A1F" roughness={0.85} />
              </mesh>
              {crystalGlassVisible && (
                <SapphireExhibitionGlass y={3.55} radius={14.3} />
              )}
            </group>
          )}
        </AnimatedSeat>
      )}

      {/* Expanding Concentric Lock-Ring on part seat */}
      <SeatLockPulseRing />

      {/* Animated Screwdriver / Oiler / Hand Press Micro-Actors */}
      <ToolActionActor />

      {/* Guided Mode Translucent Target Ghost + Vertical Alignment Guide */}
      {nextGuidedStep && (
        <group
          position={nextGuidedStep.targetPos}
          onClick={(ev) => {
            ev.stopPropagation()
            attemptInstallPart(nextGuidedStep.id)
          }}
          onPointerOver={() => setCursor(true)}
          onPointerOut={() => setCursor(false)}
        >
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[2.0, 3.2, 36]} />
            <meshStandardMaterial
              ref={ghostMatRef}
              color="#7CC4FA"
              emissive="#7CC4FA"
              emissiveIntensity={0.68}
              transparent
              opacity={0.48}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          <mesh>
            <cylinderGeometry args={[2.1, 2.1, 0.55, 24, 1, true]} />
            <meshStandardMaterial
              color="#C8A96A"
              emissive="#C8A96A"
              emissiveIntensity={0.5}
              wireframe
              transparent
              opacity={0.7}
            />
          </mesh>
          {/* Slender vertical alignment beacon line */}
          <mesh
            position={[
              0,
              nextGuidedStep.side === 'dial' ? -2.8 : 2.8,
              0,
            ]}
          >
            <cylinderGeometry args={[0.045, 0.045, 5.4, 8]} />
            <meshStandardMaterial
              ref={guideBeamMatRef}
              color="#7CC4FA"
              emissive="#7CC4FA"
              emissiveIntensity={0.75}
              transparent
              opacity={0.55}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* Expert Mode Interactive Ruby Jewel Oiling Checkpoints */}
      {exposedOilCheckpoints.map((cp) => {
        const oiled = oiledCheckpointIds.includes(cp.id)
        const app = oilApplications[cp.id]
        const wrongOil = oiled && app !== cp.recommendedOil
        const ringColor = !oiled ? '#DA8C9C' : wrongOil ? '#F59E0B' : '#10B981'

        return (
          <group
            key={cp.id}
            position={cp.jewelPos}
            onClick={(ev) => {
              ev.stopPropagation()
              attemptOilPoint(cp.id)
            }}
            onPointerOver={() => setCursor(true)}
            onPointerOut={() => setCursor(false)}
          >
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.52, 0.96, 24]} />
              <meshStandardMaterial
                color={ringColor}
                emissive={ringColor}
                emissiveIntensity={0.75}
                side={THREE.DoubleSide}
              />
            </mesh>
            <mesh>
              <cylinderGeometry args={[0.45, 0.45, 0.25, 16]} />
              <meshStandardMaterial color={ringColor} transparent opacity={0.45} />
            </mesh>
          </group>
        )
      })}

      {/* Expert Mode Interactive Screw Tightening Checkpoints */}
      {exposedScrewCheckpoints.map((sc) => {
        const tightened = tightenedScrewIds.includes(sc.id)
        const yLift = tightened ? 0 : 0.36
        const screwColor = tightened ? '#10B981' : '#7CC4FA'

        return (
          <group
            key={sc.id}
            position={[sc.screwPos[0], sc.screwPos[1] + yLift, sc.screwPos[2]]}
            rotation={[0, tightened ? Math.PI / 4 : 0, 0]}
            onClick={(ev) => {
              ev.stopPropagation()
              attemptTightenScrew(sc.id)
            }}
            onPointerOver={() => setCursor(true)}
            onPointerOut={() => setCursor(false)}
          >
            <mesh>
              <cylinderGeometry args={[0.48, 0.48, 0.22, 16]} />
              <meshStandardMaterial
                color={screwColor}
                emissive={screwColor}
                emissiveIntensity={tightened ? 0.25 : 0.65}
                metalness={0.8}
                roughness={0.22}
              />
            </mesh>
            <mesh position={[0, 0.12, 0]}>
              <boxGeometry args={[0.78, 0.04, 0.12]} />
              <meshStandardMaterial color="#121417" />
            </mesh>
          </group>
        )
      })}
    </>
  )
}

/**
 * Returns calibre-appropriate empty-state guidance for the "What Went Wrong?" diagnostics tab.
 */
function getEmptyDiagnosticsGuidance(caliberId: LearnableCaliberId): string {
  switch (caliberId) {
    case 'cb_q10':
      return 'No electronic or stepping faults logged. Keep the CMOS IC static-safe, route non-magnetic tweezers clear of the exposed copper coil windings, seat the notched U-stator flat, and verify 1.55 V Ag₂O cell polarity (+ up).'
    case 'cb_hc5':
      return 'No hybrid chronograph faults logged. Keep both enameled copper coils untouched by metal tips, align the Start/Stop lever return spring cleanly, center the dual-beak reset hammer over all 3 heart cams, and secure the battery clip.'
    case 'cb_eg72':
      return 'No electromagnetic glide faults logged. Keep the 3-arm Glide Wheel ruby pivots lightly oiled with Oiler A (Light), confirm the crescent EM stator clears copper windings, and seat the 72h power-reserve differential squarely.'
    case 'cb_ot4':
      return 'No orbital tourbillon faults logged. Seat both manual barrels cleanly beneath the celestial plate, confirm the 4-arm vertical satellite column rides level before capping, and apply Oiler A (Light) strictly to cap jewels.'
    default:
      return 'No mechanical faults logged. Keep ruby jewels clean, match Oiler A (Light) vs. Oiler B (Heavy) viscosity, and seat the Pallet Fork before installing the Balance Assembly.'
  }
}

/**
 * Interactive Layered & Animated 2D HTML5 <canvas> Bench fallback across all 9 showcase calibres.
 */
function BenchSchematic2D({ reason }: { reason: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const seatTimesRef = useRef<Map<string, number>>(new Map())
  const prevInstalledRef = useRef<Set<string>>(new Set())
  const prevCalIdRef = useRef<string>('')
  const theme = useWatchStore((s) => s.theme)
  const materialMode = useWatchStore((s) => s.materialMode)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let rafId = 0
    let lastTime = performance.now()

    const drawGear = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      r: number,
      teeth: number,
      rotRad: number,
      color: string,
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
      ctx.fillStyle = color
      ctx.fill()
      ctx.lineWidth = 0.14
      ctx.strokeStyle = '#111827'
      ctx.stroke()

      if (spokes > 0 && r > 1.8) {
        ctx.fillStyle = 'rgba(15, 20, 26, 0.42)'
        for (let s = 0; s < spokes; s += 1) {
          const sa = (s * Math.PI * 2) / spokes + 0.18
          const ea = ((s + 1) * Math.PI * 2) / spokes - 0.18
          ctx.beginPath()
          ctx.arc(0, 0, r * 0.7, sa, ea)
          ctx.arc(0, 0, r * 0.28, ea, sa, true)
          ctx.closePath()
          ctx.fill()
        }
      }
      ctx.beginPath()
      ctx.arc(0, 0, Math.max(0.24, r * 0.12), 0, Math.PI * 2)
      ctx.fillStyle = '#DA8C9C'
      ctx.fill()
      ctx.restore()
    }

    const withSeatAnim = (
      ctx: CanvasRenderingContext2D,
      stepId: string,
      anchor: readonly [number, number],
      now: number,
      drawFn: () => void,
    ) => {
      const startedAt = seatTimesRef.current.get(stepId) ?? now
      const t = Math.min(1, Math.max(0, (now - startedAt) / 280))
      const eased = 1 - Math.pow(1 - t, 3)
      const s = 0.78 + 0.22 * eased
      ctx.save()
      ctx.globalAlpha = eased
      ctx.translate(anchor[0], anchor[1])
      ctx.scale(s, s)
      ctx.translate(-anchor[0], -anchor[1])
      drawFn()
      ctx.restore()
    }

    const renderFrame = (now: number) => {
      const dt = Math.min(0.08, (now - lastTime) / 1000)
      lastTime = now

      const s = useWatchStore.getState()
      if (s.assembly.benchRunning) {
        s.tickSimulation(dt)
      }

      const updated = useWatchStore.getState()
      const a = updated.assembly
      const calSteps = getAssemblyStepsForCaliber(updated.activeCaliberId)
      const installed = new Set(a.installedPartIds)

      if (prevCalIdRef.current !== updated.activeCaliberId) {
        prevCalIdRef.current = updated.activeCaliberId
        seatTimesRef.current.clear()
        prevInstalledRef.current = new Set(a.installedPartIds)
        a.installedPartIds.forEach((id) => seatTimesRef.current.set(id, now - 400))
      } else {
        for (const id of a.installedPartIds) {
          if (!prevInstalledRef.current.has(id)) {
            seatTimesRef.current.set(id, now)
          }
        }
        for (const id of Array.from(prevInstalledRef.current)) {
          if (!installed.has(id)) {
            seatTimesRef.current.delete(id)
          }
        }
        prevInstalledRef.current = new Set(a.installedPartIds)
      }

      const palette = getCaliberVisualPalette(updated.activeCaliberId, updated.materialMode)
      const hColors = getHandStyleColors(updated.handFinish)
      const isRunningLive = a.benchRunning && a.movementHealth.isOperational

      const calSpec = findCaliber(updated.activeCaliberId)
      const pose = computeGearPose({
        phase: updated.phase,
        powerReservePct: updated.powerReservePct,
        beatRateVph: updated.beatRateVph,
        crownPosition: 0,
        isPlaying: isRunningLive,
        speedMultiplier: 1,
        manualCrownAngleRad: updated.manualCrownAngleRad,
        rotorAngleRad: updated.rotorAngleRad,
        engineType: calSpec.engineType,
        chronoRunning: updated.chronoRunning,
        chronoElapsedSeconds: updated.chronoElapsedSeconds,
        chronoResetAgeSec: updated.chronoResetAtMs
          ? (Date.now() - updated.chronoResetAtMs) / 1000
          : 99,
        amplitudeOverrideDeg: calSpec.isMechanical
          ? a.movementHealth.simulatedAmplitudeDeg
          : undefined,
      })

      const rect = canvas.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      if (
        canvas.width !== Math.round(rect.width * dpr) ||
        canvas.height !== Math.round(rect.height * dpr)
      ) {
        canvas.width = Math.max(1, Math.round(rect.width * dpr))
        canvas.height = Math.max(1, Math.round(rect.height * dpr))
      }

      const ctx = canvas.getContext('2d')
      if (!ctx) return

      ctx.save()
      ctx.scale(dpr, dpr)
      ctx.fillStyle = updated.theme === 'dark' ? '#121417' : '#F8F8F8'
      ctx.fillRect(0, 0, rect.width, rect.height)

      const availH = Math.max(120, rect.height - 118)
      const scale = Math.min(rect.width - 24, availH) / 36
      ctx.translate(rect.width / 2, rect.height / 2 + 12)
      ctx.scale(scale, scale)

      // Subtle watchmaker bench cushion ring
      ctx.beginPath()
      ctx.arc(0, 0, 15.2, 0, Math.PI * 2)
      ctx.lineWidth = 0.75
      ctx.strokeStyle = updated.theme === 'dark' ? '#2A303B' : '#CBD5E1'
      ctx.stroke()

      if (a.cameraSide === 'dial') {
        if (installed.has('dial') || installed.has('dial_hands')) {
          withSeatAnim(ctx, installed.has('dial') ? 'dial' : 'dial_hands', [0, 0], now, () => {
            ctx.beginPath()
            ctx.arc(0, 0, 14.25, 0, Math.PI * 2)
            ctx.fillStyle = updated.theme === 'dark' ? '#1E2430' : '#E9ECF2'
            ctx.fill()
            ctx.strokeStyle = '#C8A96A'
            ctx.lineWidth = 0.24
            ctx.stroke()
            for (let m = 0; m < 12; m += 1) {
              const ang = (m * Math.PI * 2) / 12
              ctx.save()
              ctx.rotate(ang)
              ctx.fillStyle = '#C8A96A'
              ctx.fillRect(-0.22, -13.1, 0.44, 1.35)
              ctx.restore()
            }
          })
        }
        if (installed.has('hands_hm') || installed.has('dial_hands')) {
          const drawTaperedHand = (ang: number, len: number, baseW: number, col: string) => {
            ctx.save()
            ctx.rotate(-ang)
            ctx.beginPath()
            ctx.moveTo(-baseW * 0.5, 1.2)
            ctx.lineTo(-baseW * 0.22, -len)
            ctx.lineTo(baseW * 0.22, -len)
            ctx.lineTo(baseW * 0.5, 1.2)
            ctx.closePath()
            ctx.fillStyle = col
            ctx.fill()
            ctx.restore()
          }
          drawTaperedHand(pose.hourWheelAngleRad, 6.8, 0.72, hColors.hourMinuteBody)
          drawTaperedHand(pose.centerWheelAngleRad, 10.6, 0.48, hColors.hourMinuteBody)
        }
        if (installed.has('hand_sec') || installed.has('dial_hands')) {
          const secAngle =
            calSpec.engineType === 'meca_quartz'
              ? pose.chronoSecondsAngleRad
              : calSpec.engineType === 'quartz'
                ? pose.quartzSecondsAngleRad
                : pose.fourthWheelAngleRad
          ctx.save()
          ctx.rotate(-secAngle)
          ctx.beginPath()
          ctx.moveTo(0, 2.5)
          ctx.lineTo(0, -7.8)
          ctx.lineWidth = 0.22
          ctx.strokeStyle = hColors.secondsShaft
          ctx.stroke()
          ctx.beginPath()
          ctx.moveTo(0, -7.6)
          ctx.lineTo(0, -11.6)
          ctx.lineWidth = 0.18
          ctx.strokeStyle = hColors.secondsTip
          ctx.stroke()
          ctx.beginPath()
          ctx.arc(0, 0, 0.42, 0, Math.PI * 2)
          ctx.fillStyle = hColors.secondsTip
          ctx.fill()
          ctx.restore()
        }
      } else if (updated.activeCaliberId === 'cb_q10') {
        if (installed.has('mainplate')) {
          withSeatAnim(ctx, 'mainplate', [0, 0], now, () => {
            ctx.beginPath()
            ctx.arc(0, 0, 12.6, 0, Math.PI * 2)
            ctx.fillStyle = updated.theme === 'dark' ? '#1E293B' : '#CBD5E1'
            ctx.fill()
            ctx.strokeStyle = '#475569'
            ctx.lineWidth = 0.22
            ctx.stroke()
          })
        }
        if (installed.has('gear_train')) {
          withSeatAnim(ctx, 'gear_train', [0, 0], now, () => {
            drawGear(ctx, 0, 0, 3.1, 48, pose.centerWheelAngleRad, '#E48850', 4)
            drawGear(ctx, 2.6, 1.2, 2.0, 32, pose.thirdWheelAngleRad, '#D3A832', 4)
          })
        }
        if (installed.has('train_bridge')) {
          withSeatAnim(ctx, 'train_bridge', [0, 0], now, () => {
            ctx.fillStyle = 'rgba(148, 163, 184, 0.34)'
            ctx.strokeStyle = '#94A3B8'
            ctx.lineWidth = 0.18
            ctx.beginPath()
            ctx.roundRect(-2.4, -2.5, 6.2, 6.0, 1.0)
            ctx.fill()
            ctx.stroke()
          })
        }
        if (installed.has('u_stator')) {
          withSeatAnim(ctx, 'u_stator', [4.2, 0], now, () => {
            ctx.strokeStyle = '#94A3B8'
            ctx.lineWidth = 0.55
            ctx.strokeRect(2.4, -2.0, 4.8, 6.2)
          })
        }
        if (installed.has('stepper_rotor')) {
          withSeatAnim(ctx, 'stepper_rotor', [4.8, 1.4], now, () => {
            ctx.save()
            ctx.translate(4.8, 1.4)
            ctx.rotate(-pose.stepperAngleRad)
            ctx.beginPath()
            ctx.arc(0, 0, 1.35, 0, Math.PI)
            ctx.fillStyle = '#EF4444'
            ctx.fill()
            ctx.beginPath()
            ctx.arc(0, 0, 1.35, Math.PI, Math.PI * 2)
            ctx.fillStyle = '#38BDF8'
            ctx.fill()
            ctx.restore()
          })
        }
        if (installed.has('copper_coil')) {
          withSeatAnim(ctx, 'copper_coil', [4.8, -4.6], now, () => {
            ctx.fillStyle = '#B87333'
            ctx.fillRect(2.6, -7.0, 4.4, 4.6)
            ctx.strokeStyle = '#F59E0B'
            ctx.lineWidth = 0.14
            ctx.strokeRect(2.6, -7.0, 4.4, 4.6)
          })
        }
        if (installed.has('pcb_quartz')) {
          withSeatAnim(ctx, 'pcb_quartz', [-3.1, 3.2], now, () => {
            ctx.fillStyle = '#15803D'
            ctx.fillRect(-7.4, -0.4, 8.6, 7.2)
            ctx.fillStyle = '#111827'
            ctx.fillRect(-5.6, 1.4, 3.4, 2.6)
            ctx.fillStyle = '#CBD5E1'
            ctx.fillRect(-2.0, 4.5, 3.0, 1.2)
          })
        }
        if (installed.has('battery_clamp')) {
          withSeatAnim(ctx, 'battery_clamp', [-5.0, -4.4], now, () => {
            ctx.beginPath()
            ctx.arc(-5.0, -4.4, 3.5, 0, Math.PI * 2)
            ctx.fillStyle = '#E2E8F0'
            ctx.fill()
            ctx.strokeStyle = '#64748B'
            ctx.lineWidth = 0.24
            ctx.stroke()
          })
        }
      } else if (updated.activeCaliberId === 'cb_hc5') {
        if (installed.has('mainplate')) {
          withSeatAnim(ctx, 'mainplate', [0, 0], now, () => {
            ctx.beginPath()
            ctx.arc(0, 0, 13.8, 0, Math.PI * 2)
            ctx.fillStyle = updated.theme === 'dark' ? '#1F2937' : '#CBD5E1'
            ctx.fill()
          })
        }
        if (installed.has('quartz_train')) {
          withSeatAnim(ctx, 'quartz_train', [5.8, -1.0], now, () => {
            ctx.fillStyle = '#B87333'
            ctx.fillRect(4.2, -5.8, 3.8, 4.2)
            ctx.fillRect(4.0, 3.8, 3.8, 4.2)
            drawGear(ctx, 2.5, -1.5, 2.0, 32, pose.centerWheelAngleRad, '#E48850', 4)
          })
        }
        if (installed.has('pcb_battery')) {
          withSeatAnim(ctx, 'pcb_battery', [-4.5, 2.0], now, () => {
            ctx.fillStyle = '#15803D'
            ctx.fillRect(-8.5, 2.2, 11.2, 6.2)
            ctx.beginPath()
            ctx.arc(-5.2, -5.2, 3.2, 0, Math.PI * 2)
            ctx.fillStyle = '#E2E8F0'
            ctx.fill()
          })
        }
        if (installed.has('chrono_cams')) {
          withSeatAnim(ctx, 'chrono_cams', [0, 0], now, () => {
            const drawCam = (cx: number, cy: number, ang: number) => {
              ctx.save()
              ctx.translate(cx, cy)
              ctx.rotate(-ang)
              ctx.beginPath()
              ctx.moveTo(0, -1.5)
              ctx.bezierCurveTo(1.4, -0.4, 1.3, 1.3, 0, 1.4)
              ctx.bezierCurveTo(-1.3, 1.3, -1.4, -0.4, 0, -1.5)
              ctx.fillStyle = '#E2E8F0'
              ctx.fill()
              ctx.restore()
            }
            drawCam(0, 0, pose.chronoSecondsAngleRad)
            drawCam(-6.2, 0, pose.chronoMinutesAngleRad)
            drawCam(6.2, 0, pose.hourWheelAngleRad * 0.5)
          })
        }
        if (installed.has('start_stop_lever')) {
          withSeatAnim(ctx, 'start_stop_lever', [5.0, -3.2], now, () => {
            ctx.save()
            ctx.translate(6.4, -3.2)
            ctx.rotate(pose.chronoLeverAngleRad)
            ctx.fillStyle = updated.chronoRunning ? '#10B981' : '#7CC4FA'
            ctx.fillRect(-5.4, -0.45, 6.4, 0.9)
            ctx.restore()
          })
        }
        if (installed.has('return_springs')) {
          ctx.strokeStyle = '#94A3B8'
          ctx.lineWidth = 0.22
          ctx.beginPath()
          ctx.moveTo(-2.5, -5.0)
          ctx.quadraticCurveTo(0, -6.4, 3.0, -4.6)
          ctx.stroke()
        }
        if (installed.has('reset_hammer')) {
          withSeatAnim(ctx, 'reset_hammer', [-1.5, 2.2], now, () => {
            ctx.save()
            ctx.translate(-1.5, 2.2)
            ctx.rotate(pose.resetHammerAngleRad * 1.4)
            ctx.fillStyle = '#F06449'
            ctx.fillRect(-4.8, -0.55, 7.6, 1.1)
            ctx.restore()
          })
        }
      } else if (updated.activeCaliberId === 'cb_ot4') {
        if (installed.has('mainplate')) {
          withSeatAnim(ctx, 'mainplate', [0, 0], now, () => {
            ctx.beginPath()
            ctx.arc(0, 0, 13.7, 0, Math.PI * 2)
            ctx.fillStyle = '#172554'
            ctx.fill()
            ctx.strokeStyle = '#DDA08E'
            ctx.lineWidth = 0.3
            ctx.stroke()
          })
        }
        if (installed.has('barrel')) {
          withSeatAnim(ctx, 'barrel', [0, -4.5], now, () => {
            drawGear(ctx, -4.5, -4.5, 3.9, 64, pose.barrelAngleRad, '#E3C068', 0)
            drawGear(ctx, 4.5, -4.5, 3.9, 64, pose.barrelAngleRad, '#E3C068', 0)
          })
        }
        if (installed.has('pallet_cock')) {
          ctx.save()
          ctx.rotate(-pose.orbitalCarrierAngleRad)
          ctx.strokeStyle = '#DDA08E'
          ctx.lineWidth = 0.72
          ctx.beginPath()
          ctx.moveTo(-7.2, 0)
          ctx.lineTo(7.2, 0)
          ctx.moveTo(0, -7.2)
          ctx.lineTo(0, 7.2)
          ctx.stroke()

          if (installed.has('balance_assembly')) {
            ctx.save()
            ctx.translate(7.2, 0)
            ctx.rotate(-pose.tourbillonCageAngleRad)
            ctx.beginPath()
            ctx.arc(0, 0, 2.2, 0, Math.PI * 2)
            ctx.strokeStyle = '#E3C068'
            ctx.lineWidth = 0.35
            ctx.stroke()
            ctx.restore()
          }
          if (installed.has('magic_lever')) {
            ctx.beginPath()
            ctx.arc(0, 7.2, 1.8, 0, Math.PI * 2)
            ctx.fillStyle = '#1D4ED8'
            ctx.fill()
            ctx.beginPath()
            ctx.arc(0, -7.2, 1.6, 0, Math.PI * 2)
            ctx.fillStyle = '#F8FAFC'
            ctx.fill()
          }
          if (installed.has('rotor')) {
            ctx.save()
            ctx.translate(-7.2, 0)
            ctx.rotate(-pose.differentialDialCounterAngleRad)
            ctx.beginPath()
            ctx.arc(0, 0, 2.2, 0, Math.PI * 2)
            ctx.fillStyle = '#0F172A'
            ctx.fill()
            ctx.lineWidth = 0.25
            ctx.strokeStyle = '#DDA08E'
            ctx.stroke()
            ctx.restore()
          }
          ctx.restore()
        }
      } else {
        // Mechanicals (CB-216, CB-252, CB-288, CB-33U, CB-160R) & EM-Glide (CB-EG72)
        if (installed.has('mainplate')) {
          withSeatAnim(ctx, 'mainplate', [0, 0], now, () => {
            ctx.beginPath()
            ctx.arc(0, 0, 13.7, 0, Math.PI * 2)
            ctx.fillStyle =
              updated.activeCaliberId === 'cb_160r'
                ? '#C98F7E'
                : updated.theme === 'dark'
                  ? '#1F242D'
                  : '#E2E8F0'
            ctx.fill()
            ctx.lineWidth = 0.22
            ctx.strokeStyle = palette.bridge
            ctx.stroke()
          })
        }

        if (installed.has('barrel')) {
          withSeatAnim(ctx, 'barrel', CB216_LAYOUT.barrel, now, () => {
            const bRadius =
              CB216_LAYOUT.radii.barrelOuter *
              (updated.activeCaliberId === 'cb_160r' ? 1.14 : 1)
            drawGear(ctx, CB216_LAYOUT.barrel[0], CB216_LAYOUT.barrel[1], bRadius, 72, pose.barrelAngleRad, palette.barrel, 0)
            if (updated.activeCaliberId === 'cb_252') {
              drawGear(ctx, 3.8, -6.2, CB216_LAYOUT.radii.barrelOuter * 0.78, 72, pose.barrel2AngleRad, palette.barrel, 0)
            }
          })
        }
        if (installed.has('gear_train')) {
          withSeatAnim(ctx, 'gear_train', CB216_LAYOUT.center, now, () => {
            drawGear(ctx, CB216_LAYOUT.center[0], CB216_LAYOUT.center[1], CB216_LAYOUT.radii.centerPitch, 64, pose.centerWheelAngleRad, palette.centerWheel, 5)
            drawGear(ctx, CB216_LAYOUT.third[0], CB216_LAYOUT.third[1], CB216_LAYOUT.radii.thirdPitch, 60, pose.thirdWheelAngleRad, palette.thirdWheel, 5)
            drawGear(ctx, CB216_LAYOUT.fourth[0], CB216_LAYOUT.fourth[1], CB216_LAYOUT.radii.fourthPitch, 84, pose.fourthWheelAngleRad, palette.fourthWheel, 5)
            if (updated.activeCaliberId !== 'cb_eg72') {
              drawGear(ctx, CB216_LAYOUT.escape[0], CB216_LAYOUT.escape[1], CB216_LAYOUT.radii.escapeOuter, 15, pose.escapeWheelAngleRad, palette.escapeWheel, 3)
            }
          })
        }
        if (installed.has('train_bridge')) {
          withSeatAnim(ctx, 'train_bridge', [0, -1], now, () => {
            ctx.fillStyle =
              updated.activeCaliberId === 'cb_160r'
                ? 'rgba(221, 160, 142, 0.34)'
                : updated.theme === 'dark'
                  ? 'rgba(148, 163, 184, 0.25)'
                  : 'rgba(100, 116, 139, 0.25)'
            ctx.strokeStyle = palette.bridge
            ctx.lineWidth = 0.2
            ctx.beginPath()
            ctx.roundRect(-6.8, -7.8, 13.6, 10.6, 2.8)
            ctx.fill()
            ctx.stroke()
          })
        }
        if (installed.has('ratchet_click')) {
          withSeatAnim(ctx, 'ratchet_click', CB216_LAYOUT.barrel, now, () => {
            drawGear(ctx, CB216_LAYOUT.barrel[0], CB216_LAYOUT.barrel[1], 3.1, 36, pose.ratchetAngleRad, palette.ratchet, 0)
          })
        }
        if (installed.has('keyless_works')) {
          withSeatAnim(ctx, 'keyless_works', [-10.5, 0], now, () => {
            ctx.fillStyle = '#94A3B8'
            ctx.fillRect(-12.2, -1.6, 3.6, 3.2)
          })
        }
        if (installed.has('winding_stem')) {
          withSeatAnim(ctx, 'winding_stem', [-14.2, 0], now, () => {
            ctx.fillStyle = palette.crown
            ctx.fillRect(-15.8, -0.45, 5.8, 0.9)
            ctx.fillRect(-16.6, -1.45, 1.3, 2.9)
          })
        }
        if (installed.has('pallet_fork')) {
          withSeatAnim(ctx, 'pallet_fork', CB216_LAYOUT.pallet, now, () => {
            ctx.save()
            ctx.translate(CB216_LAYOUT.pallet[0], CB216_LAYOUT.pallet[1])
            ctx.rotate(-pose.palletForkAngleRad)
            ctx.strokeStyle = palette.palletFork
            ctx.lineWidth = 0.42
            ctx.beginPath()
            ctx.moveTo(-3.5, 0)
            ctx.lineTo(1.2, 0.8)
            ctx.moveTo(0, 0)
            ctx.lineTo(1.2, -0.8)
            ctx.stroke()
            ctx.restore()
          })
        }
        if (installed.has('pallet_cock')) {
          withSeatAnim(ctx, 'pallet_cock', CB216_LAYOUT.pallet, now, () => {
            ctx.fillStyle = 'rgba(148, 163, 184, 0.35)'
            ctx.fillRect(CB216_LAYOUT.pallet[0] - 1.5, CB216_LAYOUT.pallet[1] - 1.2, 3.0, 2.4)
          })
        }
        if (installed.has('balance_assembly')) {
          withSeatAnim(ctx, 'balance_assembly', CB216_LAYOUT.balance, now, () => {
            ctx.save()
            ctx.translate(CB216_LAYOUT.balance[0], CB216_LAYOUT.balance[1])
            ctx.rotate(isRunningLive ? -pose.balanceWheelAngleRad : 0.32)
            ctx.beginPath()
            ctx.arc(0, 0, 4.2, 0, Math.PI * 2)
            ctx.lineWidth = 0.55
            ctx.strokeStyle = palette.balanceWheel
            ctx.stroke()
            for (let sp = 0; sp < 3; sp += 1) {
              const a = (sp * Math.PI * 2) / 3
              ctx.beginPath()
              ctx.moveTo(0, 0)
              ctx.lineTo(Math.cos(a) * 4.2, Math.sin(a) * 4.2)
              ctx.lineWidth = 0.25
              ctx.stroke()
            }
            ctx.restore()

            ctx.save()
            ctx.translate(CB216_LAYOUT.balance[0], CB216_LAYOUT.balance[1])
            ctx.beginPath()
            for (let i = 0; i <= 80; i += 1) {
              const t = i / 80
              const a = t * 4 * Math.PI * 2
              const r = (0.4 + 1.8 * t) * pose.hairspringScale
              if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r)
              else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)
            }
            ctx.lineWidth = 0.14
            ctx.strokeStyle = palette.hairspring
            ctx.stroke()
            ctx.restore()
          })
        }
        if (installed.has('magic_lever')) {
          withSeatAnim(ctx, 'magic_lever', [-1.8, -7.2], now, () => {
            if (updated.activeCaliberId === 'cb_288' || updated.activeCaliberId === 'cb_252') {
              drawGear(ctx, -2.9, -7.4, 1.5, 22, pose.reversingWheel1AngleRad, '#E11D48', 0)
              drawGear(ctx, 0.0, -7.7, 1.5, 22, pose.reversingWheel2AngleRad, '#E11D48', 0)
            } else {
              ctx.strokeStyle = '#6D9C37'
              ctx.lineWidth = 0.42
              ctx.beginPath()
              ctx.moveTo(-4.0, -5.8)
              ctx.lineTo(-1.2, -3.5)
              ctx.lineTo(-4.4, -2.0)
              ctx.stroke()
            }
          })
        }
        if (updated.activeCaliberId === 'cb_eg72') {
          if (installed.has('reserve_diff')) {
            withSeatAnim(ctx, 'reserve_diff', [-5.2, 2.2], now, () => {
              drawGear(ctx, -5.2, 2.2, 2.1, 36, pose.barrelAngleRad * 0.8, '#D3A832', 4)
            })
          }
          if (installed.has('glide_wheel')) {
            withSeatAnim(ctx, 'glide_wheel', [2.8, 6.8], now, () => {
              ctx.save()
              ctx.translate(2.8, 6.8)
              ctx.rotate(-pose.glideWheelAngleRad)
              ctx.strokeStyle = '#7CC4FA'
              ctx.lineWidth = 0.42
              ctx.beginPath()
              ctx.arc(0, 0, 1.9, 0, Math.PI * 2)
              ctx.stroke()
              for (let k = 0; k < 3; k += 1) {
                const ang = (k * Math.PI * 2) / 3
                ctx.beginPath()
                ctx.moveTo(0, 0)
                ctx.lineTo(Math.cos(ang) * 1.9, Math.sin(ang) * 1.9)
                ctx.stroke()
              }
              ctx.restore()
            })
          }
          if (installed.has('em_brake_coil')) {
            withSeatAnim(ctx, 'em_brake_coil', [2.8, 6.8], now, () => {
              ctx.beginPath()
              ctx.arc(2.8, 6.8, 3.2, -0.3, Math.PI + 0.3)
              ctx.strokeStyle = '#B87333'
              ctx.lineWidth = 1.15
              ctx.stroke()
            })
          }
          if (installed.has('quartz_flex_ic')) {
            withSeatAnim(ctx, 'quartz_flex_ic', [-2.0, 7.1], now, () => {
              ctx.fillStyle = '#D4AF63'
              ctx.fillRect(-3.6, 6.0, 3.2, 2.2)
            })
          }
        }
        if (installed.has('rotor')) {
          withSeatAnim(ctx, 'rotor', [0, 0], now, () => {
            ctx.save()
            if (updated.activeCaliberId === 'cb_160r') ctx.translate(2.4, -1.8)
            ctx.rotate(-pose.rotorAngleRad)
            ctx.beginPath()
            if (updated.activeCaliberId === 'cb_33u') {
              ctx.arc(0, 0, 12.8, -Math.PI * 0.45, Math.PI * 0.45)
              ctx.arc(0, 0, 10.4, Math.PI * 0.45, -Math.PI * 0.45, true)
            } else {
              const rOuter = updated.activeCaliberId === 'cb_160r' ? 9.6 : 12.6
              ctx.arc(0, 0, rOuter, -Math.PI * 0.45, Math.PI * 0.45)
              ctx.arc(0, 0, 1.8, Math.PI * 0.45, -Math.PI * 0.45, true)
            }
            ctx.closePath()
            ctx.fillStyle = palette.rotor
            ctx.globalAlpha = 0.34
            ctx.fill()
            ctx.restore()
          })
        }
        if (installed.has('case_caseback')) {
          withSeatAnim(ctx, 'case_caseback', [0, 0], now, () => {
            ctx.beginPath()
            ctx.arc(0, 0, 16.5, 0, Math.PI * 2)
            ctx.lineWidth = 1.6
            ctx.strokeStyle = '#94A3B8'
            ctx.stroke()
          })
        }
      }

      // Guided Next-Step Dashed Pulse Target (plus Expanding Lock Ring after Recent Seat)
      if (a.lastSeatEvent && now - a.lastSeatEvent.nonce * 0 < 9e15) {
        const lastId = a.lastSeatEvent.stepId
        const seatedAt = seatTimesRef.current.get(lastId)
        if (seatedAt !== undefined && now - seatedAt < 480) {
          const ringT = (now - seatedAt) / 480
          ctx.beginPath()
          ctx.arc(
            a.lastSeatEvent.pos[0],
            a.lastSeatEvent.pos[2],
            1.6 + ringT * 2.8,
            0,
            Math.PI * 2,
          )
          ctx.strokeStyle = '#C8A96A'
          ctx.globalAlpha = (1 - ringT) * 0.85
          ctx.lineWidth = 0.28
          ctx.stroke()
          ctx.globalAlpha = 1
        }
      }

      if (a.buildMode === 'guided') {
        const next = getNextValidSteps(a.installedPartIds, updated.activeCaliberId)[0]
        if (next) {
          const pulse = 0.45 + 0.4 * Math.sin(now * 0.0065)
          ctx.save()
          ctx.setLineDash([0.7, 0.45])
          ctx.beginPath()
          ctx.arc(next.targetPos[0], next.targetPos[2], 2.75, 0, Math.PI * 2)
          ctx.strokeStyle = '#7CC4FA'
          ctx.globalAlpha = pulse
          ctx.lineWidth = 0.36
          ctx.stroke()
          ctx.setLineDash([])
          ctx.restore()
        }
      }

      if (a.buildMode === 'expert') {
        for (const st of calSteps) {
          if (st.oilCheckpoint && installed.has(st.id) && !installed.has(st.oilCheckpoint.coveredByStepId)) {
            const cp = st.oilCheckpoint
            const oiled = a.oiledCheckpointIds.includes(cp.id)
            const wrong = oiled && a.oilApplications[cp.id] !== cp.recommendedOil
            ctx.beginPath()
            ctx.arc(cp.jewelPos2D[0], cp.jewelPos2D[1], 0.88, 0, Math.PI * 2)
            ctx.fillStyle = !oiled ? '#DA8C9C' : wrong ? '#F59E0B' : '#10B981'
            ctx.fill()
          }
          if (st.screwCheckpoint && installed.has(st.id) && !installed.has(st.screwCheckpoint.coveredByStepId)) {
            const sc = st.screwCheckpoint
            const tightened = a.tightenedScrewIds.includes(sc.id)
            ctx.beginPath()
            ctx.arc(sc.screwPos2D[0], sc.screwPos2D[1], 0.68, 0, Math.PI * 2)
            ctx.fillStyle = tightened ? '#10B981' : '#7CC4FA'
            ctx.fill()
          }
        }
      }

      ctx.restore()
      rafId = window.requestAnimationFrame(renderFrame)
    }

    rafId = window.requestAnimationFrame(renderFrame)
    return () => window.cancelAnimationFrame(rafId)
  }, [theme, materialMode])

  const handleCanvasClick = (ev: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const scale = Math.min(rect.width, rect.height) / 38
    const mx = (ev.clientX - rect.left - rect.width / 2) / scale
    const mz = (ev.clientY - rect.top - rect.height / 2) / scale

    const state = useWatchStore.getState()
    const a = state.assembly
    const calSteps = getAssemblyStepsForCaliber(state.activeCaliberId)
    const installed = new Set(a.installedPartIds)

    if (a.buildMode === 'expert') {
      for (const st of calSteps) {
        if (st.oilCheckpoint && installed.has(st.id) && !installed.has(st.oilCheckpoint.coveredByStepId)) {
          if (Math.hypot(mx - st.oilCheckpoint.jewelPos2D[0], mz - st.oilCheckpoint.jewelPos2D[1]) <= 1.35) {
            state.attemptOilPoint(st.oilCheckpoint.id)
            return
          }
        }
        if (st.screwCheckpoint && installed.has(st.id) && !installed.has(st.screwCheckpoint.coveredByStepId)) {
          if (Math.hypot(mx - st.screwCheckpoint.screwPos2D[0], mz - st.screwCheckpoint.screwPos2D[1]) <= 1.35) {
            state.attemptTightenScrew(st.screwCheckpoint.id)
            return
          }
        }
      }
    }

    if (a.buildMode === 'guided') {
      const next = getNextValidSteps(a.installedPartIds, state.activeCaliberId)[0]
      if (next && Math.hypot(mx - next.targetPos[0], mz - next.targetPos[2]) <= 4.5) {
        state.attemptInstallPart(next.id)
      }
    }
  }

  return (
    <div className="relative h-full w-full select-none">
      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        className="block h-full w-full cursor-pointer"
      />
      <div className="pointer-events-none absolute bottom-16 right-3 z-10 rounded-full border border-[var(--wl-border)] bg-[var(--wl-surface)]/90 px-3 py-1 text-[11px] text-[var(--wl-text-muted)] backdrop-blur">
        2D Bench Mode — {reason}
      </div>
    </div>
  )
}

export function AssemblyBench() {
  const [rightTab, setRightTab] = useState<'tray' | 'diagnostics'>('tray')
  const [infoCardCollapsed, setInfoCardCollapsed] = useState(false)
  const [mobileSheetOpen, setMobileSheetOpen] = useState(true)
  const replayTimersRef = useRef<number[]>([])

  const activeCaliberId = useWatchStore((s) => s.activeCaliberId)
  const setActiveCaliber = useWatchStore((s) => s.setActiveCaliber)
  const theme = useWatchStore((s) => s.theme)
  const soundEnabled = useWatchStore((s) => s.soundEnabled)
  const materialMode = useWatchStore((s) => s.materialMode)
  const handFinish = useWatchStore((s) => s.handFinish)
  const crystalGlassVisible = useWatchStore((s) => s.crystalGlassVisible)
  const assembly = useWatchStore((s) => s.assembly)

  const calSteps = useMemo(
    () => getAssemblyStepsForCaliber(activeCaliberId),
    [activeCaliberId],
  )
  const activeCal = useMemo(() => findCaliber(activeCaliberId), [activeCaliberId])
  const benchCalStripRef = useRef<HTMLDivElement | null>(null)

  const toggleSound = useWatchStore((s) => s.toggleSound)
  const toggleCrystalGlass = useWatchStore((s) => s.toggleCrystalGlass)
  const setHandFinish = useWatchStore((s) => s.setHandFinish)
  const setActiveTab = useWatchStore((s) => s.setActiveTab)
  const setBuildMode = useWatchStore((s) => s.setBuildMode)
  const loadBuildPreset = useWatchStore((s) => s.loadBuildPreset)
  const selectTool = useWatchStore((s) => s.selectTool)
  const attemptInstallPart = useWatchStore((s) => s.attemptInstallPart)
  const attemptOilPoint = useWatchStore((s) => s.attemptOilPoint)
  const attemptTightenScrew = useWatchStore((s) => s.attemptTightenScrew)
  const stripAndFixDiagnostic = useWatchStore((s) => s.stripAndFixDiagnostic)
  const clearDiagnosticsLog = useWatchStore((s) => s.clearDiagnosticsLog)
  const toggleBenchRunning = useWatchStore((s) => s.toggleBenchRunning)
  const setBenchCameraSide = useWatchStore((s) => s.setBenchCameraSide)
  const setInspectedStepId = useWatchStore((s) => s.setInspectedStepId)
  const setReplayActive = useWatchStore((s) => s.setReplayActive)
  const applyReplayStep = useWatchStore((s) => s.applyReplayStep)
  const tickBenchTimer = useWatchStore((s) => s.tickBenchTimer)
  const toggleBenchTimer = useWatchStore((s) => s.toggleBenchTimer)
  const undoLastStep = useWatchStore((s) => s.undoLastStep)
  const resetAssembly = useWatchStore((s) => s.resetAssembly)
  const autoCompleteRemaining = useWatchStore((s) => s.autoCompleteRemaining)

  const clearReplayTimers = () => {
    for (const id of replayTimersRef.current) {
      window.clearTimeout(id)
    }
    replayTimersRef.current = []
  }

  useEffect(() => clearReplayTimers, [])

  const startReplayBuild = () => {
    clearReplayTimers()
    loadBuildPreset('full_caliber')
    setReplayActive(true)
    const stepsForReplay = getAssemblyStepsForCaliber(
      useWatchStore.getState().activeCaliberId,
    )
    stepsForReplay.forEach((step, idx) => {
      const tid = window.setTimeout(() => {
        applyReplayStep(step.id)
        if (idx === stepsForReplay.length - 1) {
          setReplayActive(false)
        }
      }, 250 + idx * 350)
      replayTimersRef.current.push(tid)
    })
  }

  // Live Bench Stopwatch tick
  useEffect(() => {
    if (!assembly.timerRunning) return
    const timer = window.setInterval(() => {
      tickBenchTimer(1)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [assembly.timerRunning, tickBenchTimer])

  // Keyboard shortcuts 1-6 for Bench Tool Dock
  useEffect(() => {
    const onKeyDown = (ev: KeyboardEvent) => {
      if (
        ev.target instanceof HTMLInputElement ||
        ev.target instanceof HTMLTextAreaElement
      ) {
        return
      }
      const idx = Number(ev.key) - 1
      if (idx >= 0 && idx < ASSEMBLY_TOOLS.length) {
        selectTool(ASSEMBLY_TOOLS[idx].id)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [selectTool])

  const installedSet = useMemo(
    () => new Set(assembly.installedPartIds),
    [assembly.installedPartIds],
  )
  const nextValidSteps = useMemo(
    () => getNextValidSteps(assembly.installedPartIds, activeCaliberId),
    [assembly.installedPartIds, activeCaliberId],
  )
  const nextGuidedStep = nextValidSteps[0] ?? null
  const isComplete = assembly.installedPartIds.length >= calSteps.length
  const balanceInstalled = installedSet.has(getOperationalStepId(activeCaliberId))
  const unresolvedDiagnostics = assembly.diagnostics.filter((d) => !d.resolved)
  const chronoRunning = useWatchStore((s) => s.chronoRunning)
  const toggleChrono = useWatchStore((s) => s.toggleChrono)
  const resetChrono = useWatchStore((s) => s.resetChrono)

  const activeInfoStep = useMemo(() => {
    if (assembly.inspectedStepId) {
      const found = getStepById(assembly.inspectedStepId, activeCaliberId)
      if (found) return found
    }
    return nextValidSteps[0] ?? calSteps[calSteps.length - 1]
  }, [assembly.inspectedStepId, activeCaliberId, nextValidSteps, calSteps])

  const activeExpertCheckpoints = useMemo(() => {
    if (assembly.buildMode !== 'expert') return { oils: [], screws: [] }
    const oils = calSteps
      .filter(
        (st) =>
          st.oilCheckpoint &&
          installedSet.has(st.id) &&
          !installedSet.has(st.oilCheckpoint.coveredByStepId),
      )
      .map((st) => st.oilCheckpoint!)
    const screws = calSteps
      .filter(
        (st) =>
          st.screwCheckpoint &&
          installedSet.has(st.id) &&
          !installedSet.has(st.screwCheckpoint.coveredByStepId),
      )
      .map((st) => st.screwCheckpoint!)
    return { oils, screws }
  }, [assembly.buildMode, installedSet, calSteps])

  return (
    <div className="flex h-full min-h-0 flex-col lg:flex-row">
      {/* Left / Center 65% Interactive 3D Assembly Bench Viewport */}
      <div className="relative flex-1 lg:flex-[65] min-h-[38svh] overflow-hidden bg-[var(--wl-bg)]">
        <WebGLViewportGuard
          cameraPosition={[0, 27, 21]}
          fov={38}
          isAnimating={
            assembly.benchRunning ||
            chronoRunning ||
            assembly.replayActive ||
            assembly.buildMode === 'guided' ||
            Boolean(assembly.lastSeatEvent)
          }
          invalidateToken={`${activeCaliberId}-${assembly.installedPartIds.length}-${assembly.oiledCheckpointIds.length}-${assembly.tightenedScrewIds.length}-${assembly.cameraSide}-${materialMode}-${handFinish}-${crystalGlassVisible}-${theme}`}
          renderFallback={(reason) => <BenchSchematic2D reason={reason} />}
        >
          <CaliberBenchScene />
        </WebGLViewportGuard>

        {/* Top Floating HUD */}
        <div className="pointer-events-none absolute top-3 left-3 right-3 flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="pointer-events-auto flex max-w-full items-center gap-1 rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface)]/92 p-1 shadow backdrop-blur">
              <button
                type="button"
                aria-label="Scroll bench calibres left"
                onClick={() => benchCalStripRef.current?.scrollBy({ left: -170, behavior: 'smooth' })}
                className="hidden sm:inline-flex shrink-0 items-center justify-center rounded px-1 py-0.5 text-xs font-bold text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
              >
                ‹
              </button>
              <div
                ref={benchCalStripRef}
                className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto pr-4"
              >
                {SHOWCASE_CALIBERS.map((cal) => (
                  <button
                    key={cal.id}
                    type="button"
                    onClick={(ev) => {
                      ev.currentTarget.blur()
                      clearReplayTimers()
                      setActiveCaliber(cal.id)
                    }}
                    className={`wl-tab-pill inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-[10px] font-medium ${
                      activeCaliberId === cal.id
                        ? 'bg-[var(--wl-accent)] font-semibold text-[#111317]'
                        : 'text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]'
                    }`}
                  >
                    <span>{cal.shortName}</span>
                    <span className="rounded bg-black/15 px-1 font-mono text-[8px]">
                      {cal.categoryTag}
                    </span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                aria-label="Scroll bench calibres right"
                onClick={() => benchCalStripRef.current?.scrollBy({ left: 170, behavior: 'smooth' })}
                className="hidden sm:inline-flex shrink-0 items-center justify-center rounded px-1 py-0.5 text-xs font-bold text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
              >
                ›
              </button>
            </div>

            <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface)]/92 p-1 shadow backdrop-blur">
              {(
                [
                  ['guided', 'Guided'],
                  ['bench', 'Bench'],
                  ['expert', 'Expert'],
                ] as Array<[AssemblyBuildMode, string]>
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={(ev) => {
                    ev.currentTarget.blur()
                    setBuildMode(mode)
                  }}
                  className={`wl-tab-pill rounded-md px-2.5 py-1 text-[11px] font-medium ${
                    assembly.buildMode === mode
                      ? 'bg-[var(--wl-accent)] font-semibold text-[#111317]'
                      : 'text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]'
                  }`}
                >
                  {label}
                </button>
              ))}

              <span className="mx-0.5 h-4 w-px bg-[var(--wl-border)]" />

              {(
                [
                  ['full_caliber', 'Full Calibre'],
                  ['ten_min_service', '10-Min Service'],
                ] as Array<[AssemblyPresetId, string]>
              ).map(([preset, label]) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    clearReplayTimers()
                    loadBuildPreset(preset)
                  }}
                  className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                    assembly.buildPreset === preset
                      ? 'bg-[var(--wl-accent-tech)]/15 text-[var(--wl-accent-tech)] ring-1 ring-[var(--wl-accent-tech)]/40'
                      : 'text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 self-end rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface)]/92 px-2.5 py-1.5 text-[11px] shadow backdrop-blur">
            <button
              type="button"
              onClick={() =>
                setBenchCameraSide(
                  assembly.cameraSide === 'movement' ? 'dial' : 'movement',
                )
              }
              className="inline-flex items-center gap-1 rounded border border-[var(--wl-border)] px-2 py-0.5 font-medium text-[var(--wl-text)] hover:border-[var(--wl-accent)]"
            >
              <FlipHorizontal2 className="h-3 w-3 text-[var(--wl-accent-tech)]" />
              {assembly.cameraSide === 'movement' ? 'Movement Side' : 'Dial Side'}
            </button>

            <button
              type="button"
              onClick={toggleCrystalGlass}
              title="Toggle Exhibition Sapphire Glass"
              className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-medium transition ${
                crystalGlassVisible
                  ? 'border-[var(--wl-accent-tech)]/60 text-[var(--wl-accent-tech)]'
                  : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
              }`}
            >
              {crystalGlassVisible ? (
                <Eye className="h-3 w-3" />
              ) : (
                <EyeOff className="h-3 w-3" />
              )}
              <span className="hidden sm:inline">Crystal</span>
            </button>

            <button
              type="button"
              onClick={toggleBenchTimer}
              className="inline-flex items-center gap-1 font-mono text-[var(--wl-text)]"
              title="Toggle bench stopwatch"
            >
              <Clock className="h-3 w-3 text-[var(--wl-text-muted)]" />
              {formatStopwatch(assembly.elapsedSeconds)}
            </button>

            <span
              className={`font-mono ${
                assembly.mistakesCount > 0 ? 'text-[#E75B55]' : 'text-[var(--wl-text-muted)]'
              }`}
            >
              Mistakes: {assembly.mistakesCount}
            </span>

            <span className="inline-flex items-center gap-1 font-mono text-[#10B981]">
              Oiling: {assembly.movementHealth.oilingQualityPct}%
              <InfoTip termId="jewel_bearing" />
            </span>

            <button
              type="button"
              onClick={toggleSound}
              aria-label="Toggle bench audio"
              className={`rounded p-1 ${
                soundEnabled
                  ? 'text-[var(--wl-accent-text)]'
                  : 'text-[var(--wl-text-muted)]'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Live Wind & Run Movement Pill */}
        {balanceInstalled && (
          <div className="pointer-events-auto absolute top-24 left-3 flex flex-wrap items-center gap-2 rounded-full border border-[var(--wl-border)] bg-[var(--wl-surface)]/92 px-3 py-1 text-[11px] shadow backdrop-blur">
            {assembly.movementHealth.isOperational ? (
              <button
                type="button"
                onClick={toggleBenchRunning}
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-semibold transition ${
                  assembly.benchRunning
                    ? 'bg-[#E75B55]/20 text-[#E75B55]'
                    : 'bg-[var(--wl-accent)] text-[#121417]'
                }`}
              >
                {assembly.benchRunning ? (
                  <>
                    <Square className="h-3 w-3" /> Stop Test Run
                  </>
                ) : (
                  <>
                    <Play className="h-3 w-3" />{' '}
                    {activeCal.engineType === 'quartz'
                      ? 'Test 1 Hz Battery Run'
                      : activeCal.engineType === 'meca_quartz'
                        ? 'Test Chrono & 1 Hz'
                        : 'Wind & Run Movement'}
                  </>
                )}
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 font-medium text-[#E75B55]">
                <ShieldAlert className="h-3.5 w-3.5" />
                Blocked by Fault
              </span>
            )}
            {activeCaliberId === 'cb_hc5' && (
              <>
                <button
                  type="button"
                  onClick={toggleChrono}
                  className={`rounded-full px-2 py-0.5 font-semibold ${
                    chronoRunning
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-[var(--wl-surface-alt)] text-[var(--wl-text)]'
                  }`}
                >
                  {chronoRunning ? '2h: Stop' : '2h: Start Chrono'}
                </button>
                <button
                  type="button"
                  onClick={resetChrono}
                  className="rounded-full bg-[#F06449]/20 px-2 py-0.5 font-semibold text-[#F06449]"
                >
                  4h: Reset
                </button>
              </>
            )}
            <span className="font-mono text-[var(--wl-accent-tech)]">
              {activeCal.isMechanical
                ? `Amp: ${assembly.movementHealth.simulatedAmplitudeDeg}° · ${assembly.movementHealth.simulatedRateSecPerDay >= 0 ? '+' : ''}${assembly.movementHealth.simulatedRateSecPerDay} s/d · ${assembly.movementHealth.simulatedBeatErrorMs.toFixed(1)} ms`
                : activeCal.engineType === 'spring_drive'
                  ? '0 dB Silent · 480 RPM Glide · ~±1 s/d'
                  : '1.55V Active · 32,768 Hz Divider'}
            </span>
          </div>
        )}

        {/* Floating Bottom-Left Horology Part Info Card */}
        {activeInfoStep && !infoCardCollapsed ? (
          <div className="wl-pop-in pointer-events-auto absolute bottom-16 left-3 z-10 w-[300px] max-w-[calc(100%-1.5rem)] rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface)]/95 p-3 text-xs shadow-xl backdrop-blur">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: activeInfoStep.colorHex }}
                />
                <div>
                  <h3 className="font-semibold text-[var(--wl-text)] leading-tight">
                    {String(activeInfoStep.order).padStart(2, '0')} · {activeInfoStep.shortName}
                  </h3>
                  <p className="text-[10px] text-[var(--wl-text-muted)]">
                    {activeInfoStep.layer.replace('_', ' ')} · {activeInfoStep.side} side ·{' '}
                    {getToolLabel(activeInfoStep.requiredTool)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInfoCardCollapsed(true)}
                className="rounded p-0.5 text-[var(--wl-text-muted)] hover:bg-[var(--wl-surface-alt)] hover:text-[var(--wl-text)]"
                aria-label="Minimize part info card"
              >
                <X className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>

            <p className="mt-1.5 text-[11px] leading-snug text-[var(--wl-text)]">
              {activeInfoStep.summary}
            </p>
            <div className="mt-1.5 rounded bg-[var(--wl-surface-alt)] px-2 py-1 font-mono text-[10px] text-[var(--wl-accent-tech)]">
              {activeInfoStep.materialSpec}
            </div>
            <p className="mt-1.5 text-[10px] leading-snug text-[var(--wl-text-muted)]">
              <strong className="text-[var(--wl-accent-text)]">Why it matters:</strong>{' '}
              {activeInfoStep.whyItMatters}
            </p>
            <p className="mt-1 text-[10px] italic text-[var(--wl-text-muted)]">
              {activeInfoStep.funFact}
            </p>

            {(activeInfoStep.id === 'hands_hm' || activeInfoStep.id === 'hand_sec') && (
              <div className="mt-2 border-t border-[var(--wl-border)] pt-2">
                <div className="mb-1 text-[10px] font-medium text-[var(--wl-text-muted)]">
                  Hand Finish
                </div>
                <div className="grid grid-cols-2 gap-1">
                  {HAND_FINISH_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setHandFinish(opt.id)}
                      className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] ${
                        handFinish === opt.id
                          ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/15 text-[var(--wl-text)]'
                          : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
                      }`}
                    >
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: opt.colors.hourMinuteBody }}
                      />
                      <span className="truncate">{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setInfoCardCollapsed(false)}
            className="pointer-events-auto absolute bottom-16 left-3 z-10 inline-flex items-center gap-1.5 rounded-full border border-[var(--wl-border)] bg-[var(--wl-surface)]/92 px-3 py-1 text-[11px] font-medium text-[var(--wl-text)] shadow backdrop-blur"
          >
            <Info className="h-3.5 w-3.5 text-[var(--wl-accent-tech)]" />
            Part Info
          </button>
        )}

        {/* Bottom Interactive Tool Dock */}
        <div className="pointer-events-auto absolute bottom-3 left-1/2 flex max-w-[96%] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)]/95 p-1.5 shadow-xl backdrop-blur">
          {ASSEMBLY_TOOLS.map((tool, index) => {
            const active = assembly.selectedTool === tool.id
            const isGuidedTarget =
              assembly.buildMode === 'guided' &&
              nextGuidedStep?.requiredTool === tool.id
            return (
              <button
                key={tool.id}
                type="button"
                title={`${tool.label} — ${tool.hint}`}
                onClick={() => selectTool(tool.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition ${
                  active
                    ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/18 text-[var(--wl-accent-text)]'
                    : isGuidedTarget
                      ? 'border-[var(--wl-accent-tech)]/70 bg-[var(--wl-accent-tech)]/10 text-[var(--wl-accent-tech)]'
                      : 'border-[var(--wl-border)] text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]'
                }`}
              >
                <span className="rounded bg-[var(--wl-surface-alt)] px-1 font-mono text-[9px] text-[var(--wl-text-muted)]">
                  {index + 1}
                </span>
                {tool.id.startsWith('oiler') ? (
                  <Droplets className="h-3.5 w-3.5" />
                ) : (
                  <Wrench className="h-3.5 w-3.5" />
                )}
                <span className="whitespace-nowrap">{tool.shortLabel}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Right / Bottom Collapsible Drawer 35% */}
      <aside
        className={`wl-safe-bottom flex shrink-0 flex-col border-t lg:border-t-0 lg:border-l border-[var(--wl-border)] bg-[var(--wl-surface)] min-h-0 lg:flex-[35] ${
          mobileSheetOpen ? 'max-h-[46svh] lg:max-h-none' : ''
        }`}
      >
        {/* Mobile Collapsible Bench Drawer Bar */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-3 py-1.5 lg:hidden">
          <div className="flex min-w-0 items-center gap-2 text-xs">
            <span className="font-mono font-bold text-[var(--wl-accent-text)]">
              {assembly.installedPartIds.length}/{calSteps.length}
            </span>
            <span className="truncate font-medium text-[var(--wl-text)]">
              {nextGuidedStep ? `Next: ${nextGuidedStep.shortName}` : 'Assembly Complete'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileSheetOpen((v) => !v)}
            className="wl-tap-target inline-flex shrink-0 items-center gap-1 rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--wl-text)]"
          >
            <span>Bench Drawer</span>
            {mobileSheetOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          </button>
        </div>

        <div className={`${mobileSheetOpen ? 'flex wl-scroll-pane' : 'hidden lg:flex'} min-h-0 flex-1 flex-col`}>
          {/* Feedback Status Banner */}
        <div
          key={assembly.feedback.nonce}
          className={`shrink-0 border-b border-[var(--wl-border)] px-3.5 py-2 text-xs ${
            assembly.feedback.type === 'error'
              ? 'animate-wl-shake bg-[#E75B55]/15 text-[#E75B55]'
              : assembly.feedback.type === 'warn'
                ? 'bg-amber-500/15 text-amber-400'
                : 'bg-[var(--wl-surface-alt)] text-[var(--wl-text)]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium leading-snug">
              {assembly.feedback.message}
            </span>
            <span className="inline-flex shrink-0 items-center gap-1.5 font-mono text-[10px] text-[var(--wl-text-muted)]">
              {activeCal.isMechanical ? (
                <InfoTip termId="barrel" />
              ) : (
                <InfoTip termId="lavet_stepper" />
              )}
              <span>
                {assembly.installedPartIds.length}/{calSteps.length}
              </span>
            </span>
          </div>
        </div>

        {/* Complete Build Summary Card */}
        {isComplete && (
          <div className="shrink-0 border-b border-[var(--wl-border)] bg-[var(--wl-accent)]/10 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
                <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--wl-text)]">
                  {activeCal.shortName} Build Summary
                </h3>
              </div>
              <span className="font-mono text-[11px] font-semibold text-[var(--wl-accent-text)]">
                {formatStopwatch(assembly.elapsedSeconds)}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5 text-center font-mono text-[10px]">
              <div className="rounded border border-[var(--wl-border)] bg-[var(--wl-surface)] p-1.5">
                <div className="text-[var(--wl-text-muted)]">Mistakes</div>
                <div className="font-bold text-[var(--wl-text)]">
                  {assembly.mistakesCount}
                </div>
              </div>
              <div className="rounded border border-[var(--wl-border)] bg-[var(--wl-surface)] p-1.5">
                <div className="text-[var(--wl-text-muted)]">Oiling</div>
                <div className="font-bold text-[#10B981]">
                  {assembly.movementHealth.oilingQualityPct}%
                </div>
              </div>
              <div className="rounded border border-[var(--wl-border)] bg-[var(--wl-surface)] p-1.5">
                <div className="text-[var(--wl-text-muted)]">
                  {activeCal.isMechanical ? 'Amp' : 'Mode'}
                </div>
                <div className="font-bold text-[var(--wl-accent-tech)]">
                  {activeCal.isMechanical
                    ? `${assembly.movementHealth.simulatedAmplitudeDeg}°`
                    : activeCal.engineType === 'spring_drive'
                      ? '0 dB Glide'
                      : '1.55V Quartz'}
                </div>
              </div>
              <div className="rounded border border-[var(--wl-border)] bg-[var(--wl-surface)] p-1.5">
                <div className="text-[var(--wl-text-muted)]">
                  {activeCal.isMechanical ? 'Rate / BE' : 'Precision'}
                </div>
                <div className="font-bold text-[var(--wl-text)]">
                  {activeCal.isMechanical
                    ? `${assembly.movementHealth.simulatedRateSecPerDay >= 0 ? '+' : ''}${assembly.movementHealth.simulatedRateSecPerDay}s/d · ${assembly.movementHealth.simulatedBeatErrorMs.toFixed(1)}ms`
                    : activeCal.engineType === 'spring_drive'
                      ? '~±1 s/d'
                      : '~±15 s/mo'}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              <button
                type="button"
                disabled={assembly.replayActive}
                onClick={startReplayBuild}
                className="inline-flex items-center justify-center gap-1 rounded-md border border-[var(--wl-accent-tech)]/50 bg-[var(--wl-accent-tech)]/12 px-2 py-1.5 text-[11px] font-semibold text-[var(--wl-accent-tech)] hover:bg-[var(--wl-accent-tech)]/20 disabled:opacity-50"
              >
                <Play className="h-3 w-3" />
                Replay Build
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('learn')}
                className="inline-flex items-center justify-center gap-1 rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface)] px-2 py-1.5 text-[11px] font-medium text-[var(--wl-text)] hover:border-[var(--wl-accent)]"
              >
                Inspect in Lab
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('design')}
                className="inline-flex items-center justify-center gap-1 rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface)] px-2 py-1.5 text-[11px] font-medium text-[var(--wl-text)] hover:border-[var(--wl-accent)]"
              >
                Design
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('test')}
                className="inline-flex items-center justify-center gap-1 rounded-md bg-[var(--wl-accent)] px-2 py-1.5 text-[11px] font-semibold text-[#121417] hover:brightness-105"
              >
                Test Lab
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </div>
        )}

        {/* Drawer Sub-Tabs + Quick Actions */}
        <div className="flex shrink-0 items-center justify-between border-b border-[var(--wl-border)] px-3 py-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setRightTab('tray')}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                rightTab === 'tray'
                  ? 'bg-[var(--wl-accent)]/15 text-[var(--wl-accent-text)]'
                  : 'text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]'
              }`}
            >
              Parts Tray
            </button>
            <button
              type="button"
              onClick={() => setRightTab('diagnostics')}
              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                rightTab === 'diagnostics'
                  ? 'bg-[var(--wl-accent)]/15 text-[var(--wl-accent-text)]'
                  : 'text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]'
              }`}
            >
              What Went Wrong?
              {unresolvedDiagnostics.length > 0 && (
                <span className="rounded-full bg-[#E75B55] px-1.5 py-0.2 font-mono text-[9px] text-white">
                  ({unresolvedDiagnostics.length})
                </span>
              )}
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={undoLastStep}
              title="Undo last seated step"
              className="rounded border border-[var(--wl-border)] p-1 text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                clearReplayTimers()
                resetAssembly()
              }}
              title="Reset assembly bench"
              className="rounded border border-[var(--wl-border)] p-1 text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            {!isComplete && (
              <button
                type="button"
                onClick={autoCompleteRemaining}
                title="Auto-complete remaining steps"
                className="inline-flex items-center gap-1 rounded border border-[var(--wl-border)] px-2 py-1 text-[10px] font-medium text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
              >
                <Wand2 className="h-3 w-3" />
                Auto
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Panel Content */}
        <div className="min-h-0 flex-1 overflow-y-auto p-3 space-y-3">
          {rightTab === 'tray' ? (
            <>
              {assembly.buildMode === 'guided' && nextGuidedStep && (
                <div className="rounded-lg border border-[var(--wl-accent-tech)]/40 bg-[var(--wl-accent-tech)]/10 p-2.5 text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[var(--wl-accent-tech)]">
                      Next · Step {nextGuidedStep.order}: {nextGuidedStep.shortName}
                    </span>
                    <span className="rounded bg-[var(--wl-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--wl-text)]">
                      {getToolLabel(nextGuidedStep.requiredTool)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--wl-text-muted)]">
                    {nextGuidedStep.shortTip}
                  </p>
                </div>
              )}

              {assembly.buildMode === 'expert' &&
                (activeExpertCheckpoints.oils.length > 0 ||
                  activeExpertCheckpoints.screws.length > 0) && (
                  <div className="rounded-lg border border-[var(--wl-accent)]/40 bg-[var(--wl-accent)]/10 p-2.5 text-xs space-y-2">
                    <div className="flex items-center gap-1.5 font-semibold text-[var(--wl-accent-text)]">
                      <Sparkles className="h-3.5 w-3.5" />
                      Exposed Service Checkpoints (Click in 3D or below)
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeExpertCheckpoints.oils.map((cp) => {
                        const oiled = assembly.oiledCheckpointIds.includes(cp.id)
                        const wrong =
                          oiled && assembly.oilApplications[cp.id] !== cp.recommendedOil
                        return (
                          <button
                            key={cp.id}
                            type="button"
                            onClick={() => attemptOilPoint(cp.id)}
                            className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[10px] font-medium transition ${
                              !oiled
                                ? 'border-[#DA8C9C] bg-[#DA8C9C]/15 text-[#DA8C9C]'
                                : wrong
                                  ? 'border-amber-400 bg-amber-500/15 text-amber-400'
                                  : 'border-[#10B981] bg-[#10B981]/15 text-[#10B981]'
                            }`}
                          >
                            <Droplets className="h-3 w-3" />
                            {cp.label} ({cp.recommendedOil === 'oiler_light' ? 'Light A' : 'Heavy B'})
                          </button>
                        )
                      })}
                      {activeExpertCheckpoints.screws.map((sc) => {
                        const tightened = assembly.tightenedScrewIds.includes(sc.id)
                        return (
                          <button
                            key={sc.id}
                            type="button"
                            onClick={() => attemptTightenScrew(sc.id)}
                            className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[10px] font-medium transition ${
                              tightened
                                ? 'border-[#10B981] bg-[#10B981]/15 text-[#10B981]'
                                : 'border-[var(--wl-accent-tech)] bg-[var(--wl-accent-tech)]/15 text-[var(--wl-accent-tech)]'
                            }`}
                          >
                            <Wrench className="h-3 w-3" />
                            {sc.label}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

              {/* Caliber-Specific Sub-Assembly Parts Tray */}
              <div className="grid grid-cols-1 gap-1.5">
                {calSteps.map((step: AssemblyStepDef) => {
                  const isInstalled = installedSet.has(step.id)
                  const isGuidedNext =
                    assembly.buildMode === 'guided' &&
                    nextGuidedStep?.id === step.id
                  const isInspected = activeInfoStep?.id === step.id
                  const partColor =
                    materialMode === 'educational' ? step.colorHex : '#C8A96A'

                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => {
                        setInspectedStepId(step.id)
                        setInfoCardCollapsed(false)
                        if (!isInstalled) {
                          attemptInstallPart(step.id)
                        }
                      }}
                      className={`flex items-start justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition ${
                        isInstalled
                          ? isInspected
                            ? 'border-[var(--wl-accent-tech)]/60 bg-[var(--wl-surface-alt)]/75'
                            : 'border-[var(--wl-border)] bg-[var(--wl-surface-alt)]/45 opacity-75 hover:opacity-100'
                          : isGuidedNext
                            ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/15 ring-1 ring-[var(--wl-accent)]/50'
                            : 'border-[var(--wl-border)] bg-[var(--wl-surface-alt)] hover:border-[var(--wl-accent-tech)]'
                      }`}
                    >
                      <div className="flex items-start gap-2 min-w-0">
                        <span
                          className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full border border-black/20"
                          style={{ backgroundColor: partColor }}
                        />
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-[var(--wl-text)]">
                              {String(step.order).padStart(2, '0')} · {step.shortName}
                            </span>
                            <span className="rounded bg-[var(--wl-surface)] px-1 py-0.2 font-mono text-[9px] text-[var(--wl-text-muted)]">
                              {getToolLabel(step.requiredTool)}
                            </span>
                            {step.oilCheckpoint && (
                              <span
                                title={`Requires ${step.oilCheckpoint.recommendedOil}`}
                                className="inline-block h-2 w-2 rounded-full bg-[#DA8C9C]"
                              />
                            )}
                            {step.screwCheckpoint && (
                              <span
                                title="Includes securing screw"
                                className="inline-block h-2 w-2 rounded-full bg-[#7CC4FA]"
                              />
                            )}
                          </div>
                          <p className="line-clamp-2 text-[10px] leading-snug text-[var(--wl-text-muted)]">
                            {step.summary}
                          </p>
                        </div>
                      </div>

                      {isInstalled ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
                      ) : (
                        <span className="mt-0.5 shrink-0 rounded bg-[var(--wl-surface)] px-1.5 py-0.5 font-mono text-[9px] text-[var(--wl-text-muted)]">
                          Seat
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </>
          ) : (
            /* "What Went Wrong?" Diagnostics */
            <div className="space-y-2.5">
              {assembly.diagnostics.some(
                (d) => d.kind === 'blocked_action' || d.resolved,
              ) && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-2.5 py-1.5 text-[11px]">
                  <span className="text-[var(--wl-text-muted)]">
                    {unresolvedDiagnostics.length > 0
                      ? `${unresolvedDiagnostics.length} active log entry`
                      : 'All logged entries resolved'}
                  </span>
                  <button
                    type="button"
                    onClick={clearDiagnosticsLog}
                    className="rounded border border-[var(--wl-border)] bg-[var(--wl-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--wl-text)] hover:border-[var(--wl-accent-tech)]"
                  >
                    Clear Mistake Log
                  </button>
                </div>
              )}

              {assembly.diagnostics.length === 0 ? (
                <div className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-4 text-center text-xs text-[var(--wl-text-muted)]">
                  {getEmptyDiagnosticsGuidance(activeCaliberId)}
                </div>
              ) : (
                assembly.diagnostics.map((diag) => {
                  const isBlocked = diag.kind === 'blocked_action'
                  return (
                    <div
                      key={diag.id}
                      className={`rounded-lg border p-3 text-xs space-y-2 ${
                        diag.resolved
                          ? 'border-[#10B981]/40 bg-[#10B981]/10 opacity-75'
                          : isBlocked
                            ? 'border-amber-500/50 bg-amber-500/10'
                            : 'border-[#E75B55]/60 bg-[#E75B55]/10'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {diag.resolved ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
                          ) : (
                            <AlertTriangle
                              className={`h-4 w-4 shrink-0 ${
                                isBlocked ? 'text-amber-400' : 'text-[#E75B55]'
                              }`}
                            />
                          )}
                          <span className="font-semibold text-[var(--wl-text)]">
                            {diag.faultTitle}
                          </span>
                          {diag.mode && (
                            <span className="rounded bg-[var(--wl-surface)] px-1.5 py-0.2 font-mono text-[9px] text-[var(--wl-text-muted)]">
                              {diag.mode}
                            </span>
                          )}
                        </div>
                        <span
                          className={`shrink-0 font-mono text-[10px] font-semibold ${
                            diag.resolved
                              ? 'text-[#10B981]'
                              : isBlocked
                                ? 'text-amber-400'
                                : 'text-[#E75B55]'
                          }`}
                        >
                          {diag.resolved
                            ? 'RESOLVED'
                            : isBlocked
                              ? 'PREVENTED ACTION'
                              : `-${diag.amplitudeImpactDeg}° · +${diag.rateImpactSecPerDay}s/d`}
                        </span>
                      </div>

                      <p className="text-[11px] leading-relaxed text-[var(--wl-text-muted)]">
                        {diag.mechanicalConsequence}
                      </p>

                      {!diag.resolved && !isBlocked && (
                        <button
                          type="button"
                          onClick={() => stripAndFixDiagnostic(diag.id)}
                          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--wl-accent)] bg-[var(--wl-accent)]/15 px-2.5 py-1 text-[11px] font-semibold text-[var(--wl-accent-text)] hover:bg-[var(--wl-accent)]/25"
                        >
                          <Undo2 className="h-3 w-3" />
                          {diag.kind === 'collision'
                            ? 'Strip Balance & Seat Pallet'
                            : diag.kind === 'loose_screw'
                              ? 'Strip & Fasten Screw'
                              : 'Strip Bridge & Re-Oil'}
                        </button>
                      )}
                    </div>
                  )
                })
              )}
            </div>
          )}
        </div>
        </div>
      </aside>
    </div>
  )
}

export default AssemblyBench
