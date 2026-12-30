/**
 * CalibreBench — Interactive CB-216 & Haute Horlogerie Movement Lab (Learn Mode).
 *
 * Renders a procedural 3D React Three Fiber movement cutaway with:
 * - Educational color-coded vs. Realistic Metallic PBR material modes
 * - Procedural Lightformer studio reflections (zero external HDR assets)
 * - Subsystem camera focus bar without locking user orbit/zoom
 * - Clickable part inspection card with representative CB-216 ratios & live RPM
 * - Automatic WebGL ErrorBoundary + context-loss detection falling back seamlessly
 *   to an interactive 2D HTML5 <canvas> schematic driven by computeGearPose()
 */

import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import {
  ChevronDown,
  ChevronUp,
  Eye,
  Gauge,
  Info,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react'
import {
  computeGearPose,
  CB216_TRAIN_SPEC,
  type BeatRateVph,
  type GearPose,
} from '../engine/kinematics'
import { tickAudioEngine } from '../engine/timegrapher'
import {
  findCaliber,
  formatJewels,
  getSubsystemTabsForCaliber,
  SHOWCASE_CALIBERS,
  type LearnableCaliberId,
} from '../data/calibers'
import {
  useWatchStore,
  type FocusSubsystem,
  type LayerVisibility,
} from '../store/watchStore'
import { getCaliberVisualPalette } from './HauteCaliber3D'
import { DedicatedMovement3D } from './movements'
import {
  EDUCATIONAL_COLORS,
  getHandStyleColors,
  HAND_FINISH_OPTIONS,
  MOVEMENT_PARTS_CATALOG,
  CB216_LAYOUT,
} from './gearGeometry'
import {
  WatchHandsAssembly,
  WorkbenchGrounding,
} from './MovementParts3D'
import { InfoTip } from './InfoTip'
import { useIs2DFallback, WebGLViewportGuard } from './WebGLViewportGuard'

interface SubsystemPreset {
  id: FocusSubsystem
  label: string
  position: [number, number, number]
  target: [number, number, number]
  zoom2D: number
  center2D: [number, number]
  highlight2D?: { x: number; z: number; r: number; layerIdx: number }
}

const SUBSYSTEM_PRESET_MAP: Record<FocusSubsystem, SubsystemPreset> = {
  overview: {
    id: 'overview',
    label: 'Overview',
    position: [0, 27, 21],
    target: [0, 1.4, 0],
    zoom2D: 1,
    center2D: [0, 0],
  },
  power: {
    id: 'power',
    label: 'Power',
    position: [-8.5, 14.5, 6.5],
    target: [-5.05, 1.6, -5.05],
    zoom2D: 1.9,
    center2D: [-4.6, -4.6],
    highlight2D: { x: -5.0, z: -5.0, r: 5.5, layerIdx: 1 },
  },
  gears: {
    id: 'gears',
    label: 'Gears',
    position: [6.5, 15.5, 11.5],
    target: [3.2, 1.6, 0.4],
    zoom2D: 1.85,
    center2D: [3.0, 0.5],
    highlight2D: { x: 2.2, z: 0.4, r: 5.6, layerIdx: 2 },
  },
  escapement: {
    id: 'escapement',
    label: 'Escapement',
    position: [2.8, 11.2, 14.8],
    target: [1.5, 2.5, 6.6],
    zoom2D: 2.5,
    center2D: [1.3, 6.5],
    highlight2D: { x: 1.2, z: 6.4, r: 3.1, layerIdx: 3 },
  },
  balance: {
    id: 'balance',
    label: 'Balance',
    position: [-5.8, 12.2, 15.8],
    target: [-4.45, 3.1, 7.25],
    zoom2D: 2.2,
    center2D: [-4.1, 7.0],
    highlight2D: { x: -4.45, z: 7.25, r: 4.5, layerIdx: 5 },
  },
  keyless: {
    id: 'keyless',
    label: 'Keyless',
    position: [-19.5, 10.5, 9],
    target: [-11.5, 0.8, -0.5],
    zoom2D: 2.1,
    center2D: [-10.0, -0.8],
    highlight2D: { x: -12.6, z: 0, r: 3.2, layerIdx: 1 },
  },
  automatic: {
    id: 'automatic',
    label: 'Automatic',
    position: [5.5, 22, 14],
    target: [0, 3.8, 0],
    zoom2D: 1.15,
    center2D: [0, 0],
    highlight2D: { x: 0, z: 0, r: 12.5, layerIdx: 5 },
  },
  power_cell: {
    id: 'power_cell',
    label: 'Power Cell',
    position: [-9.2, 13.8, 5.4],
    target: [-4.8, 0.85, -4.6],
    zoom2D: 2.05,
    center2D: [-4.8, -4.5],
    highlight2D: { x: -5.0, z: -4.6, r: 4.2, layerIdx: 1 },
  },
  ic_crystal: {
    id: 'ic_crystal',
    label: 'IC & Crystal',
    position: [-7.5, 13.6, 14.8],
    target: [-3.5, 0.85, 4.2],
    zoom2D: 2.05,
    center2D: [-3.2, 3.6],
    highlight2D: { x: -3.2, z: 3.3, r: 4.8, layerIdx: 3 },
  },
  coil_stator: {
    id: 'coil_stator',
    label: 'Coil & Stator',
    position: [12.8, 13.2, 7.4],
    target: [4.8, 0.9, -1.6],
    zoom2D: 2.15,
    center2D: [4.8, -1.4],
    highlight2D: { x: 4.8, z: -1.6, r: 5.2, layerIdx: 3 },
  },
  pulse_train: {
    id: 'pulse_train',
    label: 'Pulse Train',
    position: [5.8, 14.2, 10.8],
    target: [1.2, 0.8, 0.4],
    zoom2D: 2.25,
    center2D: [0.6, 0.2],
    highlight2D: { x: 0.4, z: 0.2, r: 3.9, layerIdx: 2 },
  },
  quartz_base: {
    id: 'quartz_base',
    label: 'Quartz Base',
    position: [-7.2, 13.8, 15.2],
    target: [-3.4, 0.8, 4.2],
    zoom2D: 1.95,
    center2D: [-3.2, 4.2],
    highlight2D: { x: -3.2, z: 4.8, r: 5.2, layerIdx: 2 },
  },
  chrono_deck: {
    id: 'chrono_deck',
    label: 'Chrono Deck',
    position: [8.8, 14.6, 10.8],
    target: [2.2, 2.0, -0.5],
    zoom2D: 1.65,
    center2D: [1.8, -0.4],
    highlight2D: { x: 1.6, z: -0.4, r: 6.4, layerIdx: 3 },
  },
  heart_cams: {
    id: 'heart_cams',
    label: 'Heart Cams',
    position: [1.8, 12.2, 14.2],
    target: [0, 1.85, 0],
    zoom2D: 1.85,
    center2D: [0, 0],
    highlight2D: { x: 0, z: 0, r: 7.4, layerIdx: 3 },
  },
  em_glide: {
    id: 'em_glide',
    label: 'EM-Glide',
    position: [2.2, 12.4, 16.4],
    target: [1.2, 2.2, 6.6],
    zoom2D: 2.15,
    center2D: [2.4, 6.8],
    highlight2D: { x: 2.6, z: 6.8, r: 4.0, layerIdx: 3 },
  },
  dial: {
    id: 'dial',
    label: 'Dial',
    position: [0, 26.5, 5.5],
    target: [0, 3.2, 0],
    zoom2D: 1.05,
    center2D: [0, 0],
    highlight2D: { x: 0, z: 0, r: 11.4, layerIdx: 6 },
  },
}

/**
 * Smooth camera transition controller that releases immediately when user grabs OrbitControls.
 */
function CameraRig({
  focusSubsystem,
}: {
  focusSubsystem: FocusSubsystem
}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const { camera, invalidate } = useThree()
  const isAnimatingRef = useRef(false)
  const desiredPosRef = useRef(new THREE.Vector3(0, 27, 21))
  const desiredTargetRef = useRef(new THREE.Vector3(0, 1.4, 0))

  useEffect(() => {
    const preset = SUBSYSTEM_PRESET_MAP[focusSubsystem] ?? SUBSYSTEM_PRESET_MAP.overview
    const yLift = useWatchStore.getState().explodeAmount * 3.8
    desiredPosRef.current.set(
      preset.position[0],
      preset.position[1] + yLift,
      preset.position[2],
    )
    desiredTargetRef.current.set(
      preset.target[0],
      preset.target[1] + yLift * 0.55,
      preset.target[2],
    )
    isAnimatingRef.current = true
    invalidate()
  }, [focusSubsystem, invalidate])

  useFrame((_, delta) => {
    if (!isAnimatingRef.current || !controlsRef.current) return
    const alpha = Math.min(1, delta * 5.2)
    camera.position.lerp(desiredPosRef.current, alpha)
    controlsRef.current.target.lerp(desiredTargetRef.current, alpha)
    controlsRef.current.update()
    invalidate()

    if (
      camera.position.distanceTo(desiredPosRef.current) < 0.06 &&
      controlsRef.current.target.distanceTo(desiredTargetRef.current) < 0.06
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
      minDistance={7.5}
      maxDistance={62}
      maxPolarAngle={Math.PI * 0.94}
      minPolarAngle={0.06}
      onStart={() => {
        isAnimatingRef.current = false
      }}
    />
  )
}

function MovementCutawayScene() {
  const theme = useWatchStore((s) => s.theme)
  const qualityMode = useWatchStore((s) => s.qualityMode)
  const activeCaliberId = useWatchStore((s) => s.activeCaliberId)
  const materialMode = useWatchStore((s) => s.materialMode)
  const handFinish = useWatchStore((s) => s.handFinish)
  const explodeAmount = useWatchStore((s) => s.explodeAmount)
  const layerVisibility = useWatchStore((s) => s.layerVisibility)
  const focusSubsystem = useWatchStore((s) => s.focusSubsystem)
  const selectedPartId = useWatchStore((s) => s.selectedPartId)
  const assemblyInstalledCount = useWatchStore(
    (s) => s.assembly.installedPartIds.length,
  )
  const movementHealthAmp = useWatchStore(
    (s) => s.assembly.movementHealth.simulatedAmplitudeDeg,
  )
  const setSelectedPartId = useWatchStore((s) => s.setSelectedPartId)

  useEffect(() => {
    return () => {
      if (typeof document !== 'undefined') {
        document.body.style.cursor = 'auto'
      }
    }
  }, [])

  const sceneBg = theme === 'dark' ? '#121417' : '#F8F8F8'
  const isRealistic = materialMode === 'realistic'
  const activeCal = useMemo(() => findCaliber(activeCaliberId), [activeCaliberId])

  const hourHandRef = useRef<THREE.Group | null>(null)
  const minuteHandRef = useRef<THREE.Group | null>(null)
  const secondsHandRef = useRef<THREE.Group | null>(null)

  useFrame((_, delta) => {
    const state = useWatchStore.getState()
    state.tickSimulation(delta)

    const updated = useWatchStore.getState()
    const cal = findCaliber(updated.activeCaliberId)
    const hasBenchBuild = updated.assembly.installedPartIds.length > 0
    const pose = computeGearPose({
      phase: updated.phase,
      powerReservePct: updated.powerReservePct,
      beatRateVph: updated.beatRateVph,
      crownPosition: updated.crownPosition,
      isPlaying: updated.isPlaying,
      speedMultiplier: updated.speedMultiplier,
      manualCrownAngleRad: updated.manualCrownAngleRad,
      steppedEscapement: updated.steppedEscapement,
      rotorAngleRad: updated.rotorAngleRad,
      engineType: cal.engineType,
      chronoRunning: updated.chronoRunning,
      chronoElapsedSeconds: updated.chronoElapsedSeconds,
      chronoResetAgeSec: updated.chronoResetAtMs
        ? (Date.now() - updated.chronoResetAtMs) / 1000
        : 99,
      amplitudeOverrideDeg:
        hasBenchBuild && cal.isMechanical
          ? updated.assembly.movementHealth.simulatedAmplitudeDeg
          : undefined,
    })

    if (hourHandRef.current) {
      hourHandRef.current.rotation.y = pose.hourWheelAngleRad
    }
    if (minuteHandRef.current) {
      minuteHandRef.current.rotation.y = pose.centerWheelAngleRad
    }
    if (secondsHandRef.current) {
      secondsHandRef.current.rotation.y =
        cal.engineType === 'meca_quartz'
          ? pose.chronoSecondsAngleRad
          : cal.engineType === 'quartz'
            ? pose.quartzSecondsAngleRad
            : pose.fourthWheelAngleRad
    }
  })

  const e = explodeAmount
  const vScale =
    activeCaliberId === 'cb_33u'
      ? 0.65
      : activeCaliberId === 'cb_q10'
        ? 0.62
        : 1
  const yMotion = (-0.45 - e * 1.8) * vScale
  const yHour = (-0.78 - e * 3.1) * vScale
  const yMinute = (-0.98 - e * 4.1) * vScale
  const ySeconds = (-1.18 - e * 5.1) * vScale

  return (
    <>
      <color attach="background" args={[sceneBg]} />

      <ambientLight intensity={theme === 'dark' ? 0.5 : 0.74} />
      <directionalLight
        position={[14, 24, 16]}
        intensity={theme === 'dark' ? 1.65 : 1.4}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight
        position={[-16, -10, -12]}
        intensity={theme === 'dark' ? 0.7 : 0.55}
        color={theme === 'dark' ? '#7CC4FA' : '#FFFFFF'}
      />

      {/* Procedural Lightformer studio reflections (no external HDR downloads) */}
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
          position={[16, 8, 8]}
          scale={[18, 8, 1]}
          rotation={[0, -Math.PI / 3, 0]}
          color="#E6F2FF"
        />
      </Environment>

      <CameraRig focusSubsystem={focusSubsystem} />

      <WorkbenchGrounding theme={theme} />

      <DedicatedMovement3D
        caliberId={activeCaliberId}
        mode={materialMode}
        theme={theme}
        explodeAmount={explodeAmount}
        layerVisibility={layerVisibility}
        selectedPartId={selectedPartId}
        onSelectPart={setSelectedPartId}
        amplitudeOverrideDeg={
          assemblyInstalledCount > 0 && activeCal.isMechanical
            ? movementHealthAmp
            : undefined
        }
      />

      {/* Dial-Side Reference Track & Hands (-Y facing) */}
      {layerVisibility.hands && activeCaliberId !== 'cb_ot4' && (
        <group>
          <group position={[0, yMotion - 0.12, 0]}>
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[12.1, 13.3, 64]} />
              <meshStandardMaterial
                color={theme === 'dark' ? '#2B313B' : '#D5D9E0'}
                side={THREE.DoubleSide}
                transparent
                opacity={0.62}
              />
            </mesh>
            {[0, 3, 6, 9].map((hourIdx) => {
              const a = (hourIdx / 12) * Math.PI * 2
              return (
                <mesh
                  key={hourIdx}
                  position={[Math.sin(a) * 12.7, -0.04, -Math.cos(a) * 12.7]}
                  rotation={[0, -a, 0]}
                >
                  <boxGeometry args={[hourIdx === 0 ? 0.52 : 0.3, 0.1, 1.05]} />
                  <meshStandardMaterial color="#C8A96A" metalness={0.7} roughness={0.3} />
                </mesh>
              )
            })}
          </group>
          <WatchHandsAssembly
            handFinish={handFinish}
            yHour={yHour}
            yMinute={yMinute}
            ySeconds={ySeconds}
            hourRef={hourHandRef}
            minuteRef={minuteHandRef}
            secondsRef={secondsHandRef}
          />
        </group>
      )}
    </>
  )
}

function getVisibleLayerRange(
  calId: LearnableCaliberId,
  visibility: LayerVisibility,
): { minLayerIdx: number; maxLayerIdx: number; baseRadius: number } {
  const layers: number[] = []
  if (visibility.mainplate) layers.push(0)
  layers.push(1)
  if (calId !== 'cb_ot4') {
    layers.push(2)
    layers.push(3)
    if (visibility.bridges) layers.push(4)
  }
  const cal = findCaliber(calId)
  if (calId === 'cb_ot4' || cal.isMechanical || (cal.windingType === 'automatic' && visibility.rotor)) {
    layers.push(5)
  }
  if (visibility.hands && calId !== 'cb_ot4') {
    layers.push(6)
  }
  if (layers.length === 0) layers.push(1)
  return {
    minLayerIdx: Math.min(...layers),
    maxLayerIdx: Math.max(...layers),
    baseRadius: calId === 'cb_q10' ? 12.8 : 13.8,
  }
}

function computeSchematicViewportTransform(
  width: number,
  height: number,
  explodeAmount: number,
  cam: { zoom: number; cx: number; cy: number },
  calId: LearnableCaliberId,
  visibility: LayerVisibility,
) {
  const ex = Math.max(0, Math.min(1, explodeAmount))
  const tiltScaleY = 1 - 0.52 * ex
  const layerSpacing = 2.3
  const { minLayerIdx, maxLayerIdx, baseRadius } = getVisibleLayerRange(calId, visibility)

  const layerOffsetY = (layerIdx: number) => 2.6 - layerIdx * layerSpacing
  const bottomEdgeY = layerOffsetY(minLayerIdx) * ex + baseRadius * tiltScaleY
  const topEdgeY = layerOffsetY(maxLayerIdx) * ex - baseRadius * tiltScaleY
  const stackHeight = Math.max(baseRadius * 0.8, bottomEdgeY - topEdgeY)
  const modelCenterY = (topEdgeY + bottomEdgeY) / 2

  const topPad = Math.min(88, Math.max(52, height * 0.16))
  const bottomPad = Math.min(58, Math.max(44, height * 0.13))
  const sidePad = Math.min(26, Math.max(12, width * 0.05))
  const usableWidth = Math.max(100, width - sidePad * 2)
  const usableHeight = Math.max(100, height - topPad - bottomPad)
  const safeMidY = topPad + usableHeight / 2

  const pxPerUnitAt1x = Math.min(
    usableWidth / (2 * baseRadius * 1.08),
    usableHeight / (2 * baseRadius * 1.08),
  )
  const fitScale = Math.min(
    1,
    usableHeight / (stackHeight * 1.06 * pxPerUnitAt1x),
    usableWidth / (2 * baseRadius * 1.08 * pxPerUnitAt1x),
  )
  const effectiveZoom = 1 + (cam.zoom - 1) * (1 - 0.65 * ex)
  const effectiveScale = pxPerUnitAt1x * fitScale * effectiveZoom

  const centerOffsetY =
    Math.abs(cam.cy) < 0.05
      ? modelCenterY
      : cam.cy * tiltScaleY + modelCenterY * 0.45

  return {
    ex,
    tiltScaleY,
    peelY: (layerIdx: number) => layerOffsetY(layerIdx) * ex,
    effectiveScale,
    screenOriginX: width / 2 - cam.cx * effectiveScale,
    screenOriginY: safeMidY - centerOffsetY * effectiveScale,
    minLayerIdx,
    maxLayerIdx,
  }
}

/**
 * Interactive 2D HTML5 <canvas> schematic fallback driven by the exact same `computeGearPose()`.
 * Automatically displayed if WebGL / WebGL2 is unavailable or context is lost.
 */
function MovementSchematic2D({ reason }: { reason: string }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const theme = useWatchStore((s) => s.theme)
  const materialMode = useWatchStore((s) => s.materialMode)
  const layerVisibility = useWatchStore((s) => s.layerVisibility)
  const focusSubsystem = useWatchStore((s) => s.focusSubsystem)
  const selectedPartId = useWatchStore((s) => s.selectedPartId)
  const setSelectedPartId = useWatchStore((s) => s.setSelectedPartId)

  const cameraStateRef = useRef({ zoom: 1, cx: 0, cy: 0 })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let rafId = 0
    let lastTime = performance.now()

    const drawGear = (
      ctx: CanvasRenderingContext2D,
      x: number,
      y: number,
      radius: number,
      teeth: number,
      angleRad: number,
      color: string,
      selected: boolean,
      spokes = 5,
    ) => {
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(-angleRad) // matches Three.js +Y top-down convention 1:1

      ctx.beginPath()
      const innerR = radius * 0.87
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
        ctx.lineTo(Math.cos(a2) * radius, Math.sin(a2) * radius)
        ctx.lineTo(Math.cos(a3) * radius, Math.sin(a3) * radius)
        ctx.lineTo(Math.cos(a4) * innerR, Math.sin(a4) * innerR)
      }
      ctx.closePath()
      ctx.fillStyle = color
      ctx.globalAlpha = 0.86
      ctx.fill()
      ctx.globalAlpha = 1
      ctx.lineWidth = selected ? 0.22 : 0.08
      ctx.strokeStyle = selected ? '#7CC4FA' : '#1F242B'
      ctx.stroke()

      if (spokes > 0 && radius > 2.2) {
        ctx.globalCompositeOperation = 'source-over'
        ctx.fillStyle = theme === 'dark' ? '#171B21' : '#ECEFF4'
        for (let s = 0; s < spokes; s += 1) {
          const sa = (s * Math.PI * 2) / spokes + 0.16
          const ea = ((s + 1) * Math.PI * 2) / spokes - 0.16
          ctx.beginPath()
          ctx.arc(0, 0, radius * 0.72, sa, ea)
          ctx.arc(0, 0, radius * 0.28, ea, sa, true)
          ctx.closePath()
          ctx.fill()
        }
      }

      ctx.beginPath()
      ctx.arc(0, 0, Math.max(0.28, radius * 0.1), 0, Math.PI * 2)
      ctx.fillStyle = EDUCATIONAL_COLORS.jewel
      ctx.fill()
      ctx.restore()
    }

    const renderFrame = (now: number) => {
      const dt = Math.min(0.08, (now - lastTime) / 1000)
      lastTime = now

      const state = useWatchStore.getState()
      state.tickSimulation(dt)
      const updated = useWatchStore.getState()
      const cal = findCaliber(updated.activeCaliberId)
      const hasBenchBuild = updated.assembly.installedPartIds.length > 0
      const pose = computeGearPose({
        phase: updated.phase,
        powerReservePct: updated.powerReservePct,
        beatRateVph: updated.beatRateVph,
        crownPosition: updated.crownPosition,
        isPlaying: updated.isPlaying,
        speedMultiplier: updated.speedMultiplier,
        manualCrownAngleRad: updated.manualCrownAngleRad,
        steppedEscapement: updated.steppedEscapement,
        rotorAngleRad: updated.rotorAngleRad,
        engineType: cal.engineType,
        chronoRunning: updated.chronoRunning,
        chronoElapsedSeconds: updated.chronoElapsedSeconds,
        chronoResetAgeSec: updated.chronoResetAtMs
          ? (Date.now() - updated.chronoResetAtMs) / 1000
          : 99,
        amplitudeOverrideDeg:
          hasBenchBuild && cal.isMechanical
            ? updated.assembly.movementHealth.simulatedAmplitudeDeg
            : undefined,
      })

      const palette = getCaliberVisualPalette(updated.activeCaliberId, updated.materialMode)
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
      if (!ctx || rect.width <= 0 || rect.height <= 0) {
        rafId = window.requestAnimationFrame(renderFrame)
        return
      }

      const preset = SUBSYSTEM_PRESET_MAP[updated.focusSubsystem] ?? SUBSYSTEM_PRESET_MAP.overview
      const cam = cameraStateRef.current
      cam.zoom += (preset.zoom2D - cam.zoom) * 0.12
      cam.cx += (preset.center2D[0] - cam.cx) * 0.12
      cam.cy += (preset.center2D[1] - cam.cy) * 0.12

      const vp = computeSchematicViewportTransform(
        rect.width,
        rect.height,
        updated.explodeAmount,
        cam,
        updated.activeCaliberId,
        updated.layerVisibility,
      )
      const ex = vp.ex
      const peelScaleY = vp.tiltScaleY
      const peelY = vp.peelY
      const beginPeelLayer = (layerIdx: number) => {
        ctx.save()
        ctx.translate(0, peelY(layerIdx))
        ctx.scale(1, peelScaleY)
      }
      const drawPeelAxis = () => {
        if (ex <= 0.04) return
        ctx.save()
        ctx.setLineDash([0.45, 0.45])
        ctx.strokeStyle =
          updated.theme === 'dark'
            ? 'rgba(124, 196, 250, 0.45)'
            : 'rgba(37, 99, 235, 0.4)'
        ctx.lineWidth = 0.2
        ctx.beginPath()
        ctx.moveTo(0, peelY(vp.minLayerIdx))
        ctx.lineTo(0, peelY(vp.maxLayerIdx))
        ctx.stroke()
        ctx.setLineDash([])
        ctx.restore()
      }
      const drawSubsystemFocusHalo = () => {
        if (updated.focusSubsystem === 'overview' || !preset.highlight2D) return
        const hl = preset.highlight2D
        const pulse = 0.35 + 0.25 * Math.sin(now * 0.006)
        beginPeelLayer(hl.layerIdx)
        ctx.save()
        ctx.setLineDash([0.65, 0.45])
        ctx.beginPath()
        ctx.arc(hl.x, hl.z, hl.r, 0, Math.PI * 2)
        ctx.strokeStyle = '#7CC4FA'
        ctx.globalAlpha = pulse
        ctx.lineWidth = 0.32
        ctx.stroke()
        ctx.setLineDash([])
        ctx.restore()
        ctx.restore()
      }

      ctx.save()
      ctx.scale(dpr, dpr)
      ctx.fillStyle = updated.theme === 'dark' ? '#121417' : '#F8F8F8'
      ctx.fillRect(0, 0, rect.width, rect.height)

      ctx.translate(vp.screenOriginX, vp.screenOriginY)
      ctx.scale(vp.effectiveScale, vp.effectiveScale)

      drawPeelAxis()
      drawSubsystemFocusHalo()

      if (updated.activeCaliberId === 'cb_q10') {
        // CB-Q10 Stepper Quartz 2D Schematic (Layered + Explode-Ready)
        if (updated.layerVisibility.mainplate) {
          beginPeelLayer(0)
          ctx.beginPath()
          ctx.arc(0, 0, 12.6, 0, Math.PI * 2)
          ctx.fillStyle = updated.theme === 'dark' ? '#1E293B' : '#CBD5E1'
          ctx.fill()
          ctx.lineWidth = 0.28
          ctx.strokeStyle = '#475569'
          ctx.stroke()
          ctx.restore()
        }

        beginPeelLayer(1)
        ctx.beginPath()
        ctx.arc(-5.0, -4.4, 3.7, 0, Math.PI * 2)
        ctx.fillStyle = '#E2E8F0'
        ctx.fill()
        ctx.strokeStyle = updated.selectedPartId === 'coin_battery' ? '#7CC4FA' : '#94A3B8'
        ctx.lineWidth = updated.selectedPartId === 'coin_battery' ? 0.35 : 0.22
        ctx.stroke()
        ctx.restore()

        beginPeelLayer(2)
        drawGear(ctx, 0, 0, 3.2, 48, pose.centerWheelAngleRad, palette.centerWheel, updated.selectedPartId === 'center_wheel', 4)
        ctx.restore()

        beginPeelLayer(3)
        ctx.fillStyle = '#15803D'
        ctx.fillRect(-7.5, -0.5, 8.8, 7.6)
        ctx.fillStyle = '#111827'
        ctx.fillRect(-5.6, 1.4, 3.6, 2.8)
        ctx.fillStyle = '#CBD5E1'
        ctx.fillRect(-2.0, 4.6, 3.2, 1.3)
        if (updated.selectedPartId === 'pcb_ic' || updated.selectedPartId === 'quartz_canister') {
          ctx.strokeStyle = '#7CC4FA'
          ctx.lineWidth = 0.28
          ctx.strokeRect(-7.5, -0.5, 8.8, 7.6)
        }

        ctx.fillStyle = '#B87333'
        ctx.fillRect(2.6, -7.0, 4.4, 4.8)
        ctx.strokeStyle = updated.selectedPartId === 'copper_coil' ? '#7CC4FA' : '#94A3B8'
        ctx.lineWidth = 0.45
        ctx.strokeRect(2.4, -2.0, 4.8, 6.2)

        ctx.save()
        ctx.translate(4.8, 1.6)
        ctx.rotate(-pose.stepperAngleRad)
        ctx.beginPath()
        ctx.arc(0, 0, 1.45, 0, Math.PI)
        ctx.fillStyle = '#EF4444'
        ctx.fill()
        ctx.beginPath()
        ctx.arc(0, 0, 1.45, Math.PI, Math.PI * 2)
        ctx.fillStyle = '#38BDF8'
        ctx.fill()
        ctx.restore()

        if (pose.quartzPulseWave > 0.15) {
          ctx.beginPath()
          ctx.moveTo(-3.8, 2.8)
          ctx.lineTo(4.8, -4.6)
          ctx.strokeStyle = `rgba(250, 204, 21, ${pose.quartzPulseWave.toFixed(2)})`
          ctx.lineWidth = 0.35
          ctx.stroke()
        }
        ctx.restore()

        if (updated.layerVisibility.bridges) {
          beginPeelLayer(4)
          ctx.fillStyle = updated.theme === 'dark' ? 'rgba(148, 163, 184, 0.24)' : 'rgba(100, 116, 139, 0.24)'
          ctx.strokeStyle = '#94A3B8'
          ctx.lineWidth = 0.2
          ctx.beginPath()
          ctx.roundRect(-2.6, -6.2, 6.2, 9.6, 1.2)
          ctx.fill()
          ctx.stroke()
          ctx.restore()
        }

        if (updated.layerVisibility.hands) {
          beginPeelLayer(6)
          const hColors = getHandStyleColors(updated.handFinish)
          const drawHand = (angleRad: number, len: number, width: number, color: string) => {
            ctx.save()
            ctx.rotate(-angleRad)
            ctx.beginPath()
            ctx.moveTo(0, 1.4)
            ctx.lineTo(0, -len)
            ctx.lineWidth = width
            ctx.lineCap = 'round'
            ctx.strokeStyle = color
            ctx.stroke()
            ctx.restore()
          }
          drawHand(pose.hourWheelAngleRad, 6.4, 0.55, hColors.hourMinuteBody)
          drawHand(pose.centerWheelAngleRad, 10.0, 0.36, hColors.hourMinuteBody)
          drawHand(pose.quartzSecondsAngleRad, 11.2, 0.18, hColors.secondsTip)
          ctx.restore()
        }
        ctx.restore()
        rafId = window.requestAnimationFrame(renderFrame)
        return
      }

      if (updated.activeCaliberId === 'cb_hc5') {
        // CB-HC5 Hybrid Chrono 2D Schematic (Layered + Explode-Ready)
        if (updated.layerVisibility.mainplate) {
          beginPeelLayer(0)
          ctx.beginPath()
          ctx.arc(0, 0, 13.8, 0, Math.PI * 2)
          ctx.fillStyle = updated.theme === 'dark' ? '#1F2937' : '#D5DCE4'
          ctx.fill()
          ctx.strokeStyle = '#64748B'
          ctx.lineWidth = 0.28
          ctx.stroke()
          ctx.restore()
        }

        beginPeelLayer(1)
        ctx.beginPath()
        ctx.arc(-5.2, -5.2, 3.2, 0, Math.PI * 2)
        ctx.fillStyle = '#E2E8F0'
        ctx.fill()
        if (updated.selectedPartId === 'coin_battery') {
          ctx.strokeStyle = '#7CC4FA'
          ctx.lineWidth = 0.32
          ctx.stroke()
        }
        ctx.restore()

        beginPeelLayer(2)
        ctx.fillStyle = '#15803D'
        ctx.fillRect(-8.5, 2.2, 11.2, 6.2)
        ctx.fillStyle = '#B87333'
        ctx.fillRect(4.2, -5.8, 3.8, 4.2)
        ctx.fillRect(4.0, 3.8, 3.8, 4.2)
        ctx.restore()

        beginPeelLayer(3)
        const drawHeartCam = (cx: number, cy: number, ang: number) => {
          ctx.save()
          ctx.translate(cx, cy)
          ctx.rotate(-ang)
          ctx.beginPath()
          ctx.moveTo(0, -1.6)
          ctx.bezierCurveTo(1.5, -0.5, 1.4, 1.4, 0, 1.5)
          ctx.bezierCurveTo(-1.4, 1.4, -1.5, -0.5, 0, -1.6)
          ctx.fillStyle = '#E2E8F0'
          ctx.fill()
          ctx.strokeStyle = updated.selectedPartId === 'heart_cams' ? '#7CC4FA' : '#334155'
          ctx.lineWidth = 0.16
          ctx.stroke()
          ctx.restore()
        }
        drawHeartCam(0, 0, pose.chronoSecondsAngleRad)
        drawHeartCam(-6.2, 0, pose.chronoMinutesAngleRad)
        drawHeartCam(6.2, 0, pose.hourWheelAngleRad * 0.5)

        ctx.save()
        ctx.translate(6.6, -3.2)
        ctx.rotate(pose.chronoLeverAngleRad)
        ctx.fillStyle = updated.chronoRunning ? '#10B981' : '#94A3B8'
        ctx.fillRect(-5.2, -0.4, 6.4, 0.8)
        ctx.restore()

        ctx.save()
        ctx.translate(-1.5, 2.2)
        ctx.rotate(pose.resetHammerAngleRad * 1.4)
        ctx.fillStyle = '#F06449'
        ctx.fillRect(-4.8, -0.55, 7.2, 1.1)
        ctx.restore()
        ctx.restore()

        if (updated.layerVisibility.bridges) {
          beginPeelLayer(4)
          ctx.fillStyle = updated.theme === 'dark' ? 'rgba(148, 163, 184, 0.22)' : 'rgba(100, 116, 139, 0.22)'
          ctx.strokeStyle = '#94A3B8'
          ctx.lineWidth = 0.22
          ctx.beginPath()
          ctx.roundRect(-8.4, -2.5, 16.8, 5.2, 1.4)
          ctx.fill()
          ctx.stroke()
          ctx.restore()
        }

        if (updated.layerVisibility.hands) {
          beginPeelLayer(6)
          const hColors = getHandStyleColors(updated.handFinish)
          const drawHand = (angleRad: number, len: number, width: number, color: string) => {
            ctx.save()
            ctx.rotate(-angleRad)
            ctx.beginPath()
            ctx.moveTo(0, 1.4)
            ctx.lineTo(0, -len)
            ctx.lineWidth = width
            ctx.lineCap = 'round'
            ctx.strokeStyle = color
            ctx.stroke()
            ctx.restore()
          }
          drawHand(pose.hourWheelAngleRad, 6.4, 0.55, hColors.hourMinuteBody)
          drawHand(pose.centerWheelAngleRad, 10.0, 0.36, hColors.hourMinuteBody)
          drawHand(pose.chronoSecondsAngleRad, 11.4, 0.2, hColors.secondsTip)
          ctx.restore()
        }
        ctx.restore()
        rafId = window.requestAnimationFrame(renderFrame)
        return
      }

      if (updated.activeCaliberId === 'cb_eg72') {
        // CB-EG72 Silent EM-Glide 2D Schematic (Layered + Explode-Ready)
        if (updated.layerVisibility.mainplate) {
          beginPeelLayer(0)
          ctx.beginPath()
          ctx.arc(0, 0, 13.6, 0, Math.PI * 2)
          ctx.fillStyle = '#CBD5E1'
          ctx.fill()
          ctx.strokeStyle = '#94A3B8'
          ctx.lineWidth = 0.26
          ctx.stroke()
          ctx.restore()
        }

        beginPeelLayer(1)
        drawGear(ctx, -5.0, -5.0, 5.2, 72, pose.barrelAngleRad, palette.barrel, updated.selectedPartId === 'mainspring_barrel', 0)
        ctx.restore()

        beginPeelLayer(2)
        drawGear(ctx, 0, 0, 4.4, 60, pose.centerWheelAngleRad, palette.centerWheel, updated.selectedPartId === 'center_wheel', 5)
        drawGear(ctx, 3.6, 1.8, 3.2, 48, pose.thirdWheelAngleRad, palette.thirdWheel, updated.selectedPartId === 'third_wheel', 5)
        ctx.restore()

        beginPeelLayer(3)
        ctx.beginPath()
        ctx.arc(2.8, 6.8, 3.2, -0.3, Math.PI + 0.3)
        ctx.strokeStyle = updated.selectedPartId === 'em_brake_coil' ? '#7CC4FA' : '#B87333'
        ctx.lineWidth = 1.25
        ctx.stroke()

        ctx.save()
        ctx.translate(2.8, 6.8)
        ctx.rotate(-pose.glideWheelAngleRad)
        ctx.strokeStyle = updated.selectedPartId === 'glide_wheel' ? '#FBBF24' : '#7CC4FA'
        ctx.lineWidth = 0.38
        ctx.beginPath()
        ctx.arc(0, 0, 1.9, 0, Math.PI * 2)
        ctx.stroke()
        for (let k = 0; k < 3; k += 1) {
          const a = (k * Math.PI * 2) / 3
          ctx.beginPath()
          ctx.moveTo(0, 0)
          ctx.lineTo(Math.cos(a) * 1.9, Math.sin(a) * 1.9)
          ctx.stroke()
        }
        ctx.restore()

        ctx.fillStyle = '#D4AF63'
        ctx.fillRect(-3.6, 6.0, 3.2, 2.2)
        ctx.restore()

        if (updated.layerVisibility.bridges) {
          beginPeelLayer(4)
          ctx.fillStyle = 'rgba(203, 213, 225, 0.34)'
          ctx.strokeStyle = '#94A3B8'
          ctx.lineWidth = 0.22
          ctx.beginPath()
          ctx.roundRect(-8.2, -8.0, 14.8, 12.2, 3.2)
          ctx.fill()
          ctx.stroke()
          ctx.restore()
        }

        if (updated.layerVisibility.rotor) {
          beginPeelLayer(5)
          ctx.save()
          ctx.rotate(-pose.rotorAngleRad)
          ctx.beginPath()
          ctx.arc(0, 0, 12.6, -Math.PI * 0.45, Math.PI * 0.45)
          ctx.arc(0, 0, 1.8, Math.PI * 0.45, -Math.PI * 0.45, true)
          ctx.closePath()
          ctx.fillStyle = palette.rotor
          ctx.globalAlpha = 0.32
          ctx.fill()
          ctx.restore()
          ctx.restore()
        }

        if (updated.layerVisibility.hands) {
          beginPeelLayer(6)
          const hColors = getHandStyleColors(updated.handFinish)
          const drawHand = (angleRad: number, len: number, width: number, color: string) => {
            ctx.save()
            ctx.rotate(-angleRad)
            ctx.beginPath()
            ctx.moveTo(0, 1.4)
            ctx.lineTo(0, -len)
            ctx.lineWidth = width
            ctx.lineCap = 'round'
            ctx.strokeStyle = color
            ctx.stroke()
            ctx.restore()
          }
          drawHand(pose.hourWheelAngleRad, 6.4, 0.55, hColors.hourMinuteBody)
          drawHand(pose.centerWheelAngleRad, 10.0, 0.36, hColors.hourMinuteBody)
          drawHand(pose.fourthWheelAngleRad, 11.4, 0.18, '#2563EB')
          ctx.restore()
        }
        ctx.restore()
        rafId = window.requestAnimationFrame(renderFrame)
        return
      }

      if (updated.activeCaliberId === 'cb_ot4') {
        // CB-OT4 Orbital Tourbillon 2D schematic view (Layered + Explode-Ready)
        if (updated.layerVisibility.mainplate) {
          beginPeelLayer(0)
          ctx.beginPath()
          ctx.arc(0, 0, 13.4, 0, Math.PI * 2)
          ctx.fillStyle = '#172554'
          ctx.fill()
          ctx.lineWidth = 0.35
          ctx.strokeStyle = '#DDA08E'
          ctx.stroke()
          ctx.restore()
        }

        beginPeelLayer(1)
        drawGear(ctx, -4.5, -4.5, 4.0, 64, pose.barrelAngleRad, '#E3C068', updated.selectedPartId === 'mainspring_barrel', 0)
        drawGear(ctx, 4.5, -4.5, 4.0, 64, pose.barrelAngleRad, '#E3C068', updated.selectedPartId === 'mainspring_barrel', 0)
        ctx.restore()

        // Orbital 4-arm carrier + 4 satellites
        beginPeelLayer(5)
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

        // Arm 1 (+X): 60s Flying Tourbillon Cage + Balance
        ctx.save()
        ctx.translate(7.2, 0)
        ctx.rotate(-pose.tourbillonCageAngleRad)
        ctx.beginPath()
        ctx.arc(0, 0, 2.2, 0, Math.PI * 2)
        ctx.lineWidth = 0.25
        ctx.strokeStyle = '#E8EEF5'
        ctx.stroke()
        ctx.rotate(-pose.balanceWheelAngleRad)
        ctx.beginPath()
        ctx.arc(0, 0, 1.5, 0, Math.PI * 2)
        ctx.strokeStyle = '#E3C068'
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(-1.5, 0)
        ctx.lineTo(1.5, 0)
        ctx.stroke()
        ctx.restore()

        // Arm 2 (+Z): Rotating Earth Globe
        ctx.save()
        ctx.translate(0, 7.2)
        ctx.beginPath()
        ctx.arc(0, 0, 1.9, 0, Math.PI * 2)
        ctx.fillStyle = '#1D4ED8'
        ctx.fill()
        ctx.strokeStyle = '#34D399'
        ctx.lineWidth = 0.35
        ctx.stroke()
        ctx.restore()

        // Arm 3 (-X): Counter-rotated upright mini dial
        ctx.save()
        ctx.translate(-7.2, 0)
        ctx.rotate(-pose.differentialDialCounterAngleRad)
        ctx.beginPath()
        ctx.arc(0, 0, 2.3, 0, Math.PI * 2)
        ctx.fillStyle = '#0F172A'
        ctx.fill()
        ctx.lineWidth = 0.25
        ctx.strokeStyle = '#DDA08E'
        ctx.stroke()
        ctx.save()
        ctx.rotate(pose.hourWheelAngleRad)
        ctx.strokeStyle = '#38BDF8'
        ctx.lineWidth = 0.22
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(0, -1.2)
        ctx.stroke()
        ctx.restore()
        ctx.save()
        ctx.rotate(pose.centerWheelAngleRad)
        ctx.strokeStyle = '#F8FAFC'
        ctx.lineWidth = 0.16
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(0, -1.7)
        ctx.stroke()
        ctx.restore()
        ctx.restore()

        // Arm 4 (-Z): Diamond
        ctx.save()
        ctx.translate(0, -7.2)
        ctx.rotate(pose.globeSpinAngleRad)
        ctx.beginPath()
        ctx.moveTo(0, -1.8)
        ctx.lineTo(1.5, 0)
        ctx.lineTo(0, 1.8)
        ctx.lineTo(-1.5, 0)
        ctx.closePath()
        ctx.fillStyle = '#F8FAFC'
        ctx.fill()
        ctx.restore()

        ctx.restore()
        ctx.restore()
        ctx.restore()
        rafId = window.requestAnimationFrame(renderFrame)
        return
      }

      // Mainplate
      if (updated.layerVisibility.mainplate) {
        beginPeelLayer(0)
        ctx.beginPath()
        ctx.arc(0, 0, CB216_LAYOUT.mainplateRadius, 0, Math.PI * 2)
        ctx.fillStyle =
          updated.activeCaliberId === 'cb_160r'
            ? '#B57B6B'
            : updated.theme === 'dark'
              ? '#1E232B'
              : '#E5E8EE'
        ctx.fill()
        ctx.lineWidth = 0.22
        ctx.strokeStyle = palette.bridge
        ctx.stroke()
        ctx.restore()
      }

      const { meshOffsets, radii } = CB216_LAYOUT

      // Keyless Crown + Barrel + Secondary Twin Barrel (CB-252) on Layer 1
      beginPeelLayer(1)
      const pullX = updated.crownPosition * 1.15
      const crownX = -14.8 - pullX
      const isTurning = Date.now() < updated.windingActivityUntilMs
      const crownColor =
        isTurning && updated.materialMode === 'educational'
          ? EDUCATIONAL_COLORS.turnHighlight
          : updated.crownPosition > 0 && updated.materialMode === 'educational'
            ? EDUCATIONAL_COLORS.pullHighlight
            : palette.crown

      ctx.fillStyle = crownColor
      ctx.fillRect(crownX, -0.32, 6.2, 0.64)
      ctx.fillRect(crownX - 0.85, -1.55, 1.45, 3.1)

      drawGear(
        ctx,
        CB216_LAYOUT.barrel[0],
        CB216_LAYOUT.barrel[1],
        radii.barrelOuter * (updated.activeCaliberId === 'cb_160r' ? 1.14 : 1),
        CB216_TRAIN_SPEC.barrelTeeth,
        meshOffsets.barrel + pose.barrelAngleRad,
        palette.barrel,
        updated.selectedPartId === 'mainspring_barrel',
        0,
      )
      if (updated.activeCaliberId === 'cb_252') {
        drawGear(
          ctx,
          3.8,
          -6.2,
          radii.barrelOuter * 0.78,
          CB216_TRAIN_SPEC.barrelTeeth,
          pose.barrel2AngleRad,
          palette.barrel,
          false,
          0,
        )
      }
      // Mainspring coil inside barrel
      ctx.save()
      ctx.translate(CB216_LAYOUT.barrel[0], CB216_LAYOUT.barrel[1])
      ctx.rotate(-pose.ratchetAngleRad)
      ctx.beginPath()
      const coilScale = 1 - pose.mainspringTension * 0.22
      for (let i = 0; i <= 140; i += 1) {
        const t = i / 140
        const a = t * 5 * Math.PI * 2
        const r = (0.9 + 4.1 * t) * coilScale
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r)
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)
      }
      ctx.lineWidth = 0.14
      ctx.strokeStyle = palette.mainspring
      ctx.stroke()
      ctx.restore()
      ctx.restore()

      // Center, Third, Fourth on Layer 2
      beginPeelLayer(2)
      drawGear(
        ctx,
        CB216_LAYOUT.center[0],
        CB216_LAYOUT.center[1],
        radii.centerPitch + 0.18,
        CB216_TRAIN_SPEC.centerWheelTeeth,
        meshOffsets.center + pose.centerWheelAngleRad,
        palette.centerWheel,
        updated.selectedPartId === 'center_wheel',
      )
      drawGear(
        ctx,
        CB216_LAYOUT.third[0],
        CB216_LAYOUT.third[1],
        radii.thirdPitch + 0.16,
        CB216_TRAIN_SPEC.thirdWheelTeeth,
        meshOffsets.third + pose.thirdWheelAngleRad,
        palette.thirdWheel,
        updated.selectedPartId === 'third_wheel',
      )
      drawGear(
        ctx,
        CB216_LAYOUT.fourth[0],
        CB216_LAYOUT.fourth[1],
        radii.fourthPitch + 0.14,
        CB216_TRAIN_SPEC.fourthWheelTeeth,
        meshOffsets.fourth + pose.fourthWheelAngleRad,
        palette.fourthWheel,
        updated.selectedPartId === 'fourth_wheel',
      )
      ctx.restore()

      // Escape, Pallet Fork & Reversers on Layer 3
      beginPeelLayer(3)
      if (updated.activeCaliberId === 'cb_288' || updated.activeCaliberId === 'cb_252') {
        drawGear(ctx, -2.9, -7.4, 1.5, 22, pose.reversingWheel1AngleRad, '#E11D48', updated.selectedPartId === 'reversing_wheels', 0)
        drawGear(ctx, 0.0, -7.7, 1.5, 22, pose.reversingWheel2AngleRad, '#E11D48', updated.selectedPartId === 'reversing_wheels', 0)
      }
      drawGear(
        ctx,
        CB216_LAYOUT.escape[0],
        CB216_LAYOUT.escape[1],
        radii.escapeOuter,
        CB216_TRAIN_SPEC.escapeWheelTeeth,
        meshOffsets.escape + pose.escapeWheelAngleRad,
        palette.escapeWheel,
        updated.selectedPartId === 'escape_wheel' ||
          updated.selectedPartId === 'dual_impulse_escapement',
        3,
      )

      // Pallet Fork
      ctx.save()
      ctx.translate(CB216_LAYOUT.pallet[0], CB216_LAYOUT.pallet[1])
      ctx.rotate(-pose.palletForkAngleRad)
      ctx.strokeStyle = palette.palletFork
      ctx.lineWidth = 0.34
      ctx.beginPath()
      ctx.moveTo(-3.55, 0)
      ctx.lineTo(0.2, 0)
      ctx.lineTo(1.3, -1.1)
      ctx.moveTo(0.2, 0)
      ctx.lineTo(1.5, 0.7)
      ctx.stroke()
      ctx.fillStyle = palette.jewel
      ctx.beginPath()
      ctx.arc(0, 0, 0.22, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
      ctx.restore()

      // Cutaway Translucent Bridges on Layer 4 when visible
      if (updated.layerVisibility.bridges) {
        beginPeelLayer(4)
        ctx.fillStyle =
          updated.activeCaliberId === 'cb_160r'
            ? 'rgba(221, 160, 142, 0.28)'
            : updated.theme === 'dark'
              ? 'rgba(184, 190, 199, 0.20)'
              : 'rgba(100, 116, 139, 0.22)'
        ctx.strokeStyle = palette.bridge
        ctx.lineWidth = 0.22
        ctx.beginPath()
        ctx.roundRect(-7.2, -9.0, 14.2, 11.4, 3.2)
        ctx.fill()
        ctx.stroke()
        ctx.restore()
      }

      // Balance Wheel, Hairspring & Rotor on Layer 5
      beginPeelLayer(5)
      ctx.save()
      ctx.translate(CB216_LAYOUT.balance[0], CB216_LAYOUT.balance[1])
      ctx.save()
      ctx.rotate(-pose.balanceWheelAngleRad)
      ctx.beginPath()
      ctx.arc(0, 0, radii.balanceOuter - 0.3, 0, Math.PI * 2)
      ctx.lineWidth = 0.55
      ctx.strokeStyle = palette.balanceWheel
      ctx.stroke()
      for (let s = 0; s < 3; s += 1) {
        const a = (s * Math.PI * 2) / 3
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(Math.cos(a) * (radii.balanceOuter - 0.3), Math.sin(a) * (radii.balanceOuter - 0.3))
        ctx.lineWidth = 0.32
        ctx.stroke()
      }
      ctx.restore()
      // Hairspring
      ctx.beginPath()
      for (let i = 0; i <= 100; i += 1) {
        const t = i / 100
        const a = t * 5 * Math.PI * 2
        const r = (0.4 + 1.9 * t) * pose.hairspringScale
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r)
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)
      }
      ctx.lineWidth = 0.09
      ctx.strokeStyle = palette.hairspring
      ctx.stroke()
      ctx.restore()

      // Semi-transparent rotor arc if visible
      if (updated.layerVisibility.rotor) {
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
        ctx.globalAlpha = 0.28
        ctx.fill()
        ctx.restore()
      }
      ctx.restore()

      // High-contrast ghost hands overlay on Layer 6 when enabled
      if (updated.layerVisibility.hands) {
        beginPeelLayer(6)
        const hColors = getHandStyleColors(updated.handFinish)
        const drawHand = (angleRad: number, len: number, width: number, color: string) => {
          ctx.save()
          ctx.rotate(-angleRad)
          ctx.beginPath()
          ctx.moveTo(0, 1.4)
          ctx.lineTo(0, -len)
          ctx.lineWidth = width
          ctx.lineCap = 'round'
          ctx.strokeStyle = color
          ctx.globalAlpha = 0.72
          ctx.stroke()
          ctx.restore()
        }
        drawHand(pose.hourWheelAngleRad, 6.6, 0.55, hColors.hourMinuteBody)
        drawHand(pose.centerWheelAngleRad, 10.2, 0.36, hColors.hourMinuteBody)
        drawHand(pose.fourthWheelAngleRad, 11.4, 0.18, hColors.secondsTip)
        ctx.restore()
      }

      ctx.restore()
      rafId = window.requestAnimationFrame(renderFrame)
    }

    rafId = window.requestAnimationFrame(renderFrame)
    return () => window.cancelAnimationFrame(rafId)
  }, [theme, materialMode, layerVisibility, focusSubsystem, selectedPartId])

  const handleCanvasClick = (ev: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const s = useWatchStore.getState()
    const cam = cameraStateRef.current
    const vp = computeSchematicViewportTransform(
      rect.width,
      rect.height,
      s.explodeAmount,
      cam,
      s.activeCaliberId,
      s.layerVisibility,
    )
    const mx = (ev.clientX - rect.left - vp.screenOriginX) / vp.effectiveScale
    const my = (ev.clientY - rect.top - vp.screenOriginY) / vp.effectiveScale
    const peelScaleY = vp.tiltScaleY
    const peelY = vp.peelY

    type HitTarget = { id: string; pos: readonly [number, number]; r: number; layerIdx: number }
    const targets: HitTarget[] =
      s.activeCaliberId === 'cb_q10'
        ? [
            { id: 'stepper_rotor', pos: [4.8, 1.6], r: 2.2, layerIdx: 3 },
            { id: 'copper_coil', pos: [4.8, -4.6], r: 3.0, layerIdx: 3 },
            { id: 'pcb_ic', pos: [-3.1, 3.3], r: 4.5, layerIdx: 3 },
            { id: 'center_wheel', pos: [0, 0], r: 3.4, layerIdx: 2 },
            { id: 'coin_battery', pos: [-5.0, -4.4], r: 4.0, layerIdx: 1 },
            { id: 'crown_stem', pos: [-14.2, 0], r: 2.6, layerIdx: 1 },
          ]
        : s.activeCaliberId === 'cb_hc5'
          ? [
              { id: 'start_stop_lever', pos: [4.2, -3.2], r: 3.2, layerIdx: 3 },
              { id: 'reset_hammer', pos: [-1.5, 2.2], r: 3.6, layerIdx: 3 },
              { id: 'heart_cams', pos: [0, 0], r: 2.4, layerIdx: 3 },
              { id: 'copper_coil', pos: [6.0, -3.8], r: 2.6, layerIdx: 2 },
              { id: 'pcb_ic', pos: [-3.0, 5.2], r: 4.5, layerIdx: 2 },
              { id: 'coin_battery', pos: [-5.2, -5.2], r: 3.5, layerIdx: 1 },
            ]
          : s.activeCaliberId === 'cb_eg72'
            ? [
                { id: 'glide_wheel', pos: [2.8, 6.8], r: 2.5, layerIdx: 3 },
                { id: 'em_brake_coil', pos: [2.8, 8.6], r: 3.2, layerIdx: 3 },
                { id: 'pcb_ic', pos: [-2.0, 7.1], r: 2.4, layerIdx: 3 },
                { id: 'third_wheel', pos: [3.6, 1.8], r: 3.4, layerIdx: 2 },
                { id: 'center_wheel', pos: [0, 0], r: 4.5, layerIdx: 2 },
                { id: 'mainspring_barrel', pos: [-5.0, -5.0], r: 5.5, layerIdx: 1 },
              ]
            : s.activeCaliberId === 'cb_ot4'
              ? [
                  { id: 'balance_wheel', pos: [7.2, 0], r: 3.5, layerIdx: 5 },
                  { id: 'automatic_rotor', pos: [0, -7.2], r: 3.2, layerIdx: 5 },
                  { id: 'mainspring_barrel', pos: [-4.5, -4.5], r: 4.5, layerIdx: 1 },
                  { id: 'mainspring_barrel', pos: [4.5, -4.5], r: 4.5, layerIdx: 1 },
                ]
              : [
                  {
                    id: s.activeCaliberId === 'cb_288' ? 'blue_overcoil' : 'balance_wheel',
                    pos: CB216_LAYOUT.balance,
                    r: 4.8,
                    layerIdx: 5,
                  },
                  {
                    id: s.activeCaliberId === 'cb_252' ? 'dual_impulse_escapement' : 'escape_wheel',
                    pos: CB216_LAYOUT.escape,
                    r: 2.3,
                    layerIdx: 3,
                  },
                  { id: 'pallet_fork', pos: CB216_LAYOUT.pallet, r: 2.0, layerIdx: 3 },
                  ...(s.activeCaliberId === 'cb_288' || s.activeCaliberId === 'cb_252'
                    ? ([
                        { id: 'reversing_wheels', pos: [-1.4, -7.5], r: 2.6, layerIdx: 3 },
                      ] as HitTarget[])
                    : []),
                  { id: 'fourth_wheel', pos: CB216_LAYOUT.fourth, r: 3.9, layerIdx: 2 },
                  { id: 'third_wheel', pos: CB216_LAYOUT.third, r: 4.3, layerIdx: 2 },
                  { id: 'center_wheel', pos: CB216_LAYOUT.center, r: 5.2, layerIdx: 2 },
                  { id: 'mainspring_barrel', pos: CB216_LAYOUT.barrel, r: 6.2, layerIdx: 1 },
                  { id: 'crown_stem', pos: [-15.2, 0], r: 2.4, layerIdx: 1 },
                ]

    const hit = targets.find((t) => {
      const mz = (my - peelY(t.layerIdx)) / peelScaleY
      return Math.hypot(mx - t.pos[0], mz - t.pos[1]) <= t.r
    })
    if (hit) setSelectedPartId(hit.id)
  }

  return (
    <div className="relative h-full w-full select-none">
      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        className="h-full w-full cursor-pointer block"
      />
      <div className="pointer-events-none absolute bottom-14 right-3 z-10 rounded-full border border-[var(--wl-border)] bg-[var(--wl-surface)]/90 px-3 py-1 text-[11px] font-medium text-[var(--wl-text-muted)] backdrop-blur">
        2D Schematic Mode — {reason}
      </div>
    </div>
  )
}

/**
 * Maps any bottom subsystem focus button to its representative part in the active calibre
 * so clicking a focus button always updates the floating inspector card cleanly.
 */
function getSubsystemPartId(
  caliberId: LearnableCaliberId,
  subsystem: FocusSubsystem,
): string | null {
  switch (subsystem) {
    case 'overview':
    case 'dial':
      return null
    case 'power':
      return 'mainspring_barrel'
    case 'gears':
      return 'center_wheel'
    case 'escapement':
      return 'escape_wheel'
    case 'balance':
      return 'balance_wheel'
    case 'keyless':
      return 'crown_stem'
    case 'automatic':
      return caliberId === 'cb_33u' ? 'peripheral_rotor' : 'automatic_rotor'
    case 'power_cell':
      return 'coin_battery'
    case 'ic_crystal':
    case 'quartz_base':
      return 'pcb_ic'
    case 'coil_stator':
      return 'copper_coil'
    case 'pulse_train':
      return 'stepper_rotor'
    case 'chrono_deck':
      return 'start_stop_lever'
    case 'heart_cams':
      return 'heart_cams'
    case 'em_glide':
      return 'glide_wheel'
    default:
      return null
  }
}

function getValidPartIdsForCaliber(caliberId: LearnableCaliberId): Set<string> {
  switch (caliberId) {
    case 'cb_q10':
      return new Set([
        'crown_stem',
        'center_wheel',
        'third_wheel',
        'fourth_wheel',
        'stepper_rotor',
        'copper_coil',
        'pcb_ic',
        'quartz_canister',
        'coin_battery',
      ])
    case 'cb_hc5':
      return new Set([
        'crown_stem',
        'center_wheel',
        'third_wheel',
        'fourth_wheel',
        'copper_coil',
        'pcb_ic',
        'quartz_canister',
        'coin_battery',
        'heart_cams',
        'start_stop_lever',
        'reset_hammer',
      ])
    case 'cb_eg72':
      return new Set([
        'mainspring_barrel',
        'ratchet_wheel',
        'center_wheel',
        'third_wheel',
        'fourth_wheel',
        'crown_stem',
        'ruby_jewel',
        'glide_wheel',
        'em_brake_coil',
        'quartz_canister',
        'pcb_ic',
        'reserve_diff',
        'automatic_rotor',
      ])
    case 'cb_ot4':
      return new Set([
        'mainspring_barrel',
        'center_wheel',
        'fourth_wheel',
        'escape_wheel',
        'pallet_fork',
        'balance_wheel',
        'ruby_jewel',
        'automatic_rotor',
      ])
    case 'cb_252':
      return new Set([
        'mainspring_barrel',
        'ratchet_wheel',
        'center_wheel',
        'third_wheel',
        'fourth_wheel',
        'dual_impulse_escapement',
        'escape_wheel',
        'pallet_fork',
        'balance_wheel',
        'reversing_wheels',
        'automatic_rotor',
        'crown_stem',
        'ruby_jewel',
      ])
    case 'cb_288':
      return new Set([
        'mainspring_barrel',
        'ratchet_wheel',
        'center_wheel',
        'third_wheel',
        'fourth_wheel',
        'escape_wheel',
        'pallet_fork',
        'balance_wheel',
        'blue_overcoil',
        'reversing_wheels',
        'automatic_rotor',
        'crown_stem',
        'ruby_jewel',
      ])
    case 'cb_33u':
      return new Set([
        'mainspring_barrel',
        'ratchet_wheel',
        'center_wheel',
        'third_wheel',
        'fourth_wheel',
        'escape_wheel',
        'pallet_fork',
        'balance_wheel',
        'peripheral_rotor',
        'crown_stem',
        'ruby_jewel',
      ])
    default:
      return new Set([
        'mainspring_barrel',
        'ratchet_wheel',
        'center_wheel',
        'third_wheel',
        'fourth_wheel',
        'escape_wheel',
        'pallet_fork',
        'balance_wheel',
        'automatic_rotor',
        'crown_stem',
        'ruby_jewel',
      ])
  }
}

/**
 * Computes instantaneous RPM string for the selected part metadata card.
 */
function formatPartTelemetry(
  partId: string,
  pose: GearPose,
  beatRateVph: BeatRateVph,
  caliberId?: string,
): string {
  const isQuartz = caliberId === 'cb_q10'
  const isHybrid = caliberId === 'cb_hc5'
  const isEmGlide = caliberId === 'cb_eg72'

  switch (partId) {
    case 'mainspring_barrel':
      return `${pose.rpm.barrel.toFixed(4)} RPM · ${(pose.mainspringTension * 100).toFixed(0)}% wound`
    case 'ratchet_wheel':
      return `${(pose.mainspringTension * CB216_TRAIN_SPEC.usefulBarrelTurns).toFixed(2)} / ~6.8 turns wound`
    case 'center_wheel':
      return isQuartz
        ? `${pose.rpm.center.toFixed(3)} RPM · 1 Hz stepped train`
        : `${pose.rpm.center.toFixed(3)} RPM · 1 rev/hr`
    case 'third_wheel':
      return isQuartz
        ? `${pose.rpm.third.toFixed(3)} RPM · Quartz divider train`
        : `${pose.rpm.third.toFixed(3)} RPM · 8:1 step-up`
    case 'fourth_wheel':
      return isEmGlide
        ? `${pose.rpm.fourth.toFixed(2)} RPM · Continuous silent glide`
        : isQuartz
          ? `${pose.rpm.fourth.toFixed(2)} RPM · 1 Hz stepping impulse`
          : `${pose.rpm.fourth.toFixed(2)} RPM · 60:1 vs center`
    case 'escape_wheel':
      return `${pose.rpm.escape.toFixed(1)} RPM · ${pose.beatsPerSecond} bps`
    case 'dual_impulse_escapement':
      return `3-tier dual impulse · ${pose.beatsPerSecond} bps`
    case 'pallet_fork':
      return `±5.5° throw · ${pose.beatsPerSecond} impulses/s`
    case 'balance_wheel':
    case 'blue_overcoil':
      return `${beatRateVph.toLocaleString()} vph (${pose.frequencyHz} Hz) · ${pose.balanceAmplitudeDeg.toFixed(0)}° amp`
    case 'crown_stem':
      return isQuartz
        ? 'Pos 0 Run · Pos 1 Date · Pos 2 Hack'
        : isHybrid
          ? 'Pos 0 Run / Chrono · Pos 1 Date · Pos 2 Hack'
          : 'Pos 0 Wind · Pos 1 Date · Pos 2 Hack'
    case 'automatic_rotor':
    case 'peripheral_rotor':
      return caliberId === 'cb_ot4'
        ? 'CB-OT4 Orbital Diamond Satellite'
        : 'Click rotor in 3D or use Wind to charge'
    case 'copper_coil':
      return '0.014 mm enameled bobbin · 1 Hz / 5 bps pulse'
    case 'pcb_ic':
      return '15-stage binary divider (2¹⁵ = 32,768)'
    case 'quartz_canister':
      return '32,768 Hz vacuum tuning-fork crystal'
    case 'coin_battery':
      return caliberId === 'cb_hc5' ? '1.55V Ag₂O (~3 yr life)' : '1.55V SR920SW (~5 yr life)'
    case 'stepper_rotor':
      return '180° alternating flip every 1.000 s (1 Hz)'
    case 'heart_cams':
    case 'reset_hammer':
      return 'Instant <0.02 s mechanical snap-to-zero'
    case 'start_stop_lever':
      return '2h pusher tactile mechanical coupling'
    case 'glide_wheel':
      return `${pose.glideWheelRpm.toFixed(0)} RPM (8 rps) · 0 dB electromagnetic brake`
    case 'em_brake_coil':
      return '~25 nW induced power · zero battery'
    case 'reserve_diff':
      return 'Tracks ~72h mainspring torque diff'
    default:
      if (isQuartz) return '32,768 Hz → 1 Hz (1.55 V Ag₂O)'
      if (isHybrid) return '1 Hz Time · 5 bps Chrono'
      if (isEmGlide) return '8 rev/s (480 rpm) silent EM-Glide · 0 dB'
      return `${pose.frequencyHz} Hz / ${pose.beatsPerSecond} bps`
  }
}

export function MovementLab() {
  const [drawerOpen, setDrawerOpen] = useState(false)

  const windIntervalRef = useRef<number | null>(null)

  const activeCaliberId = useWatchStore((s) => s.activeCaliberId)
  const setActiveCaliber = useWatchStore((s) => s.setActiveCaliber)
  const theme = useWatchStore((s) => s.theme)
  const materialMode = useWatchStore((s) => s.materialMode)
  const handFinish = useWatchStore((s) => s.handFinish)
  const isPlaying = useWatchStore((s) => s.isPlaying)
  const speedMultiplier = useWatchStore((s) => s.speedMultiplier)
  const beatRateVph = useWatchStore((s) => s.beatRateVph)
  const crownPosition = useWatchStore((s) => s.crownPosition)
  const powerReservePct = useWatchStore((s) => s.powerReservePct)
  const manualCrownAngleRad = useWatchStore((s) => s.manualCrownAngleRad)
  const windingActivityUntilMs = useWatchStore((s) => s.windingActivityUntilMs)
  const explodeAmount = useWatchStore((s) => s.explodeAmount)
  const layerVisibility = useWatchStore((s) => s.layerVisibility)
  const focusSubsystem = useWatchStore((s) => s.focusSubsystem)
  const soundEnabled = useWatchStore((s) => s.soundEnabled)
  const selectedPartId = useWatchStore((s) => s.selectedPartId)
  const phase = useWatchStore((s) => s.phase)
  const lastBeatPolarity = useWatchStore((s) => s.lastBeatPolarity)
  const chronoRunning = useWatchStore((s) => s.chronoRunning)
  const chronoElapsedSeconds = useWatchStore((s) => s.chronoElapsedSeconds)
  const chronoResetAtMs = useWatchStore((s) => s.chronoResetAtMs)
  const assemblyInstalledCount = useWatchStore(
    (s) => s.assembly.installedPartIds.length,
  )
  const movementHealth = useWatchStore((s) => s.assembly.movementHealth)
  const regulationSaved = useWatchStore((s) => s.timegrapher.regulationSaved)

  const setMaterialMode = useWatchStore((s) => s.setMaterialMode)
  const setHandFinish = useWatchStore((s) => s.setHandFinish)
  const togglePlaying = useWatchStore((s) => s.togglePlaying)
  const setSpeedMultiplier = useWatchStore((s) => s.setSpeedMultiplier)
  const setBeatRateVph = useWatchStore((s) => s.setBeatRateVph)
  const setCrownPosition = useWatchStore((s) => s.setCrownPosition)
  const setManualCrownAngleRad = useWatchStore((s) => s.setManualCrownAngleRad)
  const windMainspring = useWatchStore((s) => s.windMainspring)
  const setExplodeAmount = useWatchStore((s) => s.setExplodeAmount)
  const toggleLayerVisibility = useWatchStore((s) => s.toggleLayerVisibility)
  const setFocusSubsystem = useWatchStore((s) => s.setFocusSubsystem)
  const toggleSound = useWatchStore((s) => s.toggleSound)
  const setSelectedPartId = useWatchStore((s) => s.setSelectedPartId)
  const triggerSingleBeat = useWatchStore((s) => s.triggerSingleBeat)
  const resetClockPose = useWatchStore((s) => s.resetClockPose)
  const toggleChrono = useWatchStore((s) => s.toggleChrono)
  const resetChrono = useWatchStore((s) => s.resetChrono)
  const guideDismissedWelcome = useWatchStore((s) => s.guideDismissedWelcome)
  const dismissGuideWelcome = useWatchStore((s) => s.dismissGuideWelcome)
  const openGuideLesson = useWatchStore((s) => s.openGuideLesson)
  const is2D = useIs2DFallback()
  const viewDim = is2D ? '2D' : '3D'
  const calStripRef = useRef<HTMLDivElement | null>(null)

  const activeCal = useMemo(() => findCaliber(activeCaliberId), [activeCaliberId])

  const livePose = useMemo(
    () =>
      computeGearPose({
        phase,
        powerReservePct,
        beatRateVph,
        crownPosition,
        isPlaying,
        speedMultiplier,
        manualCrownAngleRad,
        engineType: activeCal.engineType,
        chronoRunning,
        chronoElapsedSeconds,
        chronoResetAgeSec: chronoResetAtMs
          ? (Date.now() - chronoResetAtMs) / 1000
          : 99,
        amplitudeOverrideDeg:
          assemblyInstalledCount > 0 && activeCal.isMechanical
            ? movementHealth.simulatedAmplitudeDeg
            : undefined,
      }),
    [
      phase,
      powerReservePct,
      beatRateVph,
      crownPosition,
      isPlaying,
      speedMultiplier,
      manualCrownAngleRad,
      activeCal.engineType,
      activeCal.isMechanical,
      chronoRunning,
      chronoElapsedSeconds,
      chronoResetAtMs,
      assemblyInstalledCount,
      movementHealth.simulatedAmplitudeDeg,
    ],
  )

  const stopContinuousWind = () => {
    if (windIntervalRef.current !== null) {
      window.clearInterval(windIntervalRef.current)
      windIntervalRef.current = null
    }
  }

  const startContinuousWind = () => {
    windMainspring(4)
    stopContinuousWind()
    windIntervalRef.current = window.setInterval(() => {
      useWatchStore.getState().windMainspring(3.2)
    }, 110)
  }

  useEffect(() => stopContinuousWind, [])

  const validPartIds = useMemo(
    () => getValidPartIdsForCaliber(activeCaliberId),
    [activeCaliberId],
  )

  useEffect(() => {
    if (selectedPartId && !validPartIds.has(selectedPartId)) {
      setSelectedPartId(null)
    }
  }, [selectedPartId, validPartIds, setSelectedPartId])

  const activeSubsystemTabs = useMemo(
    () => getSubsystemTabsForCaliber(activeCaliberId),
    [activeCaliberId],
  )

  useEffect(() => {
    if (!activeSubsystemTabs.some((t) => t.id === focusSubsystem)) {
      setFocusSubsystem('overview')
    }
  }, [activeSubsystemTabs, focusSubsystem, setFocusSubsystem])

  const selectedMeta =
    selectedPartId && validPartIds.has(selectedPartId)
      ? MOVEMENT_PARTS_CATALOG[selectedPartId] ?? null
      : null

  const stepOneQuartzSecond = () => {
    const s = useWatchStore.getState()
    if (s.soundEnabled) {
      tickAudioEngine.unlock()
      tickAudioEngine.triggerQuartzTick(true)
    }
    const nextSec = Math.floor(s.phase) + 1
    useWatchStore.setState({
      isPlaying: false,
      phase: nextSec,
      beatCount: nextSec,
    })
  }

  const chronoMins = Math.floor(chronoElapsedSeconds / 60)
  const chronoSecs = Math.floor(chronoElapsedSeconds % 60)
  const chronoFifths = Math.floor((chronoElapsedSeconds * 5) % 5) * 2

  const hoursRemaining = ((powerReservePct / 100) * activeCal.powerReserveHours).toFixed(1)
  const audioSilencedReason = !soundEnabled
    ? null
    : crownPosition === 2
      ? 'Muted: Crown Hacked'
      : powerReservePct <= 0
        ? 'Muted: Reserve Empty'
        : !isPlaying
          ? 'Paused (Click Tick/Tock)'
          : speedMultiplier < 0.25
            ? 'Slow-Mo <0.25x (Tick/Tock active)'
            : speedMultiplier > 8
              ? 'Time-Lapse 60x'
              : null

  const controlsBody = (
    <div className="space-y-4 text-xs">
      {/* Caliber Signature Tech Highlight */}
      <section
        className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3 space-y-1.5"
        style={{ borderLeftWidth: 3, borderLeftColor: activeCal.accentHex }}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-[var(--wl-text)]">
            {activeCal.name}
          </span>
          <span className="rounded bg-[var(--wl-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--wl-accent-text)]">
            {activeCal.specName}
          </span>
        </div>
        <p className="text-[11px] font-medium text-[var(--wl-accent-tech)]">
          {activeCal.architectureLabel} · {formatJewels(activeCal.jewels)} · {activeCal.reserveLabel}
        </p>
        <p className="text-[11px] leading-relaxed text-[var(--wl-text-muted)]">
          {activeCal.signatureTech}
        </p>
      </section>

      {/* Playback & Audio */}
      <section className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-[10px] text-[var(--wl-text-muted)]">
            Playback & Impulse
            {activeCal.engineType === 'mechanical' && <InfoTip termId="escapement" />}
          </span>
          <button
            type="button"
            onClick={toggleSound}
            aria-label="Toggle mechanical tick audio"
            className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium transition ${
              soundEnabled
                ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/15 text-[var(--wl-accent-text)]'
                : 'border-[var(--wl-border)] text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]'
            }`}
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            {soundEnabled ? 'Sound On' : 'Muted'}
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <button
            type="button"
            onClick={togglePlaying}
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[var(--wl-accent)] px-2.5 py-1.5 font-semibold text-[#121417] transition hover:brightness-105"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>
          {activeCal.engineType === 'quartz' || activeCal.engineType === 'meca_quartz' ? (
            <button
              type="button"
              onClick={stepOneQuartzSecond}
              disabled={crownPosition === 2}
              className="col-span-2 rounded-md border border-[var(--wl-accent-tech)] bg-[var(--wl-accent-tech)]/15 px-2 py-1.5 font-semibold text-[var(--wl-accent-tech)] transition hover:brightness-110 disabled:opacity-40"
            >
              Step +1 Sec (1 Hz Stepper Pulse)
            </button>
          ) : activeCal.engineType === 'spring_drive' ? (
            <div className="col-span-2 flex items-center justify-center rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface)] px-2 py-1.5 text-[10px] font-medium text-[var(--wl-accent-tech)]">
              0 dB Continuous Glide (Zero Tick)
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => triggerSingleBeat('tick')}
                disabled={crownPosition === 2 || powerReservePct <= 0}
                className={`rounded-md border px-2 py-1.5 font-medium transition disabled:opacity-40 ${
                  lastBeatPolarity === 'tick' && !isPlaying
                    ? 'border-[var(--wl-accent-tech)] bg-[var(--wl-accent-tech)]/15 text-[var(--wl-accent-tech)]'
                    : 'border-[var(--wl-border)] text-[var(--wl-text)] hover:border-[var(--wl-accent-tech)]'
                }`}
              >
                Tick
              </button>
              <button
                type="button"
                onClick={() => triggerSingleBeat('tock')}
                disabled={crownPosition === 2 || powerReservePct <= 0}
                className={`rounded-md border px-2 py-1.5 font-medium transition disabled:opacity-40 ${
                  lastBeatPolarity === 'tock' && !isPlaying
                    ? 'border-[var(--wl-accent-tech)] bg-[var(--wl-accent-tech)]/15 text-[var(--wl-accent-tech)]'
                    : 'border-[var(--wl-border)] text-[var(--wl-text)] hover:border-[var(--wl-accent-tech)]'
                }`}
              >
                Tock
              </button>
            </>
          )}
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between text-[11px]">
            <span className="text-[var(--wl-text-muted)]">Time Scale</span>
            <span className="font-mono font-semibold text-[var(--wl-text)]">
              {speedMultiplier >= 30 ? '60× Lapse' : `${speedMultiplier.toFixed(2)}×`}
            </span>
          </div>
          <input
            type="range"
            min={0.02}
            max={1}
            step={0.01}
            value={Math.min(1, speedMultiplier)}
            onChange={(ev) => setSpeedMultiplier(parseFloat(ev.target.value))}
            className="w-full accent-[var(--wl-accent)]"
          />
          <div className="mt-1.5 grid grid-cols-4 gap-1">
            {[0.05, 0.25, 1, 60].map((presetSpeed) => (
              <button
                key={presetSpeed}
                type="button"
                onClick={() => setSpeedMultiplier(presetSpeed)}
                className={`rounded border py-0.5 font-mono text-[10px] transition ${
                  Math.abs(speedMultiplier - presetSpeed) < 0.01
                    ? 'border-[var(--wl-accent-tech)] bg-[var(--wl-accent-tech)]/15 text-[var(--wl-accent-tech)]'
                    : 'border-[var(--wl-border)] text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]'
                }`}
              >
                {presetSpeed === 60 ? '60×' : `${presetSpeed}×`}
              </button>
            ))}
          </div>
        </div>

        {audioSilencedReason && (
          <p className="text-[10px] text-[var(--wl-text-muted)]">{audioSilencedReason}</p>
        )}
      </section>

      {/* Caliber-Adaptive Architecture Control Card */}
      {activeCal.engineType === 'quartz' && (
        <section className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-[10px] text-[var(--wl-text-muted)]">
              Quartz Divider & Cell (~5 yr)
              <InfoTip termId="quartz_crystal" />
            </span>
            <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-400">
              1.55V · ~5 yr
            </span>
          </div>
          <div className="rounded border border-[var(--wl-border)] bg-[var(--wl-surface)] p-2 font-mono text-[10px] text-[var(--wl-text)] flex items-center justify-between">
            <span>32,768 Hz Crystal</span>
            <span className="text-[var(--wl-accent-text)]">÷2¹⁵</span>
            <span className="text-[var(--wl-accent-tech)]">1 Hz Stepper Pulse</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--wl-border)]">
            <div
              className="h-full bg-amber-400 transition-all duration-75"
              style={{ width: `${Math.round(livePose.quartzPulseWave * 100)}%` }}
            />
          </div>
        </section>
      )}

      {activeCal.engineType === 'meca_quartz' && (
        <section className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold uppercase tracking-wider text-[10px] text-[var(--wl-text-muted)]">
              Hybrid Mechanical Chrono Deck
            </span>
            <span className="font-mono text-[11px] font-semibold text-[var(--wl-accent-tech)]">
              {String(chronoMins).padStart(2, '0')}:{String(chronoSecs).padStart(2, '0')}.{chronoFifths}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={toggleChrono}
              className={`rounded-md border px-2 py-1.5 text-[11px] font-semibold transition ${
                chronoRunning
                  ? 'border-emerald-500 bg-emerald-500/20 text-emerald-400'
                  : 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/15 text-[var(--wl-accent-text)]'
              }`}
            >
              2h: {chronoRunning ? 'Stop Chrono' : 'Start Chrono'}
            </button>
            <button
              type="button"
              onClick={resetChrono}
              className="rounded-md border border-[#F06449]/60 bg-[#F06449]/15 px-2 py-1.5 text-[11px] font-semibold text-[#F06449] transition hover:bg-[#F06449]/25"
            >
              4h: Reset (&lt;0.02s)
            </button>
          </div>
          <div className="flex items-center justify-between text-[10px] text-[var(--wl-text-muted)]">
            <span>1 Hz Time + 5 bps Chrono</span>
            <span className="font-mono text-emerald-400">SR936SW (~3 yr)</span>
          </div>
        </section>
      )}

      {activeCal.engineType === 'spring_drive' && (
        <section className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-[10px] text-[var(--wl-text-muted)]">
              Triple-Mode EM Regulator
              <InfoTip termId="em_glide" />
            </span>
            <span className="rounded bg-sky-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-sky-400">
              0 dB SILENT
            </span>
          </div>
          <div className="space-y-1 text-[10px]">
            <div className="flex justify-between">
              <span className="text-[var(--wl-text-muted)]">1. 72h Mechanical Torque</span>
              <span className="font-mono text-[var(--wl-text)]">{powerReservePct.toFixed(0)}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--wl-text-muted)]">2. Induced Stator Power</span>
              <span className="font-mono text-amber-400">~25 nW (No Battery)</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--wl-text-muted)]">3. Magnetic Brake Glide</span>
              <span className="font-mono text-[var(--wl-accent-tech)]">
                {livePose.glideWheelRpm.toFixed(0)} RPM (8 rps)
              </span>
            </div>
          </div>
        </section>
      )}

      {/* Crown & Mainspring Power */}
      <section className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="font-semibold uppercase tracking-wider text-[10px] text-[var(--wl-text-muted)]">
            {activeCal.engineType === 'quartz' || activeCal.engineType === 'meca_quartz'
              ? 'Battery & Setting Crown'
              : 'Mainspring & Crown'}
          </span>
          <span className="font-mono text-[11px] font-medium text-[var(--wl-text)]">
            {activeCal.engineType === 'quartz' || activeCal.engineType === 'meca_quartz'
              ? activeCal.reserveLabel
              : `~${hoursRemaining} / ~${activeCal.powerReserveHours} hrs`}
          </span>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--wl-border)]">
          <div
            className="h-full transition-all duration-150"
            style={{
              width: `${powerReservePct}%`,
              backgroundColor:
                powerReservePct > 25 ? 'var(--wl-accent)' : '#E75B55',
            }}
          />
        </div>

        <div className="flex items-center gap-2">
          {activeCal.engineType !== 'quartz' && activeCal.engineType !== 'meca_quartz' && (
            <button
              type="button"
              disabled={crownPosition !== 0}
              onMouseDown={startContinuousWind}
              onMouseUp={stopContinuousWind}
              onMouseLeave={stopContinuousWind}
              onTouchStart={startContinuousWind}
              onTouchEnd={stopContinuousWind}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-md border border-[var(--wl-accent)]/60 bg-[var(--wl-accent)]/15 px-2.5 py-1.5 font-medium text-[var(--wl-accent-text)] transition hover:bg-[var(--wl-accent)]/25 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Wrench className="h-3.5 w-3.5" />
              Wind Mainspring
            </button>
          )}
          <button
            type="button"
            onClick={resetClockPose}
            title="Reset 10:10:32 hero pose"
            className={`rounded-md border border-[var(--wl-border)] p-1.5 text-[var(--wl-text-muted)] hover:text-[var(--wl-text)] ${
              activeCal.engineType === 'quartz' || activeCal.engineType === 'meca_quartz'
                ? 'flex-1 text-center text-[11px] font-medium'
                : ''
            }`}
          >
            <RotateCcw className="inline h-3.5 w-3.5 mr-1" />
            {(activeCal.engineType === 'quartz' || activeCal.engineType === 'meca_quartz') &&
              'Reset 10:10:32'}
          </button>
        </div>

        {/* 3-Position Crown Switch */}
        <div>
          <span className="mb-1 inline-flex items-center gap-1 text-[10px] text-[var(--wl-text-muted)]">
            Crown Position (Keyless Clutch · Pos 2 Hack)
            <InfoTip termId="hack" />
          </span>
          <div className="grid grid-cols-3 gap-1">
            {(
              [
                [
                  0,
                  activeCal.engineType === 'quartz'
                    ? '0 · Run'
                    : activeCal.engineType === 'meca_quartz'
                      ? '0 · Run / Chrono'
                      : '0 · Wind / Run',
                ],
                [1, '1 · Date'],
                [2, '2 · Hack'],
              ] as const
            ).map(([pos, label]) => (
              <button
                key={pos}
                type="button"
                onClick={() => setCrownPosition(pos)}
                className={`rounded-md border py-1 text-[11px] font-medium transition ${
                  crownPosition === pos
                    ? 'border-[var(--wl-accent-tech)] bg-[var(--wl-accent-tech)]/15 text-[var(--wl-accent-tech)]'
                    : 'border-[var(--wl-border)] text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {crownPosition === 1 && (
          <p className="rounded border border-[var(--wl-border)] bg-[var(--wl-surface)] px-2 py-1 text-[10px] text-[var(--wl-text-muted)]">
            Position 1 engaged: Quick-set date wheel plane (movement remains running).
          </p>
        )}

        {crownPosition === 2 && (
          <div className="space-y-1 rounded border border-[var(--wl-accent-tech)]/40 bg-[var(--wl-accent-tech)]/10 p-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-[var(--wl-accent-tech)]">
                Rotate Crown (Set Hands)
              </span>
              <span className="font-mono text-[10px] text-[var(--wl-text-muted)]">
                Hacked
              </span>
            </div>
            <input
              type="range"
              min={-Math.PI * 6}
              max={Math.PI * 6}
              step={0.05}
              value={manualCrownAngleRad}
              onChange={(ev) => setManualCrownAngleRad(parseFloat(ev.target.value))}
              className="w-full accent-[var(--wl-accent-tech)]"
            />
          </div>
        )}
      </section>

      {/* Cutaway & Layers */}
      <section className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-[10px] text-[var(--wl-text-muted)]">
            <Layers className="h-3 w-3" /> Cutaway & Layers
          </span>
          <span className="font-mono text-[11px] font-medium text-[var(--wl-text)]">
            {Math.round(explodeAmount * 100)}%
          </span>
        </div>

        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={explodeAmount}
          onChange={(ev) => setExplodeAmount(parseFloat(ev.target.value))}
          className="w-full accent-[var(--wl-accent)]"
        />

        <div className="grid grid-cols-2 gap-1.5">
          {(
            [
              ...(activeCal.windingType === 'automatic'
                ? ([['rotor', 'Auto Rotor']] as Array<[keyof LayerVisibility, string]>)
                : []),
              ['bridges', 'Bridges'],
              ['mainplate', 'Mainplate'],
              ['hands', 'Dial Hands'],
            ] as Array<[keyof LayerVisibility, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => toggleLayerVisibility(key)}
              className={`inline-flex items-center justify-between rounded-md border px-2 py-1 text-[11px] transition ${
                layerVisibility[key]
                  ? 'border-[var(--wl-accent)]/60 bg-[var(--wl-accent)]/10 text-[var(--wl-text)]'
                  : 'border-[var(--wl-border)] text-[var(--wl-text-muted)] opacity-65'
              }`}
            >
              <span>{label}</span>
              <Eye className="h-3 w-3" />
            </button>
          ))}
        </div>
      </section>

      {/* Material & Beat-Rate Comparison */}
      <section className="rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-3 space-y-2.5">
        <span className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider text-[10px] text-[var(--wl-text-muted)]">
          <Sparkles className="h-3 w-3" /> Visual & Beat Rate
          <InfoTip termId="vph" />
        </span>

        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => setMaterialMode('educational')}
            className={`wl-tab-pill rounded-md border py-1.5 text-[11px] font-medium ${
              materialMode === 'educational'
                ? 'border-[var(--wl-accent-text)] bg-[var(--wl-accent)]/18 text-[var(--wl-accent-text)] font-semibold'
                : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
            }`}
          >
            Educational Colours
          </button>
          <button
            type="button"
            onClick={() => setMaterialMode('realistic')}
            className={`wl-tab-pill rounded-md border py-1.5 text-[11px] font-medium ${
              materialMode === 'realistic'
                ? 'border-[var(--wl-accent-text)] bg-[var(--wl-accent)]/18 text-[var(--wl-accent-text)] font-semibold'
                : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
            }`}
          >
            Realistic PBR
          </button>
        </div>

        {activeCal.engineType === 'mechanical' ? (
          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={() => setBeatRateVph(21600)}
              className={`rounded-md border py-1.5 text-[10px] font-medium transition ${
                beatRateVph === 21600
                  ? 'border-[var(--wl-accent-tech)] bg-[var(--wl-accent-tech)]/15 text-[var(--wl-accent-tech)]'
                  : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
              }`}
            >
              21.6k (3Hz)
            </button>
            <button
              type="button"
              onClick={() => setBeatRateVph(25200)}
              className={`rounded-md border py-1.5 text-[10px] font-medium transition ${
                beatRateVph === 25200
                  ? 'border-[var(--wl-accent-tech)] bg-[var(--wl-accent-tech)]/15 text-[var(--wl-accent-tech)]'
                  : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
              }`}
            >
              25.2k (3.5Hz)
            </button>
            <button
              type="button"
              onClick={() => setBeatRateVph(28800)}
              className={`rounded-md border py-1.5 text-[10px] font-medium transition ${
                beatRateVph === 28800
                  ? 'border-[var(--wl-accent-tech)] bg-[var(--wl-accent-tech)]/15 text-[var(--wl-accent-tech)]'
                  : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
              }`}
            >
              28.8k (4Hz)
            </button>
          </div>
        ) : (
          <div className="rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface)] px-2.5 py-1.5 font-mono text-[10px] text-[var(--wl-accent-tech)]">
            {activeCal.engineType === 'spring_drive'
              ? 'Frequency: 32,768 Hz Triple-Mode EM · 8 rps Glide (0 dB Silent)'
              : activeCal.engineType === 'meca_quartz'
                ? 'Frequency: 32,768 Hz → 1 Hz Time + 5 bps Chrono'
                : 'Frequency: 32,768 Hz → 1 Hz Stepper Rotor'}
          </div>
        )}

        <div>
          <span className="mb-1 block text-[10px] text-[var(--wl-text-muted)]">
            Dial Hand Finish
          </span>
          <div className="grid grid-cols-2 gap-1">
            {HAND_FINISH_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setHandFinish(opt.id)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10px] font-medium transition ${
                  handFinish === opt.id
                    ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/15 text-[var(--wl-text)]'
                    : 'border-[var(--wl-border)] text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]'
                }`}
              >
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/20"
                  style={{
                    background: `linear-gradient(135deg, ${opt.colors.hourMinuteBody} 55%, ${opt.colors.secondsTip} 55%)`,
                  }}
                />
                <span className="truncate">{opt.label}</span>
              </button>
            ))}
          </div>
        </div>
      </section>
    </div>
  )

  const handleSubsystemFocusClick = (subId: FocusSubsystem) => {
    setFocusSubsystem(subId)
    if (subId === 'overview') return
    if (subId === 'dial') {
      setSelectedPartId(null)
      return
    }
    const mappedPart = getSubsystemPartId(activeCaliberId, subId)
    if (mappedPart && validPartIds.has(mappedPart)) {
      setSelectedPartId(mappedPart)
    } else {
      setSelectedPartId(null)
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col lg:flex-row">
      {/* Left Viewport Column */}
      <div className="flex flex-1 min-w-0 min-h-0 flex-col">
        {!guideDismissedWelcome && (
          <div className="wl-pop-in flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--wl-accent-tech)]/35 bg-[var(--wl-surface)] px-3 py-1.5 text-[11px]">
            <span className="text-[var(--wl-text)]">
              New to watchmaking or custom builds? Start the guided handbook →
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openGuideLesson('wm_four_systems')}
                className="rounded-full bg-[var(--wl-accent)] px-2.5 py-0.5 text-[10.5px] font-bold text-[#121417] hover:brightness-105"
              >
                Open Guide
              </button>
              <button
                type="button"
                onClick={dismissGuideWelcome}
                aria-label="Dismiss beginner handbook banner"
                className="rounded p-0.5 text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
              >
                <X className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            </div>
          </div>
        )}

        {/* Main Interactive Movement Canvas Area */}
        <div className="relative flex-1 min-h-[38svh] lg:min-h-[340px] overflow-hidden bg-[var(--wl-bg)]">
          <WebGLViewportGuard
            cameraPosition={[0, 27, 21]}
            fov={38}
            isAnimating={
              (isPlaying && crownPosition !== 2 && (activeCal.engineType === 'quartz' || activeCal.engineType === 'meca_quartz' || powerReservePct > 0)) ||
              chronoRunning ||
              Date.now() < windingActivityUntilMs
            }
            invalidateToken={`${activeCaliberId}-${materialMode}-${handFinish}-${explodeAmount}-${focusSubsystem}-${selectedPartId}-${theme}-${phase.toFixed(4)}-${JSON.stringify(layerVisibility)}`}
            onPointerMissed={() => setSelectedPartId(null)}
            renderFallback={(reason) => <MovementSchematic2D reason={reason} />}
          >
            <MovementCutawayScene />
          </WebGLViewportGuard>

          {/* Top-Left Calibre Switcher & Live Spec Pill */}
          <div className="pointer-events-auto absolute top-3 left-3 right-3 z-10 flex flex-col gap-1.5">
            <div className="relative flex max-w-full items-center gap-1 self-start rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)]/92 p-1 shadow-md backdrop-blur">
              <button
                type="button"
                aria-label="Scroll calibres left"
                onClick={() => calStripRef.current?.scrollBy({ left: -180, behavior: 'smooth' })}
                className="hidden sm:inline-flex shrink-0 items-center justify-center rounded-md px-1 py-1 text-xs font-bold text-[var(--wl-text-muted)] hover:bg-[var(--wl-surface-alt)] hover:text-[var(--wl-text)]"
              >
                ‹
              </button>
              <div
                ref={calStripRef}
                className="no-scrollbar flex max-w-full items-center gap-1 overflow-x-auto pr-4"
              >
                {SHOWCASE_CALIBERS.map((cal) => {
                  const active = cal.id === activeCaliberId
                  return (
                    <button
                      key={cal.id}
                      type="button"
                      onClick={(ev) => {
                        ev.currentTarget.blur()
                        setActiveCaliber(cal.id)
                      }}
                      className={`wl-tab-pill inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1 text-[11px] font-medium ${
                        active
                          ? 'bg-[var(--wl-accent)] text-[#111317] font-semibold'
                          : 'text-[var(--wl-text-muted)] hover:bg-[var(--wl-surface-alt)] hover:text-[var(--wl-text)]'
                      }`}
                    >
                      <span>{cal.shortName}</span>
                      <span
                        className={`rounded px-1 py-0.2 font-mono text-[8.5px] uppercase tracking-wider ${
                          active
                            ? 'bg-[#111317]/15 text-[#111317]'
                            : cal.categoryTag === 'QUARTZ'
                              ? theme === 'dark'
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : 'bg-emerald-500/15 text-emerald-800'
                              : cal.categoryTag === 'HYBRID'
                                ? theme === 'dark'
                                  ? 'bg-sky-500/15 text-sky-400'
                                  : 'bg-sky-500/15 text-sky-800'
                                : 'bg-[var(--wl-surface-alt)] text-[var(--wl-text-muted)]'
                        }`}
                      >
                        {cal.categoryTag}
                      </span>
                    </button>
                  )
                })}
              </div>
              <button
                type="button"
                aria-label="Scroll calibres right"
                onClick={() => calStripRef.current?.scrollBy({ left: 180, behavior: 'smooth' })}
                className="hidden sm:inline-flex shrink-0 items-center justify-center rounded-md px-1 py-1 text-xs font-bold text-[var(--wl-text-muted)] hover:bg-[var(--wl-surface-alt)] hover:text-[var(--wl-text)]"
              >
                ›
              </button>
            </div>

            <div
              title={`${activeCal.name} (Ø ${activeCal.diameterMm ?? 27.4} × H ${activeCal.heightMm} mm, ${activeCal.jewels} jewels); gear ratios & positional curves are representative horological models (~).`}
              className="flex flex-wrap items-center gap-2 self-start rounded-full border border-[var(--wl-border)] bg-[var(--wl-surface)]/90 px-3 py-1 text-[11px] backdrop-blur"
            >
              <span className="font-semibold text-[var(--wl-accent-text)]">
                {activeCal.shortName}
              </span>
              <span className="text-[var(--wl-text-muted)]">·</span>
              <span className="font-mono text-[var(--wl-text)]">
                Ø {activeCal.diameterMm?.toFixed(1) ?? '27.4'} mm × H {activeCal.heightMm.toFixed(2)} mm
              </span>
              <span className="hidden sm:inline text-[var(--wl-text-muted)]">·</span>
              <span className="hidden sm:inline text-[var(--wl-text)]">
                {formatJewels(activeCal.jewels)}
              </span>
              <span className="text-[var(--wl-text-muted)]">·</span>
              <span className="inline-flex items-center gap-1 font-mono text-[var(--wl-accent-tech)]">
                <span>
                  {activeCal.engineType === 'quartz'
                    ? '32,768 Hz → 1 Hz'
                    : activeCal.engineType === 'meca_quartz'
                      ? '1 Hz Time + 5 bps Chrono'
                      : activeCal.engineType === 'spring_drive'
                        ? '8 rps Glide (0 dB Silent)'
                        : `${livePose.frequencyHz} Hz / ${livePose.beatsPerSecond} bps`}
                </span>
                {(activeCal.isMechanical || activeCal.engineType === 'meca_quartz') && (
                  <InfoTip termId="bps" />
                )}
              </span>
              <span className="hidden md:inline text-[var(--wl-text-muted)]">·</span>
              <span className="hidden md:inline font-mono text-[var(--wl-text-muted)]">
                {activeCal.reserveLabel}
              </span>
              {(assemblyInstalledCount > 0 || regulationSaved) && activeCal.isMechanical && (
                <>
                  <span className="text-[var(--wl-text-muted)]">·</span>
                  <span className="font-mono text-[var(--wl-accent-text)]">
                    {regulationSaved ? 'Reg' : 'Bench'} {movementHealth.simulatedAmplitudeDeg}° /{' '}
                    {movementHealth.simulatedRateSecPerDay >= 0 ? '+' : ''}
                    {movementHealth.simulatedRateSecPerDay} s/d ·{' '}
                    {movementHealth.simulatedBeatErrorMs.toFixed(1)} ms
                  </span>
                </>
              )}
              <span className="inline-flex items-center gap-1 rounded bg-[var(--wl-surface-alt)] px-1.5 py-0.5 text-[10px] text-[var(--wl-text-muted)]">
                <Info className="h-2.5 w-2.5" />
                Rep. model (~)
              </span>
            </div>
          </div>

          {/* Bottom-Center Calibre-Aware Subsystem Focus Bar */}
          <div className="no-scrollbar pointer-events-auto absolute bottom-3 left-1/2 flex max-w-[95%] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-full border border-[var(--wl-border)] bg-[var(--wl-surface)]/92 p-1 pr-3 shadow-lg backdrop-blur">
            {activeSubsystemTabs.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={(ev) => {
                  ev.currentTarget.blur()
                  handleSubsystemFocusClick(preset.id)
                }}
                className={`wl-tab-pill whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium ${
                  focusSubsystem === preset.id
                    ? 'bg-[var(--wl-accent)] text-[#111317] font-semibold'
                    : 'text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

        {/* Selected Part Inspector Callout Card */}
        {selectedMeta && (
          <div className="wl-pop-in pointer-events-auto absolute bottom-14 left-3 z-10 w-[290px] max-w-[calc(100%-1.5rem)] rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface)]/95 p-3 shadow-xl backdrop-blur">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: selectedMeta.colorHex }}
                />
                <div>
                  <h3 className="text-xs font-semibold text-[var(--wl-text)]">
                    {selectedMeta.name}
                  </h3>
                  <p className="text-[10px] text-[var(--wl-text-muted)]">
                    {selectedMeta.subsystem} · {selectedMeta.toothCountLabel}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPartId(null)}
                className="rounded p-0.5 text-[var(--wl-text-muted)] hover:bg-[var(--wl-surface-alt)] hover:text-[var(--wl-text)]"
                aria-label="Close part inspector"
              >
                <X className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-[var(--wl-text-muted)]">
              {selectedMeta.role}
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 border-t border-[var(--wl-border)] pt-1.5 font-mono text-[10px] text-[var(--wl-accent-tech)]">
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap">
                <Gauge className="h-3 w-3 shrink-0" />
                Live Telemetry
              </span>
              <span className="whitespace-nowrap">
                {formatPartTelemetry(selectedMeta.id, livePose, beatRateVph, activeCaliberId)}
              </span>
            </div>
          </div>
        )}
        </div>
      </div>

      {/* Desktop Workbench Sidebar */}
      <aside className="hidden lg:flex lg:w-[340px] xl:w-[360px] shrink-0 flex-col border-l border-[var(--wl-border)] bg-[var(--wl-surface)] overflow-y-auto p-3.5 pb-6">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[var(--wl-text)]">
              Movement Workbench
            </h2>
            <p className="text-[11px] text-[var(--wl-text-muted)]">
              Click any {viewDim} part to inspect ratios &amp; live speed
            </p>
          </div>
          <span className="rounded bg-[var(--wl-surface-alt)] px-2 py-0.5 font-mono text-[10px] font-semibold text-[var(--wl-accent-text)]">
            STUDIO
          </span>
        </div>
        {controlsBody}
      </aside>

      {/* Mobile Collapsible Bottom Drawer (< lg) */}
      <div className="wl-safe-bottom lg:hidden border-t border-[var(--wl-border)] bg-[var(--wl-surface)]">
        <div className="flex items-center justify-between gap-2 px-3 py-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={togglePlaying}
              className="wl-tap-target inline-flex items-center gap-1 rounded-md bg-[var(--wl-accent)] px-3 py-1.5 text-xs font-semibold text-[#121417]"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {isPlaying ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              onClick={() => triggerSingleBeat()}
              disabled={crownPosition === 2 || powerReservePct <= 0}
              className="wl-tap-target rounded-md border border-[var(--wl-border)] px-2.5 py-1.5 text-xs text-[var(--wl-text)] disabled:opacity-40"
            >
              Step
            </button>
            <button
              type="button"
              onClick={toggleSound}
              className={`wl-tap-target rounded-md border p-2 ${
                soundEnabled
                  ? 'border-[var(--wl-accent)] text-[var(--wl-accent-text)]'
                  : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
              }`}
              aria-label="Toggle sound"
            >
              {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setDrawerOpen((v) => !v)}
            className="wl-tap-target inline-flex items-center gap-1 rounded-md border border-[var(--wl-border)] px-3 py-1.5 text-xs font-medium text-[var(--wl-text)]"
          >
            Controls
            {drawerOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          </button>
        </div>

        {drawerOpen && (
          <div className="wl-pop-in wl-scroll-pane max-h-[44svh] overflow-y-auto border-t border-[var(--wl-border)] p-3 pb-6">
            {controlsBody}
          </div>
        )}
      </div>
    </div>
  )
}

export default MovementLab
