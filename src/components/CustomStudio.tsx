/**
 * CalibreBench — Design Mode: Custom Watch Studio, Fit Engine & 3D Signature Dial.
 *
 * Implements:
 * - Round (36 mm Dress / 40 mm Diver-Field) & Rectangular Brancard (25.5x33.7 / 28x38 mm) cases
 * - Live offscreen 1024x1024 CanvasTexture dial & PNG signature compositor with foil tints & arc text
 * - Deterministic fit validation (COMPATIBILITY_RULES.md) with 3D collision wireframe visualizer
 * - Exhibition Caseback flip revealing the live-ticking CB-216 movement + Open-Heart 6 o'clock window
 * - Lume Night-Check, USD/INR cost toggle, Review & Export (JSON BOM + PNG snapshot), and 2D fallback
 */

import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
} from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Instance, Instances, Lightformer, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  EyeOff,
  FlipHorizontal2,
  Image as ImageIcon,
  Layers,
  Lock,
  Moon,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
  Workflow,
  X,
  XCircle,
} from 'lucide-react'
import {
  findCaliber,
  type LearnableCaliberId,
} from '../data/calibers'
import {
  BEZEL_CATALOG,
  CASE_CATALOG,
  CASE_FINISH_OPTIONS,
  CHAPTER_RING_CATALOG,
  DESIGN_PRESETS,
  DIAL_CATALOG,
  DIAL_SIZE_PROFILES,
  findBezel,
  findCase,
  findCaseFinish,
  findChapterRing,
  findDial,
  findDialSize,
  findHandShape,
  findMovement,
  findStrap,
  HAND_SHAPE_CATALOG,
  MOVEMENT_CATALOG,
  STRAP_CATALOG,
  type BezelCatalogId,
  type CaseCatalogId,
  type ChapterRingId,
  type DialFinishId,
  type DialIndexStyle,
  type DialSizeProfileId,
  type HandPostSpecId,
  type HandShapeId,
  type MovementCatalogId,
  type StrapCatalogId,
} from '../data/partsCatalog'
import {
  evaluateDesignCompatibility,
  type CompatibilityReport,
  type DesignStepId,
} from '../engine/compatibility'
import {
  DialTexturePool,
  drawDialToCanvas,
  type DialRenderParams,
  type DialTextFont,
  type LogoFoilTint,
} from '../engine/dialCompositor'
import {
  computeGearPose,
  type BeatRateVph,
} from '../engine/kinematics'
import { useWatchStore } from '../store/watchStore'
import { DedicatedMovement3D } from './movements'
import {
  createHandLumeGeometry,
  createSecondsTipGeometry,
  createSpiralSpringGeometry,
  createWatchHandGeometry,
  disposeGeometries,
  getHandStyleColors,
  HAND_FINISH_OPTIONS,
} from './gearGeometry'
import {
  SapphireExhibitionGlass,
  WorkbenchGrounding,
} from './MovementParts3D'
import { CaseCrossSectionSVG } from './CaseCrossSectionSVG'
import { InfoTip } from './InfoTip'
import { useIs2DFallback, WebGLViewportGuard } from './WebGLViewportGuard'

const ExteriorBuilder = lazy(() => import('./ExteriorBuilder'))

const DESIGN_TABS: Array<{ id: DesignStepId; label: string }> = [
  { id: 'case', label: 'Case' },
  { id: 'movement', label: 'Movement' },
  { id: 'dial', label: 'Dial' },
  { id: 'logo', label: 'Custom Logo' },
  { id: 'hands', label: 'Hands' },
  { id: 'bezel', label: 'Bezel/Ring' },
  { id: 'strap', label: 'Strap' },
]

const FOIL_TINT_OPTIONS: Array<{ id: LogoFoilTint; label: string; swatch: string }> = [
  { id: 'original', label: 'Original', swatch: 'linear-gradient(135deg,#fff,#64748b)' },
  { id: 'gold_foil', label: 'Gold Foil', swatch: '#E2BE72' },
  { id: 'silver_foil', label: 'Silver Foil', swatch: '#E8EEF5' },
  { id: 'rose_gold', label: 'Rose Gold', swatch: '#D59E8C' },
  { id: 'white', label: 'Crisp White', swatch: '#FFFFFF' },
  { id: 'matte_black', label: 'Matte Black', swatch: '#1A1D22' },
]

function createStudioRingGeometry(
  innerR: number,
  outerR: number,
  height: number,
): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false)
  const hole = new THREE.Path()
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true)
  shape.holes.push(hole)

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.12,
    bevelSegments: 2,
    curveSegments: 64,
  })
  geom.rotateX(Math.PI / 2)
  geom.translate(0, height * 0.5, 0)
  geom.computeVertexNormals()
  return geom
}

/**
 * Contoured downward-curving lug horn welded cleanly 2.8 mm inside the mid-case wall.
 * Built along local +Z away from case center with width along X.
 */
function createContouredLugGeometry(
  rootZ: number,
  tipZ: number,
  topY: number,
  bottomY: number,
  hornWidth: number,
): THREE.BufferGeometry {
  const midZ = rootZ + (tipZ - rootZ) * 0.55
  const shape = new THREE.Shape()
  shape.moveTo(rootZ, bottomY)
  shape.lineTo(rootZ, topY)
  shape.quadraticCurveTo(midZ, topY * 0.85, tipZ, topY * 0.18 - 0.55)
  shape.lineTo(tipZ, bottomY - 0.72)
  shape.quadraticCurveTo(midZ, bottomY - 0.15, rootZ, bottomY)
  shape.closePath()

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: hornWidth,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.1,
    bevelSegments: 2,
  })
  geom.translate(0, 0, -hornWidth * 0.5)
  // Map Shape (X_rad, Y_up, Z_width) -> (X_width, Y_up, +Z_rad)
  geom.rotateY(-Math.PI / 2)
  geom.computeVertexNormals()
  return geom
}

function createRectFrameGeometry(
  outerW: number,
  outerH: number,
  innerW: number,
  innerH: number,
  height: number,
): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  const ow = outerW / 2
  const oh = outerH / 2
  const r = 1.4
  shape.moveTo(-ow + r, -oh)
  shape.lineTo(ow - r, -oh)
  shape.quadraticCurveTo(ow, -oh, ow, -oh + r)
  shape.lineTo(ow, oh - r)
  shape.quadraticCurveTo(ow, oh, ow - r, oh)
  shape.lineTo(-ow + r, oh)
  shape.quadraticCurveTo(-ow, oh, -ow, oh - r)
  shape.lineTo(-ow, -oh + r)
  shape.quadraticCurveTo(-ow, -oh, -ow + r, -oh)
  shape.closePath()

  const iw = innerW / 2
  const ih = innerH / 2
  const hole = new THREE.Path()
  hole.moveTo(-iw, -ih)
  hole.lineTo(iw, -ih)
  hole.lineTo(iw, ih)
  hole.lineTo(-iw, ih)
  hole.closePath()
  shape.holes.push(hole)

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.16,
    bevelSize: 0.12,
    bevelSegments: 2,
  })
  geom.rotateX(Math.PI / 2)
  geom.translate(0, height * 0.5, 0)
  geom.computeVertexNormals()
  return geom
}

/**
 * Rounded-rect UV-mapped dial face with normalized [0..1] UVs so Brancard dials map edge-to-edge cleanly.
 */
function createRectDialFaceGeometry(
  widthMm: number,
  heightMm: number,
  cornerRadius = 1.15,
): THREE.BufferGeometry {
  const hw = widthMm / 2
  const hh = heightMm / 2
  const r = Math.min(cornerRadius, hw * 0.3, hh * 0.3)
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

  const geom = new THREE.ShapeGeometry(shape, 14)
  const pos = geom.attributes.position
  const uv = geom.attributes.uv
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    uv.setXY(i, (x + hw) / widthMm, (y + hh) / heightMm)
  }
  uv.needsUpdate = true
  geom.rotateX(-Math.PI / 2)
  geom.computeVertexNormals()
  return geom
}

/**
 * Solid Rectangular dial backing plate sitting strictly underneath the UV dial face.
 */
function createRectBackingGeometry(
  widthMm: number,
  heightMm: number,
  thickness = 0.44,
): THREE.BufferGeometry {
  const hw = widthMm / 2
  const hh = heightMm / 2
  const r = 1.15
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
 * Round dial backing plate with optional 6 o'clock (+Z) open-heart circular window.
 */
function createRoundBackingGeometry(
  radius: number,
  thickness: number,
  withOpenHeartHole: boolean,
  holeZ = 8.4,
  holeR = 4.0,
): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  shape.absarc(0, 0, radius, 0, Math.PI * 2, false)
  if (withOpenHeartHole) {
    // rotateX(PI/2) maps -Y -> +Z, so draw 6h hole at y = -holeZ
    const hole = new THREE.Path()
    hole.absarc(0, -holeZ, holeR, 0, Math.PI * 2, true)
    shape.holes.push(hole)
  }
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 56,
  })
  geom.rotateX(Math.PI / 2)
  geom.translate(0, thickness * 0.5, 0)
  geom.computeVertexNormals()
  return geom
}

/**
 * Smooth camera glide between Front Dial (+Y) and Exhibition Caseback (-Y) views.
 */
function StudioCameraRig({ viewSide }: { viewSide: 'front' | 'caseback' }) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const { camera, invalidate } = useThree()
  const isAnimatingRef = useRef(false)
  const desiredPosRef = useRef(new THREE.Vector3(0, 36, 22))
  const desiredTargetRef = useRef(new THREE.Vector3(0, 0, 0))

  useEffect(() => {
    if (viewSide === 'caseback') {
      desiredPosRef.current.set(0, -34, 18)
      desiredTargetRef.current.set(0, -0.5, 0)
    } else {
      desiredPosRef.current.set(0, 36, 22)
      desiredTargetRef.current.set(0, 0, 0)
    }
    isAnimatingRef.current = true
    invalidate()
  }, [viewSide, invalidate])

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
      minDistance={16}
      maxDistance={82}
      minPolarAngle={0.06}
      maxPolarAngle={Math.PI * 0.94}
      onStart={() => {
        isAnimatingRef.current = false
      }}
    />
  )
}

/**
 * Complete 3D procedural Watch Scene (Cases, Straps, Dial Texture, Hands, Internal Movement, Collision Ghost).
 */
function CustomWatchScene3D({
  dialTexture,
  compatibility,
}: {
  dialTexture: THREE.CanvasTexture | null
  compatibility: CompatibilityReport
}) {
  const theme = useWatchStore((s) => s.theme)
  const qualityMode = useWatchStore((s) => s.qualityMode)
  const handFinish = useWatchStore((s) => s.handFinish)
  const materialMode = useWatchStore((s) => s.materialMode)
  const design = useWatchStore((s) => s.design)
  const toggleChrono = useWatchStore((s) => s.toggleChrono)
  const resetChrono = useWatchStore((s) => s.resetChrono)
  const { gl } = useThree()

  const caseItem = findCase(design.caseId)
  const caseFinish = findCaseFinish(design.caseFinish)
  const movement = findMovement(design.movementId)
  const dialMeta = findDial(design.dialId)
  const handShape = findHandShape(design.handShape)
  const bezel = findBezel(design.bezelId)
  const chapterRing = findChapterRing(design.chapterRingId)
  const strap = findStrap(design.strapId)
  const handColors = getHandStyleColors(handFinish)
  const isObservatory =
    caseItem.exteriorStyle === 'observatory_dome' || Boolean(movement.isOrbitalTourbillon)

  // Dynamically tune ACES toneMapping exposure for vibrant studio vs Lume night-check
  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping
    gl.toneMappingExposure = design.lumeMode ? 0.8 : 1.18
  }, [gl, design.lumeMode])

  const isRoundCase = caseItem.shape === 'round'
  const outerR = isRoundCase ? (caseItem.diameterMm ?? 38) / 2 : 14
  const cavityR = isRoundCase ? (caseItem.cavityDiameterMm ?? 28.5) / 2 : 11
  const dialR = isRoundCase ? (caseItem.dialWindowMm ?? 28.5) / 2 : 10
  const caseThick =
    caseItem.exteriorStyle === 'ultrathin'
      ? 3.45
      : caseItem.exteriorStyle === 'observatory_dome'
        ? 5.8
        : Math.min(7.5, Math.max(4.0, caseItem.thicknessMm * 0.56))
  const rectW = caseItem.widthMm ?? 25.5
  const rectL = caseItem.lengthMm ?? 33.7
  const rectDialW = caseItem.dialWindowWidthMm ?? 19.6
  const rectDialH = caseItem.dialWindowHeightMm ?? 24.4

  const lugHalfW = caseItem.lugWidthMm / 2
  const halfL2L = caseItem.lugToLugMm / 2
  const dialBackTopY =
    isObservatory ? -1.45 : caseThick * 0.5 - 0.14
  const dialSurfaceY = dialBackTopY + 0.03
  const crystalY =
    caseItem.exteriorStyle === 'observatory_dome'
      ? caseThick * 0.5 + 0.45
      : Math.max(caseThick * 0.5 + 0.96, dialSurfaceY + 0.82)

  const sceneGeos = useMemo(() => {
    const handWidthFactor =
      handShape.id === 'dauphine'
        ? 1.15
        : handShape.id === 'baton'
          ? 0.72
        : handShape.id === 'ring_pointer'
            ? 1.05
            : 0.95
    const tipFactor = handShape.id === 'dauphine' ? 0.45 : 1.0

    const roundLugRootZ = Math.sqrt(Math.max(9, outerR * outerR - (lugHalfW + 1.1) ** 2)) - 2.6

    return {
      roundMidCase: createStudioRingGeometry(cavityR, outerR, caseThick),
      roundLug: createContouredLugGeometry(
        roundLugRootZ,
        halfL2L,
        caseThick * 0.36,
        -caseThick * 0.44,
        2.45,
      ),
      roundBezel: createStudioRingGeometry(dialR, outerR - 0.25, 1.18),
      roundDressInnerBezel: createStudioRingGeometry(dialR - 0.15, dialR + 1.45, 0.52),
      roundCasebackRing: createStudioRingGeometry(cavityR - 0.25, outerR - 0.85, 0.58),
      roundDialBacking: createRoundBackingGeometry(
        dialR + 0.38,
        0.42,
        dialMeta.id === 'open_heart_onyx' || isObservatory,
        isObservatory ? 0 : dialR * 0.596,
        isObservatory ? dialR * 0.43 : dialR * 0.287,
      ),

      rectMidCase: createRectFrameGeometry(
        rectW,
        rectL,
        caseItem.cavityWidthMm ?? 21.2,
        caseItem.cavityLengthMm ?? 26.8,
        caseThick,
      ),
      rectBrancard: createContouredLugGeometry(
        rectL * 0.5 - 3.6,
        halfL2L + 0.45,
        caseThick * 0.46,
        -caseThick * 0.44,
        2.35,
      ),
      rectBezel: createRectFrameGeometry(
        rectW - 0.45,
        rectL - 1.1,
        rectDialW,
        rectDialH,
        0.95,
      ),
      rectDialFace: createRectDialFaceGeometry(rectDialW, rectDialH, 1.15),
      rectDialBacking: createRectBackingGeometry(rectDialW + 0.5, rectDialH + 0.5, 0.42),

      // Ultra-clean zero-Z-fighting hand geometries (bevelEnabled: false)
      hourBlade: createWatchHandGeometry(
        handShape.hourLengthMm,
        0.92 * handWidthFactor,
        0.3 * tipFactor,
        1.45,
        0.055,
        false,
      ),
      hourLume: createHandLumeGeometry(
        1.45,
        handShape.hourLengthMm * 0.82,
        0.34 * handWidthFactor,
        0.026,
      ),
      minuteBlade: createWatchHandGeometry(
        handShape.minuteLengthMm,
        0.66 * handWidthFactor,
        0.2 * tipFactor,
        1.8,
        0.055,
        false,
      ),
      minuteLume: createHandLumeGeometry(
        1.65,
        handShape.minuteLengthMm * 0.86,
        0.24 * handWidthFactor,
        0.026,
      ),
      secondsShaft: createWatchHandGeometry(
        handShape.secondsLengthMm * 0.65,
        0.24,
        0.13,
        2.2,
        0.035,
        false,
      ),
      secondsTip: createSecondsTipGeometry(
        handShape.secondsLengthMm * 0.6505,
        handShape.secondsLengthMm,
        0.13,
        0.065,
        0.035,
        false,
      ),
      hairspring: createSpiralSpringGeometry(0.42, 2.35, 5.5, 0.045, 0.16),
    }
  }, [
    cavityR,
    outerR,
    dialR,
    caseThick,
    lugHalfW,
    halfL2L,
    rectW,
    rectL,
    rectDialW,
    rectDialH,
    caseItem.cavityWidthMm,
    caseItem.cavityLengthMm,
    dialMeta.id,
    isObservatory,
    handShape.id,
    handShape.hourLengthMm,
    handShape.minuteLengthMm,
    handShape.secondsLengthMm,
  ])

  useEffect(() => {
    return () => {
      disposeGeometries(Object.values(sceneGeos))
    }
  }, [sceneGeos])

  const hourHandRef = useRef<THREE.Group | null>(null)
  const minuteHandRef = useRef<THREE.Group | null>(null)
  const secondsHandRef = useRef<THREE.Group | null>(null)

  const sub3hHandRef = useRef<THREE.Group | null>(null)
  const sub6hHandRef = useRef<THREE.Group | null>(null)
  const sub9hHandRef = useRef<THREE.Group | null>(null)
  const reserveNeedleRef = useRef<THREE.Group | null>(null)

  const pusher2hRef = useRef<THREE.Mesh | null>(null)
  const pusher4hRef = useRef<THREE.Mesh | null>(null)

  const openHeartBalanceRef = useRef<THREE.Group | null>(null)
  const openHeartHairspringRef = useRef<THREE.Mesh | null>(null)

  useFrame((_, delta) => {
    const s = useWatchStore.getState()
    s.tickSimulation(delta)

    const updated = useWatchStore.getState()
    const mov = findMovement(updated.design.movementId)
    const movCal = findCaliber(mov.id)
    const activeVph: BeatRateVph =
      mov.beatRateVph === 28800
        ? 28800
        : mov.beatRateVph === 25200
          ? 25200
          : 21600
    const ampOverride =
      updated.assembly.installedPartIds.length > 0 && mov.isMechanical
        ? updated.assembly.movementHealth.simulatedAmplitudeDeg
        : 270

    const resetAgeSec = updated.chronoResetAtMs
      ? (Date.now() - updated.chronoResetAtMs) / 1000
      : 99

    const pose = computeGearPose({
      phase: updated.phase,
      powerReservePct: updated.powerReservePct,
      beatRateVph: activeVph,
      crownPosition: 0,
      isPlaying: true,
      speedMultiplier: 1,
      manualCrownAngleRad: 0,
      steppedEscapement: mov.isMechanical,
      rotorAngleRad: updated.rotorAngleRad,
      engineType: movCal.engineType,
      chronoRunning: updated.chronoRunning,
      chronoElapsedSeconds: updated.chronoElapsedSeconds,
      chronoResetAgeSec: resetAgeSec,
      amplitudeOverrideDeg: ampOverride,
      powerReserveHours: movCal.powerReserveHours,
    })

    // Front dial (+Y up): clockwise rotation is negative rotation.y
    if (hourHandRef.current) hourHandRef.current.rotation.y = -pose.hourWheelAngleRad
    if (minuteHandRef.current) minuteHandRef.current.rotation.y = -pose.centerWheelAngleRad
    if (secondsHandRef.current) {
      const secAng =
        mov.engineType === 'meca_quartz'
          ? pose.chronoSecondsAngleRad
          : mov.engineType === 'quartz' || mov.id === 'cb_q02'
            ? pose.quartzSecondsAngleRad
            : pose.fourthWheelAngleRad
      secondsHandRef.current.rotation.y = -secAng
    }

    if (sub3hHandRef.current) sub3hHandRef.current.rotation.y = -(pose.hourWheelAngleRad * 0.5)
    if (sub6hHandRef.current) sub6hHandRef.current.rotation.y = -pose.quartzSecondsAngleRad
    if (sub9hHandRef.current) sub9hHandRef.current.rotation.y = -pose.chronoMinutesAngleRad

    if (reserveNeedleRef.current) {
      const pct = Math.max(0, Math.min(1, updated.powerReservePct / 100))
      reserveNeedleRef.current.rotation.y = -( -0.9 + pct * 1.8 )
    }

    if (pusher2hRef.current) {
      pusher2hRef.current.position.x = updated.chronoRunning ? -0.35 : 0
    }
    if (pusher4hRef.current) {
      pusher4hRef.current.position.x = resetAgeSec < 0.18 ? -0.42 : 0
    }

    if (openHeartBalanceRef.current) openHeartBalanceRef.current.rotation.y = pose.balanceWheelAngleRad
    if (openHeartHairspringRef.current) {
      openHeartHairspringRef.current.scale.set(pose.hairspringScale, 1, pose.hairspringScale)
    }
  })

  const sceneBg = design.lumeMode
    ? '#090B10'
    : theme === 'dark'
      ? '#121417'
      : '#F8F8F8'

  const strapHalfW = strap.widthMm / 2
  const crownX = isRoundCase ? outerR + 0.95 : rectW / 2 + 0.85
  const showSec = Boolean(movement.handPostsMm.seconds !== null && design.showSecondsHand)

  const dialClearcoat =
    dialMeta.textureKind === 'lacquer' || dialMeta.textureKind === 'enamel'
      ? 0.92
      : dialMeta.textureKind === 'sunburst' || dialMeta.textureKind === 'satin'
        ? 0.52
        : 0.16
  const dialRoughness =
    dialMeta.textureKind === 'lacquer' || dialMeta.textureKind === 'enamel'
      ? 0.22
      : dialMeta.textureKind === 'sunburst' || dialMeta.textureKind === 'satin'
        ? 0.28
        : 0.38
  const dialMetalness =
    dialMeta.textureKind === 'sunburst' || dialMeta.textureKind === 'satin'
      ? 0.28
      : dialMeta.textureKind === 'waffle'
        ? 0.18
        : 0.08

  return (
    <>
      <color attach="background" args={[sceneBg]} />

      <ambientLight intensity={design.lumeMode ? 0.14 : theme === 'dark' ? 0.45 : 0.68} />
      <directionalLight
        position={[14, 26, 16]}
        intensity={design.lumeMode ? 0.32 : 2.4}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-bias={-0.0005}
      />
      <directionalLight
        position={[-16, 10, -14]}
        intensity={design.lumeMode ? 0.18 : 0.9}
        color="#FFE8C8"
      />
      <directionalLight
        position={[0, -24, 12]}
        intensity={design.lumeMode ? 0.2 : 1.05}
        color="#E6F2FF"
      />

      {/* Bright Watch-Photography Softbox Environment */}
      <Environment resolution={qualityMode === 'eco' ? 128 : 256} frames={1}>
        <Lightformer
          form="rect"
          intensity={design.lumeMode ? 0.35 : 2.8}
          position={[0, 18, 0]}
          scale={[18, 18, 1]}
          rotation={[Math.PI / 2, 0, 0]}
        />
        <Lightformer
          form="rect"
          intensity={design.lumeMode ? 0.25 : 2.2}
          position={[-16, 8, 0]}
          scale={[18, 8, 1]}
          rotation={[0, Math.PI / 2, 0]}
          color="#FFF5E6"
        />
        <Lightformer
          form="rect"
          intensity={design.lumeMode ? 0.25 : 2.2}
          position={[16, 8, 0]}
          scale={[18, 8, 1]}
          rotation={[0, -Math.PI / 2, 0]}
          color="#E6F2FF"
        />
        <Lightformer
          form="rect"
          intensity={design.lumeMode ? 0.2 : 1.4}
          position={[0, 8, 16]}
          scale={[18, 8, 1]}
          rotation={[0, Math.PI, 0]}
        />
        <Lightformer
          form="rect"
          intensity={design.lumeMode ? 0.15 : 1.2}
          position={[0, -16, 0]}
          scale={[18, 18, 1]}
          rotation={[-Math.PI / 2, 0, 0]}
          color="#FFF8EC"
        />
      </Environment>

      <StudioCameraRig viewSide={design.viewSide} />

      {/* Swiss Atelier Bench Mat (+Y single-sided so Caseback flip stays unobstructed) */}
      {!design.lumeMode && (
        <WorkbenchGrounding
          theme={theme}
          y={-caseThick * 0.5 - 6.6}
          radius={44}
          showHolderRing={false}
        />
      )}

      {/* Watch Case & Exterior Assembly */}
      <group>
        {isRoundCase ? (
          <>
            {/* Mid-Case Housing (+ 10 o'clock Helium Escape Valve on Scalloped Diver 41) */}
            <mesh geometry={sceneGeos.roundMidCase} castShadow receiveShadow>
              <meshStandardMaterial
                color={caseFinish.hex}
                metalness={caseFinish.metalness}
                roughness={caseFinish.roughness}
              />
            </mesh>
            {caseItem.exteriorStyle === 'scalloped_diver' && (
              <group
                position={[-outerR * 0.86, 0.25, -outerR * 0.52]}
                rotation={[0, -Math.PI / 6, Math.PI / 2]}
              >
                <mesh castShadow>
                  <cylinderGeometry args={[1.32, 1.32, 1.5, 16]} />
                  <meshStandardMaterial
                    color={caseFinish.hex}
                    metalness={caseFinish.metalness}
                    roughness={caseFinish.roughness}
                  />
                </mesh>
                <mesh position={[0, 0.82, 0]}>
                  <cylinderGeometry args={[1.05, 1.15, 0.22, 16]} />
                  <meshStandardMaterial color="#94A3B8" metalness={0.9} roughness={0.18} />
                </mesh>
              </group>
            )}

            {/* 4 Seamless Contoured Lugs Welded Into Case + Spring Bars */}
            {[-1, 1].map((zSign) => (
              <group key={zSign}>
                {[-1, 1].map((xSign) => (
                  <mesh
                    key={`${xSign}_${zSign}`}
                    geometry={sceneGeos.roundLug}
                    position={[xSign * (lugHalfW + 1.22), 0, 0]}
                    scale={[1, 1, zSign]}
                    castShadow
                    receiveShadow
                  >
                    <meshStandardMaterial
                      color={caseFinish.hex}
                      metalness={caseFinish.metalness}
                      roughness={caseFinish.roughness}
                    />
                  </mesh>
                ))}
                {/* Steel spring bar bridging lugs */}
                <mesh
                  position={[0, -0.58, zSign * (halfL2L - 0.72)]}
                  rotation={[0, 0, Math.PI / 2]}
                >
                  <cylinderGeometry args={[0.36, 0.36, caseItem.lugWidthMm + 0.6, 16]} />
                  <meshStandardMaterial color="#CBD5E1" metalness={0.88} roughness={0.22} />
                </mesh>
              </group>
            ))}

            {/* Sculpted Crown Guards (Round Diver 40) */}
            {caseItem.supportsBezel &&
              [-1, 1].map((zSign) => (
                <mesh
                  key={`cg_${zSign}`}
                  position={[outerR + 0.15, -0.1, zSign * 2.38]}
                  rotation={[0, -zSign * 0.28, 0]}
                  castShadow
                >
                  <boxGeometry args={[2.2, caseThick * 0.56, 1.35]} />
                  <meshStandardMaterial
                    color={caseFinish.hex}
                    metalness={caseFinish.metalness}
                    roughness={Math.max(0.16, caseFinish.roughness - 0.06)}
                  />
                </mesh>
              ))}

            {/* Animated 2 o'clock (Start/Stop) & 4 o'clock (Snap Reset) Chrono Pushers */}
            {caseItem.exteriorStyle === 'chrono_panda' && (
              <>
                <group
                  position={[outerR * 0.87 + 0.65, 0.05, -outerR * 0.5]}
                  rotation={[0, Math.PI / 6, 0]}
                  onClick={(ev) => {
                    ev.stopPropagation()
                    toggleChrono()
                  }}
                >
                  <mesh ref={pusher2hRef} rotation={[0, 0, Math.PI / 2]} castShadow>
                    <cylinderGeometry args={[1.05, 1.18, 2.3, 18]} />
                    <meshStandardMaterial color={caseFinish.hex} metalness={0.9} roughness={0.2} />
                  </mesh>
                </group>
                <group
                  position={[outerR * 0.87 + 0.65, 0.05, outerR * 0.5]}
                  rotation={[0, -Math.PI / 6, 0]}
                  onClick={(ev) => {
                    ev.stopPropagation()
                    resetChrono()
                  }}
                >
                  <mesh ref={pusher4hRef} rotation={[0, 0, Math.PI / 2]} castShadow>
                    <cylinderGeometry args={[1.05, 1.18, 2.3, 18]} />
                    <meshStandardMaterial color={caseFinish.hex} metalness={0.9} roughness={0.2} />
                  </mesh>
                </group>
              </>
            )}

            {/* Top Bezel Ring + Coin-Edge Grip Notches / Dress Stepped Lip / Tachymeter Ceramic */}
            <mesh
              geometry={sceneGeos.roundBezel}
              position={[0, caseThick * 0.5 + 0.36, 0]}
              castShadow
            >
              <meshPhysicalMaterial
                color={
                  (caseItem.supportsBezel && bezel.style === 'dive') ||
                  (caseItem.supportsTachymeter && bezel.style === 'tachymeter')
                    ? bezel.insertHex
                    : bezel.style === 'fluted'
                      ? '#E3C068'
                      : caseFinish.hex
                }
                metalness={
                  bezel.style === 'dive' || bezel.style === 'tachymeter'
                    ? 0.25
                    : caseItem.exteriorStyle === 'mirror_bevel'
                      ? 0.94
                      : caseFinish.metalness
                }
                roughness={
                  bezel.style === 'dive' || bezel.style === 'tachymeter'
                    ? 0.14
                    : caseItem.exteriorStyle === 'mirror_bevel'
                      ? 0.12
                      : Math.max(0.14, caseFinish.roughness - 0.06)
                }
                clearcoat={bezel.style === 'dive' || bezel.style === 'tachymeter' ? 0.9 : 0.3}
              />
            </mesh>

            {/* Ceramic 400-UPH Tachymeter Scale Markers */}
            {(caseItem.supportsTachymeter || bezel.style === 'tachymeter') && (
              <group position={[0, caseThick * 0.5 + 0.96, 0]}>
                {Array.from({ length: 24 }).map((_, tIdx) => {
                  const a = (tIdx / 24) * Math.PI * 2
                  const r = dialR + (outerR - dialR) * 0.44
                  return (
                    <mesh
                      key={`tachy_${tIdx}`}
                      position={[Math.sin(a) * r, 0.02, -Math.cos(a) * r]}
                      rotation={[0, -a, 0]}
                    >
                      <boxGeometry args={[tIdx % 4 === 0 ? 0.3 : 0.16, 0.05, tIdx % 4 === 0 ? 1.1 : 0.65]} />
                      <meshStandardMaterial color="#F8FAFC" />
                    </mesh>
                  )
                })}
              </group>
            )}

            {/* Dress stepped concave inner lip & Mirror-Bevel chamfered bezel plane */}
            {!caseItem.supportsBezel && !caseItem.supportsFlutedBezel && !isObservatory && (
              <mesh
                geometry={sceneGeos.roundDressInnerBezel}
                position={[0, caseThick * 0.5 + 0.72, 0]}
                castShadow
              >
                <meshStandardMaterial
                  color={caseFinish.hex}
                  metalness={caseItem.exteriorStyle === 'mirror_bevel' ? 0.95 : caseFinish.metalness}
                  roughness={caseItem.exteriorStyle === 'mirror_bevel' ? 0.1 : Math.max(0.14, caseFinish.roughness - 0.1)}
                />
              </mesh>
            )}

            {/* Instanced Fluted Classic 40 — Machined 72-Flute (48 in Eco) Prism Bezel Ring */}
            {(caseItem.exteriorStyle === 'fluted_classic' || bezel.style === 'fluted') && (() => {
              const count = qualityMode === 'eco' ? 48 : 72
              const fluteR = dialR + (outerR - dialR) * 0.45
              return (
                <Instances limit={80} position={[0, caseThick * 0.5 + 0.78, 0]}>
                  <boxGeometry args={[0.36, 0.46, 1.45]} />
                  <meshStandardMaterial
                    color={
                      bezel.style === 'fluted' && caseItem.supportsBezel
                        ? '#E3C068'
                        : caseFinish.hex
                    }
                    metalness={0.92}
                    roughness={0.14}
                  />
                  {Array.from({ length: count }).map((_, idx) => {
                    const a = (idx / count) * Math.PI * 2
                    return (
                      <Instance
                        key={idx}
                        position={[Math.sin(a) * fluteR, 0, -Math.cos(a) * fluteR]}
                        rotation={[0, -a, Math.PI / 4]}
                      />
                    )
                  })}
                </Instances>
              )
            })()}

            {/* Instanced Scalloped Diver Grip Ridges vs Coin-Edge Notches */}
            {caseItem.supportsBezel && (() => {
              const isScallop = caseItem.exteriorStyle === 'scalloped_diver'
              const count = isScallop ? 12 : qualityMode === 'eco' ? 32 : 48
              return (
                <Instances limit={64}>
                  <boxGeometry args={[isScallop ? 2.2 : 0.42, 0.92, isScallop ? 0.72 : 0.55]} />
                  <meshStandardMaterial
                    color={caseFinish.hex}
                    metalness={caseFinish.metalness}
                    roughness={Math.max(0.14, caseFinish.roughness - 0.08)}
                  />
                  {Array.from({ length: count }).map((_, idx) => {
                    const a = (idx / count) * Math.PI * 2
                    return (
                      <Instance
                        key={idx}
                        position={[Math.sin(a) * (outerR - 0.12), caseThick * 0.5 + 0.22, -Math.cos(a) * (outerR - 0.12)]}
                        rotation={[0, -a, 0]}
                      />
                    )
                  })}
                </Instances>
              )
            })()}

            {/* Dive Bezel 60-Min Markings & 12 o'clock Luminous Pip (horizontal XZ) */}
            {caseItem.supportsBezel && bezel.style === 'dive' && (
              <group position={[0, caseThick * 0.5 + 0.98, 0]}>
                <mesh position={[0, 0.06, -(dialR + (outerR - dialR) * 0.45)]}>
                  <cylinderGeometry args={[0.46, 0.46, 0.18, 18]} />
                  <meshStandardMaterial
                    color="#A7F3D0"
                    emissive="#7CC4FA"
                    emissiveIntensity={design.lumeMode ? 1.1 : 0.35}
                  />
                </mesh>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((idx) => {
                  const a = (idx / 12) * Math.PI * 2
                  const r = dialR + (outerR - dialR) * 0.45
                  return (
                    <mesh
                      key={idx}
                      position={[Math.sin(a) * r, 0.03, -Math.cos(a) * r]}
                      rotation={[0, -a, 0]}
                    >
                      <boxGeometry args={[idx % 2 === 0 ? 0.32 : 0.22, 0.06, idx % 2 === 0 ? 1.15 : 0.8]} />
                      <meshStandardMaterial color={bezel.accentHex} />
                    </mesh>
                  )
                })}
              </group>
            )}

            {/* Angled Rehaut / Chapter Ring (horizontal XZ) */}
            {caseItem.supportsChapterRing && chapterRing.id !== 'ring_none' && (
              <group position={[0, dialSurfaceY + 0.36, 0]}>
                <mesh>
                  <cylinderGeometry args={[dialR + 0.15, dialR - 0.65, 0.65, 64, 1, true]} />
                  <meshStandardMaterial
                    color={chapterRing.ringHex}
                    metalness={0.55}
                    roughness={0.28}
                    side={THREE.DoubleSide}
                  />
                </mesh>
              </group>
            )}

            {/* Solid Round Dial Backing Plate */}
            <mesh
              geometry={sceneGeos.roundDialBacking}
              position={[0, dialBackTopY - 0.21, 0]}
            >
              <meshStandardMaterial color={dialMeta.baseHex} roughness={0.65} metalness={0.1} />
            </mesh>

            {/* UV-Mapped Horizontal Round Dial Face (CircleGeometry, strictly +0.03 above backing) */}
            <mesh
              position={[0, dialSurfaceY, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <circleGeometry args={[dialR, 64]} />
              <meshPhysicalMaterial
                key={dialTexture?.uuid ?? 'round-dial-plain'}
                color={dialTexture ? '#ffffff' : dialMeta.baseHex}
                map={dialTexture ?? undefined}
                transparent={dialMeta.id === 'open_heart_onyx' || isObservatory}
                alphaTest={dialMeta.id === 'open_heart_onyx' || isObservatory ? 0.42 : 0}
                roughness={dialRoughness}
                metalness={dialMetalness}
                clearcoat={dialClearcoat}
                clearcoatRoughness={0.12}
              />
            </mesh>

            {/* Raised 3D Metallic Baton / Marker Indices (+0.025 above dial face) */}
            {design.indexStyle !== 'sterile' &&
              Array.from({ length: 12 }).map((_, h) => {
                if (design.showDateWindow && h === 3) return null
                if (dialMeta.id === 'open_heart_onyx' && h === 6) return null
                if (design.indexStyle !== 'baton') return null
                const a = (h / 12) * Math.PI * 2
                const rPos = dialR * 0.77
                return (
                  <group
                    key={`idx_${h}`}
                    position={[Math.sin(a) * rPos, dialSurfaceY + 0.025, -Math.cos(a) * rPos]}
                    rotation={[0, -a, 0]}
                  >
                    <mesh>
                      <boxGeometry args={[h === 0 ? 0.92 : 0.56, 0.055, 1.9]} />
                      <meshStandardMaterial color="#E3C068" metalness={0.86} roughness={0.22} />
                    </mesh>
                    <mesh position={[0, 0.034, 0]}>
                      <boxGeometry args={[h === 0 ? 0.62 : 0.34, 0.02, 1.55]} />
                      <meshStandardMaterial
                        color={design.lumeMode ? '#A7F3D0' : '#F8FAFC'}
                        emissive="#7CC4FA"
                        emissiveIntensity={design.lumeMode ? 0.95 : 0.14}
                        roughness={0.32}
                      />
                    </mesh>
                  </group>
                )
              })}

            {/* Screw-Down Exhibition Caseback Bezel Collar on Round Back */}
            <mesh
              geometry={sceneGeos.roundCasebackRing}
              position={[0, -caseThick * 0.5 - 0.18, 0]}
            >
              <meshStandardMaterial
                color={caseFinish.hex}
                metalness={caseFinish.metalness}
                roughness={Math.max(0.16, caseFinish.roughness - 0.04)}
              />
            </mesh>
          </>
        ) : (
          <>
            {/* Rectangular Brancard Stepped Case */}
            <mesh geometry={sceneGeos.rectMidCase} castShadow receiveShadow>
              <meshStandardMaterial
                color={caseFinish.hex}
                metalness={caseFinish.metalness}
                roughness={caseFinish.roughness}
              />
            </mesh>

            {/* Integral Stepped Gadrooned Brancards (Side Rails extending smoothly into lugs + Spring Bars) */}
            {[-1, 1].map((zSign) => (
              <group key={`tk_${zSign}`}>
                {[-1, 1].map((xSign) => (
                  <group key={`tbr_${xSign}_${zSign}`}>
                    <mesh
                      geometry={sceneGeos.rectBrancard}
                      position={[xSign * (lugHalfW + 1.18), 0, 0]}
                      scale={[1, 1, zSign]}
                      castShadow
                      receiveShadow
                    >
                      <meshStandardMaterial
                        color={caseFinish.hex}
                        metalness={caseFinish.metalness}
                        roughness={Math.max(0.14, caseFinish.roughness - 0.04)}
                      />
                    </mesh>
                    {/* Upper stepped gadroon rib running length of brancard */}
                    <mesh
                      position={[xSign * (rectW * 0.5 - 0.85), caseThick * 0.45, 0]}
                      castShadow
                    >
                      <boxGeometry args={[1.65, 0.48, rectL - 1.4]} />
                      <meshStandardMaterial
                        color={caseFinish.hex}
                        metalness={caseFinish.metalness}
                        roughness={Math.max(0.14, caseFinish.roughness - 0.06)}
                      />
                    </mesh>
                  </group>
                ))}
                {/* Solid Brancard Spring Bar */}
                <mesh
                  position={[0, -0.45, zSign * (halfL2L - 0.55)]}
                  rotation={[0, 0, Math.PI / 2]}
                >
                  <cylinderGeometry args={[0.32, 0.32, caseItem.lugWidthMm + 0.4, 14]} />
                  <meshStandardMaterial color="#CBD5E1" metalness={0.88} roughness={0.22} />
                </mesh>
              </group>
            ))}

            {/* Rectangular Stepped Bevelled Bezel */}
            <mesh
              geometry={sceneGeos.rectBezel}
              position={[0, caseThick * 0.5 + 0.3, 0]}
              castShadow
            >
              <meshStandardMaterial
                color={caseFinish.hex}
                metalness={caseFinish.metalness}
                roughness={Math.max(0.14, caseFinish.roughness - 0.06)}
              />
            </mesh>

            {/* Solid Rectangular Backing Plate */}
            <mesh
              geometry={sceneGeos.rectDialBacking}
              position={[0, dialBackTopY - 0.21, 0]}
            >
              <meshStandardMaterial color={dialMeta.baseHex} roughness={0.65} metalness={0.1} />
            </mesh>

            {/* UV-Mapped Horizontal Rounded-Rect Dial Face (+0.03 above backing) */}
            <mesh
              geometry={sceneGeos.rectDialFace}
              position={[0, dialSurfaceY, 0]}
            >
              <meshPhysicalMaterial
                key={dialTexture?.uuid ?? 'rect-dial-plain'}
                color={dialTexture ? '#ffffff' : dialMeta.baseHex}
                map={dialTexture ?? undefined}
                roughness={dialRoughness}
                metalness={dialMetalness}
                clearcoat={dialClearcoat}
                clearcoatRoughness={0.12}
              />
            </mesh>
          </>
        )}

        {/* Raised Metallic 3 o'clock Date Window Frame (+0.02 above dial face) */}
        {design.showDateWindow && (
          <group
            position={[
              isRoundCase ? dialR * 0.51 : rectDialW * 0.265,
              dialSurfaceY + 0.02,
              0,
            ]}
            scale={[1.28, 1, 0.98]}
          >
            <mesh rotation={[-Math.PI / 2, 0, Math.PI / 4]}>
              <ringGeometry args={[1.56, 1.78, 4]} />
              <meshStandardMaterial color="#E3C068" metalness={0.88} roughness={0.22} side={THREE.DoubleSide} />
            </mesh>
          </group>
        )}

        {/* 3 o'clock Crown (+X side) */}
        <group position={[crownX, 0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[1.65, 1.65, 1.85, isRoundCase ? 24 : 8]} />
            <meshStandardMaterial
              color={caseFinish.hex}
              metalness={caseFinish.metalness}
              roughness={caseFinish.roughness}
            />
          </mesh>
          {isRoundCase &&
            Array.from({ length: 12 }).map((_, cIdx) => {
              const a = (cIdx / 12) * Math.PI * 2
              return (
                <mesh
                  key={`cr_${cIdx}`}
                  position={[0, Math.cos(a) * 1.62, Math.sin(a) * 1.62]}
                  rotation={[a, 0, 0]}
                >
                  <boxGeometry args={[1.65, 0.22, 0.22]} />
                  <meshStandardMaterial
                    color={caseFinish.hex}
                    metalness={caseFinish.metalness}
                    roughness={Math.max(0.14, caseFinish.roughness - 0.06)}
                  />
                </mesh>
              )
            })}
          {/* Crown embossed outer end-cap */}
          <mesh position={[0.94, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[1.38, 1.38, 0.14, isRoundCase ? 24 : 8]} />
            <meshStandardMaterial
              color={caseFinish.hex}
              metalness={caseFinish.metalness}
              roughness={Math.max(0.14, caseFinish.roughness - 0.08)}
            />
          </mesh>
          {/* Sapphire Blue Cabochon on Rectangular Brancard Crown */}
          {!isRoundCase && (
            <mesh position={[0.98, 0, 0]}>
              <sphereGeometry args={[0.92, 20, 20]} />
              <meshPhysicalMaterial
                color="#1D4ED8"
                roughness={0.08}
                metalness={0.08}
                clearcoat={1}
                clearcoatRoughness={0.04}
              />
            </mesh>
          )}
        </group>

        {/* Zero-Z-Fighting Watch Hands Stack above Dial Surface (hidden over Observatory center stage) */}
        {!(isObservatory && movement.isOrbitalTourbillon) && (
        <group>
          {/* Hour Hand (dialSurfaceY + 0.16) */}
          <group ref={hourHandRef} position={[0, dialSurfaceY + 0.16, 0]}>
            <mesh geometry={sceneGeos.hourBlade}>
              <meshStandardMaterial
                color={handColors.hourMinuteBody}
                metalness={0.86}
                roughness={0.2}
              />
            </mesh>
            <mesh geometry={sceneGeos.hourLume} position={[0, 0.062, 0]}>
              <meshStandardMaterial
                color={handColors.lumeInlay}
                emissive={handColors.lumeEmissive}
                emissiveIntensity={
                  design.lumeMode ? 1.05 : handColors.lumeEmissiveIntensity
                }
                roughness={0.35}
              />
            </mesh>
            {handShape.id === 'ring_pointer' && (
              <mesh
                position={[0, 0.042, -handShape.hourLengthMm * 0.54]}
                rotation={[-Math.PI / 2, 0, 0]}
              >
                <ringGeometry args={[0.42, 0.72, 20]} />
                <meshStandardMaterial
                  color={handColors.hourMinuteBody}
                  metalness={0.88}
                  roughness={0.18}
                  side={THREE.DoubleSide}
                />
              </mesh>
            )}
            <mesh position={[0, -0.02, 0]}>
              <cylinderGeometry args={[0.72, 0.72, 0.24, 24]} />
              <meshStandardMaterial color={handColors.hourMinuteBody} metalness={0.88} roughness={0.18} />
            </mesh>
          </group>

          {/* Minute Hand (dialSurfaceY + 0.30) */}
          <group ref={minuteHandRef} position={[0, dialSurfaceY + 0.3, 0]}>
            <mesh geometry={sceneGeos.minuteBlade}>
              <meshStandardMaterial
                color={handColors.hourMinuteBody}
                metalness={0.86}
                roughness={0.2}
              />
            </mesh>
            <mesh geometry={sceneGeos.minuteLume} position={[0, 0.062, 0]}>
              <meshStandardMaterial
                color={handColors.lumeInlay}
                emissive={handColors.lumeEmissive}
                emissiveIntensity={
                  design.lumeMode ? 1.05 : handColors.lumeEmissiveIntensity
                }
                roughness={0.35}
              />
            </mesh>
            <mesh position={[0, -0.04, 0]}>
              <cylinderGeometry args={[0.5, 0.5, 0.28, 24]} />
              <meshStandardMaterial color={handColors.hourMinuteBody} metalness={0.88} roughness={0.18} />
            </mesh>
          </group>

          {/* Sweep Seconds Hand (hidden automatically on 2-hand quartz) */}
          {showSec && (
            <group ref={secondsHandRef} position={[0, dialSurfaceY + 0.44, 0]}>
              <mesh geometry={sceneGeos.secondsShaft}>
                <meshStandardMaterial color={handColors.secondsShaft} metalness={0.82} roughness={0.22} />
              </mesh>
              <mesh geometry={sceneGeos.secondsTip}>
                <meshStandardMaterial color={handColors.secondsTip} metalness={0.55} roughness={0.26} />
              </mesh>
              <mesh position={[0, 0, 2.3]} rotation={[-Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.42, 0.08, 10, 24]} />
                <meshStandardMaterial color={handColors.secondsShaft} metalness={0.82} roughness={0.22} />
              </mesh>
              <mesh position={[0, -0.04, 0]}>
                <cylinderGeometry args={[0.28, 0.28, 0.24, 20]} />
                <meshStandardMaterial color={handColors.capColor} metalness={0.85} roughness={0.18} />
              </mesh>
            </group>
          )}

          {/* Domed Polished Pinion Center Cap (dialSurfaceY + 0.49) */}
          <mesh position={[0, dialSurfaceY + 0.49, 0]} scale={[1, 0.55, 1]}>
            <sphereGeometry args={[showSec ? 0.32 : 0.48, 20, 14]} />
            <meshStandardMaterial
              color={showSec ? handColors.capColor : handColors.hourMinuteBody}
              metalness={0.92}
              roughness={0.14}
            />
          </mesh>

          {/* Racing Panda Chrono 3 / 6 / 9 Live Subdial Hands */}
          {(dialMeta.id === 'panda_chrono_white' || movement.id === 'cb_hc5') && (
            <>
              <group ref={sub3hHandRef} position={[dialR * 0.44, dialSurfaceY + 0.08, 0]}>
                <mesh position={[0, 0, -1.1]}>
                  <boxGeometry args={[0.18, 0.04, 2.2]} />
                  <meshStandardMaterial color="#E2E8F0" metalness={0.85} roughness={0.2} />
                </mesh>
              </group>
              <group ref={sub6hHandRef} position={[0, dialSurfaceY + 0.08, dialR * 0.44]}>
                <mesh position={[0, 0, -1.1]}>
                  <boxGeometry args={[0.16, 0.04, 2.2]} />
                  <meshStandardMaterial color="#F06449" metalness={0.6} roughness={0.25} />
                </mesh>
              </group>
              <group ref={sub9hHandRef} position={[-dialR * 0.44, dialSurfaceY + 0.08, 0]}>
                <mesh position={[0, 0, -1.1]}>
                  <boxGeometry args={[0.18, 0.04, 2.2]} />
                  <meshStandardMaterial color="#E2E8F0" metalness={0.85} roughness={0.2} />
                </mesh>
              </group>
            </>
          )}

          {/* CB-EG72 Frosted Drift 7-8h 72h Power Reserve Fan Indicator Needle */}
          {(dialMeta.id === 'frosted_drift' || movement.id === 'cb_eg72') && (
            <group
              ref={reserveNeedleRef}
              position={[-dialR * 0.34, dialSurfaceY + 0.08, dialR * 0.34]}
            >
              <mesh position={[0, 0, -1.05]}>
                <boxGeometry args={[0.18, 0.05, 2.1]} />
                <meshStandardMaterial color="#1E3A8A" metalness={0.85} roughness={0.2} />
              </mesh>
              <mesh>
                <cylinderGeometry args={[0.25, 0.25, 0.08, 12]} />
                <meshStandardMaterial color="#1E3A8A" metalness={0.88} roughness={0.18} />
              </mesh>
            </group>
          )}
        </group>
        )}

        {/* Top Sapphire Crystal / Observatory High Dome + Optional 2.5x Date Magnifier Lens */}
        {design.showCrystal && (
          caseItem.exteriorStyle === 'observatory_dome' ? (
            <group position={[0, caseThick * 0.5 + 0.15, 0]}>
              <mesh scale={[1, 0.38, 1]}>
                <sphereGeometry args={[dialR + 1.1, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.47]} />
                <meshPhysicalMaterial
                  color="#EEF6FF"
                  transparent
                  opacity={0.13}
                  roughness={0.04}
                  metalness={0.05}
                  clearcoat={1}
                  clearcoatRoughness={0.04}
                  depthWrite={false}
                />
              </mesh>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
                <ringGeometry args={[dialR + 0.85, dialR + 1.25, 64]} />
                <meshStandardMaterial color="#CBD5E1" transparent opacity={0.35} side={THREE.DoubleSide} />
              </mesh>
            </group>
          ) : isRoundCase ? (
            <group>
              <SapphireExhibitionGlass y={crystalY} radius={dialR + 0.45} />
              {design.showDateMagnifier && design.showDateWindow && (
                <mesh
                  position={[dialR * 0.51, crystalY + 0.22, 0]}
                  scale={[1.45, 0.36, 1.08]}
                >
                  <sphereGeometry args={[1.45, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
                  <meshPhysicalMaterial
                    color="#F8FAFC"
                    transparent
                    opacity={0.28}
                    roughness={0.03}
                    clearcoat={1}
                    depthWrite={false}
                  />
                </mesh>
              )}
            </group>
          ) : (
            <mesh
              position={[0, crystalY, 0]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <planeGeometry args={[rectDialW + 0.55, rectDialH + 0.55]} />
              <meshPhysicalMaterial
                color="#E6F2FF"
                transparent
                opacity={0.13}
                roughness={0.04}
                clearcoat={1}
                depthWrite={false}
                side={THREE.DoubleSide}
              />
            </mesh>
          )
        )}

        {/* Dial-Side Open-Heart 6h Balance + Dedicated Internal Caliber Inside Caseback */}
        {dialMeta.id === 'open_heart_onyx' && movement.isMechanical && !movement.isOrbitalTourbillon && (
          <group position={[-1.95, dialSurfaceY - 0.35, 3.65]}>
            <group ref={openHeartBalanceRef}>
              <mesh rotation={[-Math.PI / 2, 0, 0]}>
                <torusGeometry args={[2.9, 0.22, 10, 40]} />
                <meshStandardMaterial color="#E2BE72" metalness={0.88} roughness={0.2} />
              </mesh>
              {[0, 1, 2].map((sp) => (
                <mesh key={`oh_${sp}`} rotation={[0, (sp * Math.PI * 2) / 3, 0]}>
                  <boxGeometry args={[5.6, 0.12, 0.28]} />
                  <meshStandardMaterial color="#E2BE72" metalness={0.88} roughness={0.2} />
                </mesh>
              ))}
              <mesh position={[0, 0.04, 0]}>
                <cylinderGeometry args={[0.4, 0.4, 0.28, 16]} />
                <meshPhysicalMaterial color="#D6336C" transparent opacity={0.9} />
              </mesh>
            </group>
            <mesh ref={openHeartHairspringRef} geometry={sceneGeos.hairspring} position={[0, 0.16, 0]} scale={[0.78, 1, 0.78]}>
              <meshStandardMaterial color="#7CC4FA" metalness={0.82} roughness={0.22} />
            </mesh>
          </group>
        )}

        {movement.isOrbitalTourbillon ? (
          <DedicatedMovement3D
            caliberId="cb_ot4"
            mode={materialMode}
            theme={theme}
            explodeAmount={0}
          />
        ) : caseItem.hasExhibitionBack && movement.id !== 'cb_q02' ? (
          <group
            position={[0, 1.05, 0]}
            rotation={[0, -0.55, 0]}
            scale={[Math.min(0.96, (cavityR * 0.94) / 13.7), 1, Math.min(0.96, (cavityR * 0.94) / 13.7)]}
          >
            <group rotation={[0, 0, Math.PI]}>
              <DedicatedMovement3D
                caliberId={movement.id as LearnableCaliberId}
                mode={materialMode}
                theme={theme}
                explodeAmount={0}
              />
            </group>
          </group>
        ) : (
          /* Solid Brushed Metal Caseback (CB-Q10 Field / CB-HC5 Chrono / Brancard Dress) */
          <mesh position={[0, -caseThick * 0.5 - 0.1, 0]}>
            {isRoundCase ? (
              <cylinderGeometry args={[outerR - 0.8, outerR - 1.1, 0.4, 48]} />
            ) : (
              <boxGeometry args={[rectW - 1.2, 0.4, rectL - 2.0]} />
            )}
            <meshStandardMaterial color={caseFinish.hex} metalness={caseFinish.metalness} roughness={caseFinish.roughness} />
          </mesh>
        )}

        {/* Exhibition Caseback Sapphire Glass flush in caseback bezel */}
        {isRoundCase && caseItem.hasExhibitionBack && design.showCrystal && (
          <SapphireExhibitionGlass y={-caseThick * 0.5 - 0.22} radius={cavityR + 0.15} />
        )}

        {/* Articulated Straps Attached Flush to Spring Bars (Leather / 3-Link Sport / 5-Link Dress) */}
        {[-1, 1].map((zDir) => {
          const isThreeLink = strap.material === 'steel'
          const isFiveLink = strap.material === 'five_link'
          const isMetal = isThreeLink || isFiveLink
          const linkColor = caseFinish.hex
          return (
            <group key={`strap_${zDir}`}>
              {[0, 1, 2, 3, 4].map((segIdx) => {
                const t = segIdx / 4
                const segStartZ = halfL2L - 0.65
                const zCenter = zDir * (segStartZ + 1.5 + segIdx * 3.7)
                const yDrop = -0.62 - t * t * 5.2
                const tiltX = -zDir * (0.16 + t * 0.48)
                const segW = strapHalfW * 2 * (1 - segIdx * 0.025)
                const segH = isMetal ? 1.55 : 1.38 - segIdx * 0.05

                return (
                  <group
                    key={segIdx}
                    position={[0, yDrop, zCenter]}
                    rotation={[tiltX, 0, 0]}
                  >
                    {isFiveLink ? (
                      <>
                        {/* Brushed Outer Links + 3 Fine Polished Inner Links (5-Link Dress) */}
                        <mesh position={[-segW * 0.36, 0, 0]} castShadow receiveShadow>
                          <boxGeometry args={[segW * 0.24, segH, 3.55]} />
                          <meshStandardMaterial color={linkColor} metalness={0.88} roughness={0.3} />
                        </mesh>
                        <mesh position={[segW * 0.36, 0, 0]} castShadow receiveShadow>
                          <boxGeometry args={[segW * 0.24, segH, 3.55]} />
                          <meshStandardMaterial color={linkColor} metalness={0.88} roughness={0.3} />
                        </mesh>
                        {[-segW * 0.14, 0, segW * 0.14].map((cx, li) => (
                          <mesh key={li} position={[cx, 0.05, 0]} castShadow receiveShadow>
                            <boxGeometry args={[segW * 0.11, segH + 0.08, 3.6]} />
                            <meshStandardMaterial color={linkColor} metalness={0.95} roughness={0.12} />
                          </mesh>
                        ))}
                      </>
                    ) : isThreeLink ? (
                      <>
                        {/* Brushed Outer Links + Solid End-Link Flush Inside Lugs */}
                        <mesh position={[-segW * 0.29, 0, 0]} castShadow receiveShadow>
                          <boxGeometry args={[segW * 0.36, segH, 3.55]} />
                          <meshStandardMaterial color={linkColor} metalness={0.88} roughness={0.3} />
                        </mesh>
                        <mesh position={[segW * 0.29, 0, 0]} castShadow receiveShadow>
                          <boxGeometry args={[segW * 0.36, segH, 3.55]} />
                          <meshStandardMaterial color={linkColor} metalness={0.88} roughness={0.3} />
                        </mesh>
                        {/* Polished Center Link */}
                        <mesh position={[0, 0.04, 0]} castShadow receiveShadow>
                          <boxGeometry args={[segW * 0.26, segH + 0.06, 3.62]} />
                          <meshStandardMaterial color={linkColor} metalness={0.94} roughness={0.14} />
                        </mesh>
                      </>
                    ) : (
                      <>
                        <mesh castShadow receiveShadow>
                          <boxGeometry args={[segW, segH, 3.7]} />
                          <meshStandardMaterial
                            color={strap.primaryHex}
                            metalness={0.08}
                            roughness={strap.material === 'suede' ? 0.92 : 0.72}
                          />
                        </mesh>
                        {/* Twin raised stitching rows */}
                        <mesh position={[segW * 0.5 - 0.85, segH * 0.52, 0]}>
                          <boxGeometry args={[0.24, 0.08, 3.1]} />
                          <meshStandardMaterial color={strap.stitchHex} roughness={0.85} />
                        </mesh>
                        <mesh position={[-segW * 0.5 + 0.85, segH * 0.52, 0]}>
                          <boxGeometry args={[0.24, 0.08, 3.1]} />
                          <meshStandardMaterial color={strap.stitchHex} roughness={0.85} />
                        </mesh>
                        {/* Keeper loops on segment 1 */}
                        {segIdx === 1 && (
                          <mesh position={[0, 0.06, 0]}>
                            <boxGeometry args={[segW + 0.45, segH + 0.32, 1.35]} />
                            <meshStandardMaterial color={strap.primaryHex} roughness={0.78} />
                          </mesh>
                        )}
                      </>
                    )}
                  </group>
                )
              })}

              {/* Matching Case-Finish Tang Buckle at 12h Tail Tip */}
              {!isMetal && zDir === -1 && (
                <group
                  position={[0, -5.95, -(halfL2L + 17.8)]}
                  rotation={[0.66, 0, 0]}
                >
                  <mesh castShadow>
                    <boxGeometry args={[strapHalfW * 1.95, 0.55, 1.85]} />
                    <meshStandardMaterial
                      color={caseFinish.hex}
                      metalness={caseFinish.metalness}
                      roughness={caseFinish.roughness}
                    />
                  </mesh>
                  <mesh position={[0, 0.16, 0.2]}>
                    <boxGeometry args={[0.38, 0.32, 1.65]} />
                    <meshStandardMaterial
                      color={caseFinish.hex}
                      metalness={caseFinish.metalness}
                      roughness={Math.max(0.14, caseFinish.roughness - 0.06)}
                    />
                  </mesh>
                </group>
              )}
            </group>
          )
        })}

        {/* Subtle Collision Wireframe Visualizer ONLY when genuine Physical Error exists */}
        {compatibility.errors > 0 && (
          <mesh position={[0, 0, 0]}>
            {movement.shape === 'round' ? (
              <cylinderGeometry
                args={[
                  (movement.diameterMm ?? 27.4) / 2,
                  (movement.diameterMm ?? 27.4) / 2,
                  movement.heightMm + 1.8,
                  28,
                  1,
                  true,
                ]}
              />
            ) : (
              <boxGeometry
                args={[
                  movement.widthMm ?? 18,
                  movement.heightMm + 1.6,
                  movement.lengthMm ?? 21,
                ]}
              />
            )}
            <meshBasicMaterial color="#E75B55" wireframe transparent opacity={0.45} />
          </mesh>
        )}
      </group>
    </>
  )
}

/**
 * 2D HTML5 Canvas Fallback Watch Preview reusing the exact same DialCompositor & live hands.
 */
function WatchDesign2D({
  dialParams,
  loadedLogoImg,
  compatibility,
  reason,
}: {
  dialParams: DialRenderParams
  loadedLogoImg: HTMLImageElement | null
  compatibility: CompatibilityReport
  reason: string
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const dialCanvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    if (!dialCanvasRef.current) {
      dialCanvasRef.current = document.createElement('canvas')
      dialCanvasRef.current.width = 512
      dialCanvasRef.current.height = 512
    }
    const dCtx = dialCanvasRef.current.getContext('2d')
    if (dCtx) {
      drawDialToCanvas(dCtx, 512, { ...dialParams, logoImage: loadedLogoImg })
    }
  }, [dialParams, loadedLogoImg])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let rafId = 0
    let lastTime = performance.now()

    const renderFrame = (now: number) => {
      const dt = Math.min(0.08, (now - lastTime) / 1000)
      lastTime = now

      const s = useWatchStore.getState()
      s.tickSimulation(dt)
      const updated = useWatchStore.getState()
      const d = updated.design
      const caseItem = findCase(d.caseId)
      const caseFinish = findCaseFinish(d.caseFinish)
      const strap = findStrap(d.strapId)
      const mov = findMovement(d.movementId)
      const hColors = getHandStyleColors(updated.handFinish)

      const calSpec2D = findCaliber(mov.id)
      const pose = computeGearPose({
        phase: updated.phase,
        powerReservePct: updated.powerReservePct,
        beatRateVph:
          mov.beatRateVph === 28800
            ? 28800
            : mov.beatRateVph === 25200
              ? 25200
              : 21600,
        crownPosition: 0,
        isPlaying: true,
        speedMultiplier: 1,
        manualCrownAngleRad: 0,
        engineType: calSpec2D.engineType,
        chronoRunning: updated.chronoRunning,
        chronoElapsedSeconds: updated.chronoElapsedSeconds,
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
      ctx.fillStyle = d.lumeMode
        ? '#090B10'
        : updated.theme === 'dark'
          ? '#121417'
          : '#F8F8F8'
      ctx.fillRect(0, 0, rect.width, rect.height)

      const scale = Math.min(rect.width, rect.height) / 68
      ctx.translate(rect.width / 2, rect.height / 2)
      ctx.scale(scale, scale)

      // Rich Tapered Strap / Brushed Steel Bracelet top & bottom
      const strapW = strap.widthMm
      const tipW = Math.max(12, strapW - 2.2)
      const isBracelet = strap.material === 'steel' || strap.material === 'five_link'
      for (const dir of [-1, 1]) {
        const y0 = dir * (caseItem.lugToLugMm * 0.44)
        const y1 = dir * 32
        ctx.beginPath()
        ctx.moveTo(-strapW / 2, y0)
        ctx.lineTo(strapW / 2, y0)
        ctx.lineTo(tipW / 2, y1)
        ctx.lineTo(-tipW / 2, y1)
        ctx.closePath()
        ctx.fillStyle = strap.primaryHex
        ctx.fill()

        if (isBracelet) {
          ctx.fillStyle =
            strap.material === 'five_link' ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.14)'
          if (strap.material === 'five_link') {
            for (const f of [-0.14, 0, 0.14]) {
              ctx.fillRect(strapW * f - strapW * 0.055, Math.min(y0, y1), strapW * 0.11, Math.abs(y1 - y0))
            }
          } else {
            ctx.fillRect(-strapW * 0.15, Math.min(y0, y1), strapW * 0.3, Math.abs(y1 - y0))
          }
          ctx.strokeStyle = 'rgba(15, 20, 28, 0.34)'
          ctx.lineWidth = 0.28
          for (let s = 1; s <= 5; s += 1) {
            const ly = y0 + dir * (s * 4.2)
            if (Math.abs(ly) >= 31.5) continue
            ctx.beginPath()
            ctx.moveTo(-strapW / 2 + 0.5, ly)
            ctx.lineTo(strapW / 2 - 0.5, ly)
            ctx.stroke()
          }
        } else {
          ctx.strokeStyle = strap.stitchHex
          ctx.lineWidth = 0.28
          ctx.setLineDash([0.85, 0.85])
          for (const sx of [-1, 1]) {
            ctx.beginPath()
            ctx.moveTo(sx * (strapW / 2 - 1.15), y0 + dir * 1.1)
            ctx.lineTo(sx * (tipW / 2 - 1.15), y1 - dir * 1.2)
            ctx.stroke()
          }
          ctx.setLineDash([])
        }
      }

      if (caseItem.shape === 'round') {
        const r = (caseItem.diameterMm ?? 38) / 2
        if (caseItem.exteriorStyle === 'chrono_panda') {
          ctx.fillStyle = caseFinish.hex
          ctx.fillRect(r * 0.72, -r * 0.58, 3.2, 2.0)
          ctx.fillRect(r * 0.72, r * 0.36, 3.2, 2.0)
        }
        ctx.beginPath()
        ctx.arc(0, 0, r, 0, Math.PI * 2)
        ctx.fillStyle = caseFinish.hex
        ctx.fill()
        if (dialCanvasRef.current) {
          const dw = caseItem.dialWindowMm ?? 28.5
          ctx.save()
          ctx.beginPath()
          ctx.arc(0, 0, dw / 2, 0, Math.PI * 2)
          ctx.clip()
          ctx.drawImage(dialCanvasRef.current, -dw / 2, -dw / 2, dw, dw)
          ctx.restore()
        }
        if (mov.isOrbitalTourbillon) {
          ctx.save()
          ctx.rotate(-pose.orbitalCarrierAngleRad)
          ctx.strokeStyle = '#DDA08E'
          ctx.lineWidth = 0.75
          ctx.beginPath()
          ctx.moveTo(-7.2, 0)
          ctx.lineTo(7.2, 0)
          ctx.moveTo(0, -7.2)
          ctx.lineTo(0, 7.2)
          ctx.stroke()
          ctx.beginPath()
          ctx.arc(7.2, 0, 2.2, 0, Math.PI * 2)
          ctx.strokeStyle = '#E3C068'
          ctx.stroke()
          ctx.beginPath()
          ctx.arc(0, 7.2, 2.0, 0, Math.PI * 2)
          ctx.fillStyle = '#1D4ED8'
          ctx.fill()
          ctx.beginPath()
          ctx.arc(0, -7.2, 1.8, 0, Math.PI * 2)
          ctx.fillStyle = '#F8FAFC'
          ctx.fill()
          ctx.beginPath()
          ctx.arc(-7.2, 0, 2.4, 0, Math.PI * 2)
          ctx.fillStyle = '#0F172A'
          ctx.fill()
          ctx.stroke()
          ctx.restore()
        }
      } else {
        const w = caseItem.widthMm ?? 25.5
        const l = caseItem.lengthMm ?? 33.7
        ctx.fillStyle = caseFinish.hex
        ctx.fillRect(-w / 2, -l / 2, w, l)
        if (dialCanvasRef.current) {
          const dw = caseItem.dialWindowWidthMm ?? 19.6
          const dh = caseItem.dialWindowHeightMm ?? 24.4
          ctx.drawImage(dialCanvasRef.current, -dw / 2, -dh / 2, dw, dh)
        }
      }

      if (d.viewSide === 'front') {
        if (!mov.isOrbitalTourbillon) {
          const drawHand = (ang: number, len: number, width: number, color: string) => {
            ctx.save()
            ctx.rotate(ang)
            ctx.beginPath()
            ctx.moveTo(0, 1.5)
            ctx.lineTo(0, -len)
            ctx.lineWidth = width
            ctx.lineCap = 'round'
            ctx.strokeStyle = color
            ctx.stroke()
            ctx.restore()
          }
          if (caseItem.shape === 'round' && (d.dialId === 'panda_chrono_white' || mov.id === 'cb_hc5')) {
            const subR = ((caseItem.dialWindowMm ?? 28.5) / 2) * 0.44
            const drawSub = (sx: number, sy: number, ang: number, col: string) => {
              ctx.save()
              ctx.translate(sx, sy)
              ctx.rotate(ang)
              ctx.strokeStyle = col
              ctx.lineWidth = 0.24
              ctx.beginPath()
              ctx.moveTo(0, 0.4)
              ctx.lineTo(0, -2.2)
              ctx.stroke()
              ctx.restore()
            }
            drawSub(subR, 0, pose.hourWheelAngleRad * 0.5, '#E2E8F0')
            drawSub(0, subR, pose.quartzSecondsAngleRad, '#F06449')
            drawSub(-subR, 0, pose.chronoMinutesAngleRad, '#E2E8F0')
          }
          if (caseItem.shape === 'round' && (d.dialId === 'frosted_drift' || mov.id === 'cb_eg72')) {
            const rOff = ((caseItem.dialWindowMm ?? 28.5) / 2) * 0.34
            const pct = Math.max(0, Math.min(1, updated.powerReservePct / 100))
            ctx.save()
            ctx.translate(-rOff, rOff)
            ctx.rotate(-0.9 + pct * 1.8)
            ctx.strokeStyle = '#1E3A8A'
            ctx.lineWidth = 0.26
            ctx.beginPath()
            ctx.moveTo(0, 0.3)
            ctx.lineTo(0, -2.1)
            ctx.stroke()
            ctx.restore()
          }
          drawHand(pose.hourWheelAngleRad, 6.2, 0.72, hColors.hourMinuteBody)
          drawHand(pose.centerWheelAngleRad, 9.6, 0.45, hColors.hourMinuteBody)
          if (d.showSecondsHand) {
            const secAng =
              mov.engineType === 'meca_quartz'
                ? pose.chronoSecondsAngleRad
                : mov.engineType === 'quartz' || mov.id === 'cb_q02'
                  ? pose.quartzSecondsAngleRad
                  : pose.fourthWheelAngleRad
            drawHand(secAng, 10.6, 0.22, hColors.secondsTip)
          }
        }
      } else {
        ctx.beginPath()
        ctx.arc(0, 0, 12.5, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(20, 24, 30, 0.75)'
        ctx.fill()
        ctx.fillStyle = '#C8A96A'
        ctx.font = '600 1.7px sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText(
          caseItem.hasExhibitionBack
            ? mov.engineType === 'spring_drive'
              ? 'EXHIBITION · CB-EG72 8 RPS GLIDE'
              : `EXHIBITION · ${calSpec2D.shortName.toUpperCase()}`
            : `SOLID BACK · ${calSpec2D.shortName.toUpperCase()}`,
          0,
          0.5,
        )
      }

      if (compatibility.errors > 0) {
        ctx.strokeStyle = '#E75B55'
        ctx.setLineDash([1.2, 1.0])
        ctx.lineWidth = 0.4
        ctx.beginPath()
        ctx.arc(0, 0, (mov.diameterMm ?? 27.4) / 2, 0, Math.PI * 2)
        ctx.stroke()
      }

      ctx.restore()
      rafId = window.requestAnimationFrame(renderFrame)
    }

    rafId = window.requestAnimationFrame(renderFrame)
    return () => window.cancelAnimationFrame(rafId)
  }, [compatibility.errors])

  return (
    <div className="relative h-full w-full select-none">
      <canvas ref={canvasRef} className="block h-full w-full" />
      <div className="pointer-events-none absolute top-14 right-3 rounded-full border border-[var(--wl-border)] bg-[var(--wl-surface)]/90 px-3 py-1 text-[11px] text-[var(--wl-text-muted)] backdrop-blur">
        2D Studio Preview — {reason}
      </div>
    </div>
  )
}

export function CustomStudio() {
  const [activeStep, setActiveStep] = useState<DesignStepId>('case')
  const [showCompatDrawer, setShowCompatDrawer] = useState(false)
  const [showStackDiagram, setShowStackDiagram] = useState(false)
  const [showExportModal, setShowExportModal] = useState(false)
  const [mobileSheetOpen, setMobileSheetOpen] = useState(true)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [loadedLogoImg, setLoadedLogoImg] = useState<HTMLImageElement | null>(null)
  const [dialTexture, setDialTexture] = useState<THREE.CanvasTexture | null>(null)

  const captureSnapshotRef = useRef<(() => string | null) | null>(null)
  const texturePoolRef = useRef<DialTexturePool | null>(null)

  const design = useWatchStore((s) => s.design)
  const designSubMode = useWatchStore((s) => s.designSubMode)
  const setDesignSubMode = useWatchStore((s) => s.setDesignSubMode)
  const is2D = useIs2DFallback()
  const viewDim = is2D ? '2D' : '3D'
  const qualityMode = useWatchStore((s) => s.qualityMode)
  const isPlaying = useWatchStore((s) => s.isPlaying)
  const handFinish = useWatchStore((s) => s.handFinish)
  const soundEnabled = useWatchStore((s) => s.soundEnabled)

  const requestedDesignStep = useWatchStore((s) => s.requestedDesignStep)
  const setActiveTab = useWatchStore((s) => s.setActiveTab)
  const toggleSound = useWatchStore((s) => s.toggleSound)

  useEffect(() => {
    if (requestedDesignStep) {
      setActiveStep(requestedDesignStep.step)
    }
  }, [requestedDesignStep])
  const setHandFinish = useWatchStore((s) => s.setHandFinish)
  const updateDesign = useWatchStore((s) => s.updateDesign)
  const updateLogoTransform = useWatchStore((s) => s.updateLogoTransform)
  const updateDialText = useWatchStore((s) => s.updateDialText)
  const applyDesignPreset = useWatchStore((s) => s.applyDesignPreset)
  const randomizeDesign = useWatchStore((s) => s.randomizeDesign)
  const resetDesign = useWatchStore((s) => s.resetDesign)

  // Decode uploaded PNG/WebP/JPG logo dataUrl into HTMLImageElement
  useEffect(() => {
    if (!design.logoDataUrl) {
      setLoadedLogoImg(null)
      return
    }
    let cancelled = false
    const img = new Image()
    img.onload = () => {
      if (!cancelled) setLoadedLogoImg(img)
    }
    img.src = design.logoDataUrl
    return () => {
      cancelled = true
    }
  }, [design.logoDataUrl])

  const caseItem = findCase(design.caseId)
  const movement = findMovement(design.movementId)
  const dialItem = findDial(design.dialId)
  const dialSize = findDialSize(design.dialSizeProfile)
  const handShape = findHandShape(design.handShape)
  const bezel = findBezel(design.bezelId)
  const chapterRing = findChapterRing(design.chapterRingId)
  const strap = findStrap(design.strapId)

  const dialRenderParams: DialRenderParams = useMemo(
    () => ({
      dialId: design.dialId,
      shape: dialSize.shape,
      aspectRatio:
        dialSize.shape === 'rectangular'
          ? (dialSize.widthMm ?? 19.6) / (dialSize.heightMm ?? 24.4)
          : 1,
      indexStyle: design.indexStyle,
      showDateWindow: design.showDateWindow,
      lumeMode: design.lumeMode,
      showSafeZones: design.showSafeZones,
      isObservatory:
        caseItem.exteriorStyle === 'observatory_dome' || Boolean(movement.isOrbitalTourbillon),
      isAtelier160Caliber: movement.id === 'cb_160r',
      logoImage: loadedLogoImg,
      logoTransform: design.logoTransform,
      dialText: design.dialText,
    }),
    [
      design.dialId,
      dialSize.shape,
      dialSize.widthMm,
      dialSize.heightMm,
      design.indexStyle,
      design.showDateWindow,
      design.lumeMode,
      design.showSafeZones,
      caseItem.exteriorStyle,
      movement.isOrbitalTourbillon,
      movement.id,
      loadedLogoImg,
      design.logoTransform,
      design.dialText,
    ],
  )

  const latestDialParamsRef = useRef<DialRenderParams>(dialRenderParams)
  latestDialParamsRef.current = dialRenderParams

  // React 19 StrictMode-safe DialTexturePool lifecycle: recreate fresh pool on remount and dispose on unmount
  useEffect(() => {
    const texSize = qualityMode === 'eco' ? 512 : 1024
    const pool = new DialTexturePool(texSize)
    texturePoolRef.current = pool
    pool.updateSync(latestDialParamsRef.current)
    setDialTexture(pool.texture)
    return () => {
      texturePoolRef.current = null
      pool.dispose()
    }
  }, [])

  useEffect(() => {
    const pool = texturePoolRef.current
    if (!pool) return
    pool.resize(qualityMode === 'eco' ? 512 : 1024)
    pool.update(dialRenderParams)
  }, [dialRenderParams, qualityMode])

  // Auto-dismiss transient auto-match status toast after 4 seconds
  useEffect(() => {
    if (!design.autoMatchNotice) return
    const timer = window.setTimeout(() => {
      updateDesign({ autoMatchNotice: null })
    }, 4000)
    return () => window.clearTimeout(timer)
  }, [design.autoMatchNotice, updateDesign])

  const compatibility = useMemo(
    () =>
      evaluateDesignCompatibility({
        caseId: design.caseId,
        movementId: design.movementId,
        dialId: design.dialId,
        dialSizeProfile: design.dialSizeProfile,
        indexStyle: design.indexStyle,
        showDateWindow: design.showDateWindow,
        handShape: design.handShape,
        handPostFamily: design.handPostFamily,
        showSecondsHand: design.showSecondsHand,
        bezelId: design.bezelId,
        chapterRingId: design.chapterRingId,
        strapId: design.strapId,
        logoDataUrl: design.logoDataUrl,
        logoTransform: design.logoTransform,
        dialText: design.dialText,
      }),
    [design],
  )

  const customDialFeeUsd = design.logoDataUrl || design.dialText.line1.trim() ? 0 : 0 // Free from step 1!
  const totalUsd =
    caseItem.priceUsd +
    movement.priceUsd +
    dialItem.priceUsd +
    handShape.priceUsd +
    (caseItem.supportsBezel ? bezel.priceUsd : 0) +
    (caseItem.supportsChapterRing ? chapterRing.priceUsd : 0) +
    strap.priceUsd +
    customDialFeeUsd

  const totalInr =
    caseItem.priceInr +
    movement.priceInr +
    dialItem.priceInr +
    handShape.priceInr +
    (caseItem.supportsBezel ? bezel.priceInr : 0) +
    (caseItem.supportsChapterRing ? chapterRing.priceInr : 0) +
    strap.priceInr

  const formatCost = (usd: number, inr: number) =>
    design.currency === 'USD' ? `~$${usd}` : `~₹${inr.toLocaleString('en-IN')}`

  const handleLogoFile = (file: File | undefined | null) => {
    if (!file) return
    setUploadError(null)
    if (!file.type.startsWith('image/')) {
      setUploadError('Please upload a PNG, WebP, or JPG image file.')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setUploadError('File exceeds 2 MB limit. Please compress your PNG.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateDesign({ logoDataUrl: reader.result })
      }
    }
    reader.readAsDataURL(file)
  }

  const handleDropLogo = (ev: DragEvent<HTMLLabelElement>) => {
    ev.preventDefault()
    handleLogoFile(ev.dataTransfer.files?.[0])
  }

  const exportBuildJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      generator: 'CalibreBench Custom Studio',
      notes: 'Approximate showcase prices and representative cavity specs (~)',
      build: {
        case: caseItem,
        caseFinish: design.caseFinish,
        movement,
        dial: {
          ...dialItem,
          sizeProfile: dialSize,
          indexStyle: design.indexStyle,
          showDateWindow: design.showDateWindow,
        },
        hands: {
          shape: handShape,
          finish: handFinish,
          postFamily: design.handPostFamily,
          showSecondsHand: design.showSecondsHand,
        },
        bezel: caseItem.supportsBezel ? bezel : null,
        chapterRing: caseItem.supportsChapterRing ? chapterRing : null,
        strap,
        customSignature: {
          hasLogo: Boolean(design.logoDataUrl),
          logoTransform: design.logoTransform,
          dialText: design.dialText,
        },
      },
      estimatedCost: { usdApprox: totalUsd, inrApprox: totalInr },
      compatibility,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `calibrebench-build-${caseItem.id}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const exportSnapshotPng = () => {
    const dataUrl =
      captureSnapshotRef.current?.() ??
      texturePoolRef.current?.canvas.toDataURL('image/png') ??
      null
    if (!dataUrl) return
    const link = document.createElement('a')
    link.href = dataUrl
    link.download = `calibrebench-snapshot-${caseItem.id}.png`
    link.click()
  }

  const bezelLocked =
    !caseItem.supportsBezel &&
    !caseItem.supportsFlutedBezel &&
    !caseItem.supportsTachymeter &&
    !caseItem.supportsChapterRing

  const chronoRunning = useWatchStore((s) => s.chronoRunning)
  const toggleChrono = useWatchStore((s) => s.toggleChrono)
  const resetChrono = useWatchStore((s) => s.resetChrono)

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--wl-bg)]">
      {/* Compact Design Sub-Mode Pill Switcher */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--wl-border)] bg-[var(--wl-surface)] px-3 py-1.5 sm:px-5">
        <div className="inline-flex rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-0.5">
          <button
            type="button"
            onClick={(ev) => {
              ev.currentTarget.blur()
              setDesignSubMode('customizer')
            }}
            className={`wl-tab-pill inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
              designSubMode === 'customizer'
                ? 'bg-[var(--wl-accent)] font-semibold text-[#111317] shadow-sm'
                : 'text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Quick Customiser</span>
          </button>
          <button
            type="button"
            onClick={(ev) => {
              ev.currentTarget.blur()
              setDesignSubMode('exterior_builder')
            }}
            className={`wl-tab-pill inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium ${
              designSubMode === 'exterior_builder'
                ? 'bg-[var(--wl-accent)] font-semibold text-[#111317] shadow-sm'
                : 'text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]'
            }`}
          >
            <Workflow className="h-3.5 w-3.5" />
            <span>Exterior Nodes &amp; Code</span>
          </button>
        </div>

        <span className="hidden text-[11px] text-[var(--wl-text-muted)] md:inline">
          {designSubMode === 'customizer'
            ? 'Catalogue Customiser · Fit Validation, Signature Dial & Exhibition Caseback'
            : `Visual Exterior Node Graph & Live JSON Code · Procedural ${viewDim} Case, Dial, Hands & Strap`}
        </span>
      </div>

      {designSubMode === 'exterior_builder' ? (
        <div className="min-h-0 flex-1 overflow-hidden">
          <Suspense
            fallback={
              <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[var(--wl-bg)] text-xs text-[var(--wl-text-muted)]">
                <div className="h-7 w-7 animate-spin rounded-full border-2 border-[var(--wl-border)] border-t-[var(--wl-accent)]" />
                <span>Loading Exterior Node &amp; Code Builder…</span>
              </div>
            }
          >
            <ExteriorBuilder />
          </Suspense>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
          {/* Left / Center 58% Live Watch Studio Viewport */}
      <div className="relative flex-1 lg:flex-[58] min-h-[38svh] overflow-hidden bg-[var(--wl-bg)]">
        <WebGLViewportGuard
          cameraPosition={[0, 36, 22]}
          fov={36}
          isAnimating={isPlaying}
          invalidateToken={`${design.caseId}-${design.caseFinish}-${design.dialId}-${design.movementId}-${design.handShape}-${handFinish}-${design.bezelId}-${design.strapId}-${design.viewSide}-${design.showCrystal}-${design.lumeMode}-${qualityMode}`}
          onCaptureReady={(fn) => {
            captureSnapshotRef.current = fn
          }}
          renderFallback={(reason) => (
            <WatchDesign2D
              dialParams={dialRenderParams}
              loadedLogoImg={loadedLogoImg}
              compatibility={compatibility}
              reason={reason}
            />
          )}
        >
          <CustomWatchScene3D
            dialTexture={dialTexture}
            compatibility={compatibility}
          />
        </WebGLViewportGuard>

        {/* Top Minimal Toolbar */}
        <div className="pointer-events-none absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface)]/92 p-1 shadow backdrop-blur">
            {(caseItem.exteriorStyle === 'chrono_panda' || movement.isChronograph) && (
              <>
                <button
                  type="button"
                  onClick={toggleChrono}
                  className={`rounded-md border px-2 py-1 text-[11px] font-semibold transition ${
                    chronoRunning
                      ? 'border-emerald-500 bg-emerald-500/20 text-emerald-400'
                      : 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/15 text-[var(--wl-accent-text)]'
                  }`}
                >
                  2h: {chronoRunning ? 'Stop' : 'Start Chrono'}
                </button>
                <button
                  type="button"
                  onClick={resetChrono}
                  className="rounded-md border border-[#F06449]/60 bg-[#F06449]/15 px-2 py-1 text-[11px] font-semibold text-[#F06449] transition hover:bg-[#F06449]/25"
                >
                  4h: Reset
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() =>
                updateDesign({
                  viewSide: design.viewSide === 'front' ? 'caseback' : 'front',
                })
              }
              className="inline-flex items-center gap-1.5 rounded-md bg-[var(--wl-accent)]/15 px-2.5 py-1 text-[11px] font-semibold text-[var(--wl-accent-text)] transition hover:bg-[var(--wl-accent)]/25"
            >
              <FlipHorizontal2 className="h-3.5 w-3.5" />
              {design.viewSide === 'front' ? 'Front Dial' : 'Exhibition Caseback'}
            </button>

            <button
              type="button"
              onClick={() => updateDesign({ showCrystal: !design.showCrystal })}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                design.showCrystal
                  ? 'border-[var(--wl-accent-tech)]/50 text-[var(--wl-accent-tech)]'
                  : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
              }`}
            >
              {design.showCrystal ? (
                <Eye className="h-3.5 w-3.5" />
              ) : (
                <EyeOff className="h-3.5 w-3.5" />
              )}
              Crystal
            </button>

            <button
              type="button"
              onClick={() => updateDesign({ lumeMode: !design.lumeMode })}
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                design.lumeMode
                  ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-400'
                  : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
              }`}
            >
              <Moon className="h-3.5 w-3.5" />
              Lume Check
            </button>

            <button
              type="button"
              onClick={toggleSound}
              aria-label="Toggle studio movement tick sound"
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                soundEnabled
                  ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/15 text-[var(--wl-accent-text)]'
                  : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              {movement.engineType === 'quartz' || movement.id === 'cb_q02'
                ? '1 Hz'
                : movement.engineType === 'meca_quartz'
                  ? '1Hz+5bps'
                  : movement.engineType === 'spring_drive'
                    ? '0 dB Glide'
                    : `${(movement.beatRateVph / 1000).toFixed(1)}k`}
            </button>
          </div>

          {compatibility.errors > 0 && (
            <div className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-[#E75B55]/60 bg-[#E75B55]/15 px-3 py-1 text-[11px] font-semibold text-[#E75B55] backdrop-blur">
              <XCircle className="h-3.5 w-3.5" />
              3D Collision Ghost Active
            </div>
          )}
        </div>

        {/* Pinned Bottom Live Spec Bar */}
        <div className="pointer-events-auto absolute bottom-3 left-3 right-3 rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)]/95 px-3 py-2 shadow-xl backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[var(--wl-text)]">
              <span className="inline-flex items-center gap-0.5 font-semibold text-[var(--wl-accent-text)]">
                {caseItem.shape === 'round'
                  ? `Ø ${caseItem.diameterMm} mm`
                  : `${caseItem.widthMm}×${caseItem.lengthMm} mm`}
                <InfoTip termId="case_diameter" />
              </span>
              <span className="text-[var(--wl-text-muted)]">·</span>
              <span className="inline-flex items-center gap-0.5">
                L2L {caseItem.lugToLugMm} mm
                <InfoTip termId="lug_to_lug" />
              </span>
              <span className="text-[var(--wl-text-muted)]">·</span>
              <span className="inline-flex items-center gap-0.5">
                H {caseItem.thicknessMm} mm
                <InfoTip termId="case_thickness" />
              </span>
              <span className="text-[var(--wl-text-muted)]">·</span>
              <span className="inline-flex items-center gap-0.5">
                Lug {caseItem.lugWidthMm} mm
                <InfoTip termId="lug" />
              </span>
              <span className="hidden sm:inline text-[var(--wl-text-muted)]">·</span>
              <span className="hidden sm:inline text-[var(--wl-accent-tech)]">
                {movement.name}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowStackDiagram((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-medium transition ${
                  showStackDiagram
                    ? 'border-[var(--wl-accent-tech)] bg-[var(--wl-accent-tech)]/15 text-[var(--wl-accent-tech)]'
                    : 'border-[var(--wl-border)] bg-[var(--wl-surface-alt)] text-[var(--wl-text)] hover:border-[var(--wl-accent-tech)]'
                }`}
              >
                <Layers className="h-3 w-3" />
                <span className="hidden sm:inline">Stack Diagram</span>
                <span className="sm:hidden">Stack</span>
              </button>

              <button
                key={compatibility.overallStatus}
                type="button"
                onClick={() => setShowCompatDrawer((v) => !v)}
                className={`wl-status-pill inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-semibold ${
                  compatibility.overallStatus === 'error'
                    ? 'border-[#E75B55] bg-[#E75B55]/15 text-[#E75B55]'
                    : compatibility.overallStatus === 'warning'
                      ? 'border-amber-400 bg-amber-500/15 text-amber-400'
                      : 'border-[#10B981] bg-[#10B981]/15 text-[#10B981]'
                }`}
              >
                {compatibility.overallStatus === 'error' ? (
                  <>
                    <XCircle className="h-3 w-3" />
                    {compatibility.errors} Conflict{compatibility.errors > 1 ? 's' : ''}
                  </>
                ) : compatibility.overallStatus === 'warning' ? (
                  <>
                    <AlertTriangle className="h-3 w-3" />
                    {compatibility.warnings} Warning{compatibility.warnings > 1 ? 's' : ''}
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-3 w-3" />
                    All Clear
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  updateDesign({
                    currency: design.currency === 'USD' ? 'INR' : 'USD',
                  })
                }
                title="Toggle approximate USD / INR currency"
                className="rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-2 py-0.5 font-mono font-semibold text-[var(--wl-text)] hover:border-[var(--wl-accent)]"
              >
                {formatCost(totalUsd, totalInr)}
              </button>

              <button
                type="button"
                onClick={() => setShowExportModal(true)}
                className="inline-flex items-center gap-1 rounded-md bg-[var(--wl-accent)] px-2.5 py-1 font-semibold text-[#121417] hover:brightness-105"
              >
                Review &amp; Export
              </button>
            </div>
          </div>

          {/* Collapsible Live 2D Vertical Stack Cross-Section */}
          {showStackDiagram && (
            <div className="mt-2 border-t border-[var(--wl-border)] pt-2">
              <CaseCrossSectionSVG compact />
            </div>
          )}

          {/* Expandable Exact-mm Compatibility Breakdown */}
          {showCompatDrawer && (
            <div className="mt-2 max-h-40 overflow-y-auto border-t border-[var(--wl-border)] pt-2 space-y-1.5 text-[11px]">
              {compatibility.results.map((res) => (
                <div
                  key={res.id}
                  className="flex flex-wrap items-start justify-between gap-2 rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-2.5 py-1.5"
                >
                  <div>
                    <span
                      className={`font-semibold ${
                        res.severity === 'error'
                          ? 'text-[#E75B55]'
                          : res.severity === 'warning'
                            ? 'text-amber-400'
                            : 'text-[#10B981]'
                      }`}
                    >
                      [{res.severity.toUpperCase()}] {res.title}:
                    </span>{' '}
                    <span className="text-[var(--wl-text)]">{res.detail}</span>
                  </div>
                  <span className="font-mono text-[10px] text-[var(--wl-text-muted)]">
                    {res.actualValue} vs {res.limitValue}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right 42% Collapsible Stepper & Customization Panel */}
      <aside
        className={`wl-safe-bottom flex shrink-0 flex-col border-t lg:border-t-0 lg:border-l border-[var(--wl-border)] bg-[var(--wl-surface)] min-h-0 lg:flex-[42] ${
          mobileSheetOpen ? 'max-h-[46svh] lg:max-h-none' : ''
        }`}
      >
        {/* Mobile Sheet Toggle Bar */}
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-3 py-1.5 lg:hidden">
          <span className="truncate text-xs font-semibold text-[var(--wl-text)]">
            Customise · {DESIGN_TABS.find((t) => t.id === activeStep)?.label}
          </span>
          <button
            type="button"
            onClick={() => setMobileSheetOpen((v) => !v)}
            className="wl-tap-target inline-flex shrink-0 items-center gap-1 rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--wl-text)]"
          >
            <span>Controls</span>
            {mobileSheetOpen ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronUp className="h-3.5 w-3.5" />}
          </button>
        </div>

        <div className={`${mobileSheetOpen ? 'flex wl-scroll-pane' : 'hidden lg:flex'} min-h-0 flex-1 flex-col`}>
          {/* Horizontal Stepper Bar */}
        <div className="no-scrollbar flex shrink-0 items-center gap-1 overflow-x-auto border-b border-[var(--wl-border)] px-2.5 py-2 pr-4">
          {DESIGN_TABS.map((tab) => {
            const sev = compatibility.conflictSteps[tab.id]
            const locked = tab.id === 'bezel' && bezelLocked
            const active = activeStep === tab.id

            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={(ev) => {
                  ev.currentTarget.blur()
                  setActiveStep(tab.id)
                }}
                className={`wl-tab-pill inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium ${
                  active
                    ? 'border-[var(--wl-accent-text)] bg-[var(--wl-accent)]/18 text-[var(--wl-accent-text)] font-semibold'
                    : 'border-[var(--wl-border)] text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]'
                }`}
              >
                <span>{tab.label}</span>
                {locked && <Lock className="h-3 w-3 opacity-65" />}
                {!locked && sev === 'error' && (
                  <span
                    key={`${tab.id}-err`}
                    className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#E75B55] text-[9px] font-bold text-white"
                  >
                    !
                  </span>
                )}
                {!locked && sev === 'warning' && (
                  <span
                    key={`${tab.id}-warn`}
                    className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-500 text-[9px] font-bold text-[#121417]"
                  >
                    !
                  </span>
                )}
              </button>
            )
          })}
        </div>

        {/* Utility Strip: Compatible Only + Compact Presets + Shuffle/Reset */}
        <div className="flex shrink-0 items-center gap-2 border-b border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-3 py-2 text-[11px]">
          <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 font-medium text-[var(--wl-text)]">
            <input
              type="checkbox"
              checked={design.compatibleOnly}
              onChange={(ev) =>
                updateDesign({ compatibleOnly: ev.target.checked })
              }
              className="accent-[var(--wl-accent)]"
            />
            Compatible Only
          </label>

          <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto pr-2">
            {DESIGN_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyDesignPreset(preset.id)}
                className="shrink-0 whitespace-nowrap rounded border border-[var(--wl-border)] bg-[var(--wl-surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--wl-text-muted)] hover:border-[var(--wl-accent-tech)] hover:text-[var(--wl-text)]"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={randomizeDesign}
              title="Randomise coherent build"
              className="rounded border border-[var(--wl-border)] bg-[var(--wl-surface)] p-1 text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
            >
              <Shuffle className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={resetDesign}
              title="Reset studio"
              className="rounded border border-[var(--wl-border)] bg-[var(--wl-surface)] p-1 text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          </div>
        </div>

        {design.autoMatchNotice && (
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--wl-accent-tech)]/30 bg-[var(--wl-accent-tech)]/10 px-3 py-1.5 text-[11px] text-[var(--wl-accent-tech)]">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              {design.autoMatchNotice}
            </span>
            <button
              type="button"
              onClick={() => updateDesign({ autoMatchNotice: null })}
              className="opacity-70 hover:opacity-100"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}

        {/* Scrollable Step Controls */}
        <div className="min-h-0 flex-1 overflow-y-auto p-3.5 space-y-3 text-xs">
          {activeStep === 'case' && (
            <>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold text-[var(--wl-text)]">
                    Case Silhouette &amp; Envelope
                  </h3>
                  <div className="flex items-center gap-2 text-[10px] text-[var(--wl-text-muted)]">
                    <span className="inline-flex items-center gap-0.5">
                      Inner H <InfoTip termId="inner_h" />
                    </span>
                    <span className="inline-flex items-center gap-0.5">
                      Cavity <InfoTip termId="cavity" />
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {CASE_CATALOG.map((c) => {
                    const selected = design.caseId === c.id
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => updateDesign({ caseId: c.id as CaseCatalogId })}
                        className={`rounded-lg border p-2.5 text-left transition ${
                          selected
                            ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/12'
                            : 'border-[var(--wl-border)] bg-[var(--wl-surface-alt)] hover:border-[var(--wl-accent-tech)]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[var(--wl-text)]">{c.name}</span>
                          <span className="font-mono text-[11px] text-[var(--wl-accent)]">
                            {formatCost(c.priceUsd, c.priceInr)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-[var(--wl-text-muted)]">{c.subtitle}</p>
                        <div className="mt-1 font-mono text-[10px] text-[var(--wl-text-muted)]">
                          Inner H: {c.innerHeightMm} mm ·{' '}
                          {c.shape === 'round'
                            ? `Cavity Ø ${c.cavityDiameterMm} mm`
                            : `Cavity ${c.cavityWidthMm}×${c.cavityLengthMm} mm`}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <h3 className="font-semibold text-[var(--wl-text)]">Case Finish (PBR)</h3>
                <div className="grid grid-cols-2 gap-1.5">
                  {CASE_FINISH_OPTIONS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => updateDesign({ caseFinish: f.id })}
                      className={`inline-flex items-center gap-2 rounded-md border px-2.5 py-2 text-left text-[11px] font-medium ${
                        design.caseFinish === f.id
                          ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/15 text-[var(--wl-text)]'
                          : 'border-[var(--wl-border)] bg-[var(--wl-surface-alt)] text-[var(--wl-text-muted)]'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/20"
                        style={{ backgroundColor: f.hex }}
                      />
                      {f.name}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeStep === 'movement' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="inline-flex items-center gap-1.5 font-semibold text-[var(--wl-text)]">
                  Calibre Selection
                  <InfoTip termId="crown_stem" />
                </h3>
                {!design.compatibleOnly && (
                  <span className="text-[10px] text-amber-400">
                    All calibres unlocked for collision testing
                  </span>
                )}
              </div>
              {MOVEMENT_CATALOG.map((m) => {
                const selected = design.movementId === m.id
                const clearanceNeeded =
                  m.id === 'cb_q02' || m.engineType === 'quartz'
                    ? 0.85
                    : m.isUltraThin || m.id === 'cb_288'
                      ? 0.9
                      : m.isChronograph
                        ? 1.1
                        : 1.5
                const heightTooTall = m.heightMm + 0.4 + clearanceNeeded > caseItem.innerHeightMm
                const widthTooWide =
                  m.shape === 'round' &&
                  caseItem.shape === 'round' &&
                  (m.diameterMm ?? 27.4) + 0.6 > (caseItem.cavityDiameterMm ?? 28.4)
                const incompatible =
                  m.shape !== caseItem.shape || heightTooTall || widthTooWide
                const dimmed = design.compatibleOnly && incompatible

                return (
                  <button
                    key={m.id}
                    type="button"
                    disabled={dimmed}
                    onClick={() => updateDesign({ movementId: m.id as MovementCatalogId })}
                    className={`w-full rounded-lg border p-2.5 text-left transition ${
                      selected
                        ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/12'
                        : incompatible
                          ? 'border-amber-500/40 bg-[var(--wl-surface-alt)] opacity-60 hover:opacity-95'
                          : 'border-[var(--wl-border)] bg-[var(--wl-surface-alt)] hover:border-[var(--wl-accent-tech)]'
                    } ${dimmed ? 'cursor-not-allowed' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[var(--wl-text)]">{m.name}</span>
                      <div className="flex items-center gap-1.5">
                        {incompatible && (
                          <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[9px] font-semibold text-amber-400">
                            Incompatible
                          </span>
                        )}
                        <span className="font-mono text-[11px] text-[var(--wl-accent)]">
                          {formatCost(m.priceUsd, m.priceInr)}
                        </span>
                      </div>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[var(--wl-text-muted)]">{m.subtitle}</p>
                    <div className="mt-1 font-mono text-[10px] text-[var(--wl-text-muted)]">
                      {m.shape === 'round'
                        ? `Ø ${m.diameterMm} mm`
                        : `${m.widthMm}×${m.lengthMm} mm`}{' '}
                      · H {m.heightMm} mm · Posts {m.handPostsMm.hour}/{m.handPostsMm.minute} mm
                    </div>
                  </button>
                )
              })}
            </div>
          )}

          {activeStep === 'dial' && (
            <div className="space-y-3">
              <div>
                <h3 className="mb-1.5 inline-flex items-center gap-1.5 font-semibold text-[var(--wl-text)]">
                  Dial Finish ({DIAL_CATALOG.length} Curated Textures)
                  <InfoTip termId="rehaut" />
                </h3>
                <div className="grid grid-cols-2 gap-1.5">
                  {DIAL_CATALOG.map((d) => {
                    const shapeOk = d.supportedShapes.includes(caseItem.shape)
                    const dimmed = design.compatibleOnly && !shapeOk
                    return (
                      <button
                        key={d.id}
                        type="button"
                        disabled={dimmed}
                        onClick={() => updateDesign({ dialId: d.id as DialFinishId })}
                        className={`rounded-lg border p-2 text-left transition ${
                          design.dialId === d.id
                            ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/12'
                            : !shapeOk
                              ? 'border-amber-500/40 bg-[var(--wl-surface-alt)] opacity-55'
                              : 'border-[var(--wl-border)] bg-[var(--wl-surface-alt)] hover:border-[var(--wl-accent-tech)]'
                        } ${dimmed ? 'cursor-not-allowed' : ''}`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className="h-3 w-3 shrink-0 rounded-full border border-white/20"
                            style={{ backgroundColor: d.baseHex }}
                          />
                          <span className="truncate font-semibold text-[var(--wl-text)]">
                            {d.name}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-[10px] text-[var(--wl-text-muted)]">
                          {d.subtitle}
                        </p>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="mb-1 block text-[10px] font-medium text-[var(--wl-text-muted)]">
                    Index Style
                  </span>
                  <div className="grid grid-cols-2 gap-1">
                    {(['baton', 'roman', 'arabic', 'sterile'] as DialIndexStyle[]).map((idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => updateDesign({ indexStyle: idx })}
                        className={`rounded border py-1 text-[10px] font-medium capitalize ${
                          design.indexStyle === idx
                            ? 'border-[var(--wl-accent-tech)] bg-[var(--wl-accent-tech)]/15 text-[var(--wl-accent-tech)]'
                            : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
                        }`}
                      >
                        {idx}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="mb-1 inline-flex items-center gap-1 text-[10px] font-medium text-[var(--wl-text-muted)]">
                    Dial Size Profile
                    <InfoTip termId="dial_seat" />
                  </span>
                  <div className="space-y-1">
                    {DIAL_SIZE_PROFILES.map((p) => {
                      const mismatch = p.shape !== caseItem.shape
                      if (design.compatibleOnly && mismatch) return null
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => updateDesign({ dialSizeProfile: p.id as DialSizeProfileId })}
                          className={`w-full rounded border px-2 py-1 text-left text-[10px] font-mono ${
                            design.dialSizeProfile === p.id
                              ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/15 text-[var(--wl-accent)]'
                              : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
                          }`}
                        >
                          {p.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <label className="inline-flex cursor-pointer items-center gap-2 rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-2.5 py-1.5 text-[11px] text-[var(--wl-text)]">
                  <input
                    type="checkbox"
                    checked={design.showDateWindow}
                    onChange={(ev) => updateDesign({ showDateWindow: ev.target.checked })}
                    className="accent-[var(--wl-accent)]"
                  />
                  3 o’clock Date Window Frame
                </label>

                {caseItem.shape === 'round' && (
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-2.5 py-1.5 text-[11px] text-[var(--wl-text)]">
                    <input
                      type="checkbox"
                      disabled={!design.showDateWindow}
                      checked={design.showDateMagnifier && design.showDateWindow}
                      onChange={(ev) =>
                        updateDesign({ showDateMagnifier: ev.target.checked })
                      }
                      className="accent-[var(--wl-accent)] disabled:opacity-40"
                    />
                    2.5× Date Magnifier Lens (3h)
                  </label>
                )}
              </div>
            </div>
          )}

          {activeStep === 'logo' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--wl-text)]">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--wl-accent)]" />
                  Custom Dial Signature (Unlocked Free)
                </span>
                <label className="inline-flex cursor-pointer items-center gap-1 text-[10px] text-[var(--wl-accent-tech)]">
                  <input
                    type="checkbox"
                    checked={design.showSafeZones}
                    onChange={(ev) => updateDesign({ showSafeZones: ev.target.checked })}
                    className="accent-[var(--wl-accent-tech)]"
                  />
                  Safe-Zone Guides
                </label>
              </div>

              <label
                onDragOver={(ev) => ev.preventDefault()}
                onDrop={handleDropLogo}
                className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-[var(--wl-accent)]/60 bg-[var(--wl-surface-alt)] p-3 text-center transition hover:bg-[var(--wl-accent)]/10"
              >
                <Upload className="h-4 w-4 text-[var(--wl-accent)]" />
                <span className="mt-1 text-[11px] font-medium text-[var(--wl-text)]">
                  Drop transparent PNG / WebP / JPG (&le; 2 MB) or click to upload
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(ev) => handleLogoFile(ev.target.files?.[0])}
                  className="hidden"
                />
              </label>

              {uploadError && (
                <p className="text-[11px] text-[#E75B55]">{uploadError}</p>
              )}

              {design.logoDataUrl && (
                <div className="space-y-2 rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 font-semibold text-[var(--wl-text)]">
                      <ImageIcon className="h-3.5 w-3.5 text-[var(--wl-accent-tech)]" />
                      PNG Transforms &amp; Foil Tint
                    </span>
                    <button
                      type="button"
                      onClick={() => updateDesign({ logoDataUrl: null })}
                      className="text-[10px] text-[#E75B55] hover:underline"
                    >
                      Remove PNG
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[10px]">
                    <label>
                      X Pos ({design.logoTransform.x}%)
                      <input
                        type="range"
                        min={-100}
                        max={100}
                        value={design.logoTransform.x}
                        onChange={(ev) => updateLogoTransform({ x: Number(ev.target.value) })}
                        className="w-full accent-[var(--wl-accent)]"
                      />
                    </label>
                    <label>
                      Y Pos ({design.logoTransform.y}%)
                      <input
                        type="range"
                        min={-100}
                        max={100}
                        value={design.logoTransform.y}
                        onChange={(ev) => updateLogoTransform({ y: Number(ev.target.value) })}
                        className="w-full accent-[var(--wl-accent)]"
                      />
                    </label>
                    <label>
                      Scale ({design.logoTransform.scale}%)
                      <input
                        type="range"
                        min={15}
                        max={150}
                        value={design.logoTransform.scale}
                        onChange={(ev) => updateLogoTransform({ scale: Number(ev.target.value) })}
                        className="w-full accent-[var(--wl-accent)]"
                      />
                    </label>
                    <label>
                      Rotate ({design.logoTransform.rotation}°)
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        value={design.logoTransform.rotation}
                        onChange={(ev) => updateLogoTransform({ rotation: Number(ev.target.value) })}
                        className="w-full accent-[var(--wl-accent)]"
                      />
                    </label>
                    <label className="col-span-2">
                      Opacity ({design.logoTransform.opacity}%)
                      <input
                        type="range"
                        min={20}
                        max={100}
                        value={design.logoTransform.opacity}
                        onChange={(ev) => updateLogoTransform({ opacity: Number(ev.target.value) })}
                        className="w-full accent-[var(--wl-accent)]"
                      />
                    </label>
                  </div>

                  <div>
                    <span className="mb-1 block text-[10px] text-[var(--wl-text-muted)]">
                      Metallic / Ink Foil Tint
                    </span>
                    <div className="grid grid-cols-3 gap-1">
                      {FOIL_TINT_OPTIONS.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => updateLogoTransform({ tint: t.id })}
                          className={`inline-flex items-center gap-1 rounded border px-1.5 py-1 text-[10px] ${
                            design.logoTransform.tint === t.id
                              ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/15 text-[var(--wl-text)]'
                              : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
                          }`}
                        >
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/25"
                            style={{ background: t.swatch }}
                          />
                          <span className="truncate">{t.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Custom 2-Line Dial Text Editor */}
              <div className="space-y-2 rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-2.5">
                <span className="inline-flex items-center gap-1 font-semibold text-[var(--wl-text)]">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[var(--wl-accent-tech)]" />
                  Custom Dial Text &amp; Arc
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    type="text"
                    placeholder="Line 1 (e.g. CALIBREBENCH)"
                    value={design.dialText.line1}
                    onChange={(ev) => updateDialText({ line1: ev.target.value })}
                    className="rounded border border-[var(--wl-border)] bg-[var(--wl-surface)] px-2 py-1 text-[11px] text-[var(--wl-text)]"
                  />
                  <input
                    type="text"
                    placeholder="Line 2 (e.g. AUTOMATIC)"
                    value={design.dialText.line2}
                    onChange={(ev) => updateDialText({ line2: ev.target.value })}
                    className="rounded border border-[var(--wl-border)] bg-[var(--wl-surface)] px-2 py-1 text-[11px] text-[var(--wl-text)]"
                  />
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {(
                    [
                      ['sans', 'Sans'],
                      ['serif', 'Serif'],
                      ['script', 'Script'],
                      ['mono', 'Mono'],
                    ] as Array<[DialTextFont, string]>
                  ).map(([fId, label]) => (
                    <button
                      key={fId}
                      type="button"
                      onClick={() => updateDialText({ font: fId })}
                      className={`rounded border py-1 text-[10px] ${
                        design.dialText.font === fId
                          ? 'border-[var(--wl-accent-tech)] bg-[var(--wl-accent-tech)]/15 text-[var(--wl-accent-tech)]'
                          : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-2 text-[10px]">
                  <label>
                    Size ({design.dialText.size})
                    <input
                      type="range"
                      min={18}
                      max={54}
                      value={design.dialText.size}
                      onChange={(ev) => updateDialText({ size: Number(ev.target.value) })}
                      className="w-full accent-[var(--wl-accent)]"
                    />
                  </label>
                  <label>
                    Y Offset ({design.dialText.yOffset}%)
                    <input
                      type="range"
                      min={-75}
                      max={75}
                      value={design.dialText.yOffset}
                      onChange={(ev) => updateDialText({ yOffset: Number(ev.target.value) })}
                      className="w-full accent-[var(--wl-accent)]"
                    />
                  </label>
                  <label>
                    Arc ({design.dialText.arc})
                    <input
                      type="range"
                      min={-100}
                      max={100}
                      value={design.dialText.arc}
                      onChange={(ev) => updateDialText({ arc: Number(ev.target.value) })}
                      className="w-full accent-[var(--wl-accent)]"
                    />
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-[var(--wl-text-muted)]">Text Ink:</span>
                  {['#E8EEF5', '#E2BE72', '#D59E8C', '#181A1F', '#F06449'].map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => updateDialText({ color: hex })}
                      className={`h-4 w-4 rounded-full border ${
                        design.dialText.color === hex
                          ? 'ring-2 ring-[var(--wl-accent)]'
                          : 'border-white/25'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeStep === 'hands' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-1.5">
                {HAND_SHAPE_CATALOG.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => updateDesign({ handShape: h.id as HandShapeId })}
                    className={`rounded-lg border p-2 text-left transition ${
                      design.handShape === h.id
                        ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/12'
                        : 'border-[var(--wl-border)] bg-[var(--wl-surface-alt)] hover:border-[var(--wl-accent-tech)]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[var(--wl-text)]">{h.name}</span>
                      <span className="font-mono text-[10px] text-[var(--wl-accent)]">
                        {formatCost(h.priceUsd, h.priceInr)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[10px] text-[var(--wl-text-muted)]">{h.subtitle}</p>
                  </button>
                ))}
              </div>

              <div>
                <span className="mb-1 block text-[10px] font-medium text-[var(--wl-text-muted)]">
                  Hand Finish (Synced with Lab &amp; Bench)
                </span>
                <div className="grid grid-cols-2 gap-1">
                  {HAND_FINISH_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setHandFinish(opt.id)}
                      className={`inline-flex items-center gap-1.5 rounded border px-2 py-1 text-[10px] font-medium ${
                        handFinish === opt.id
                          ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/15 text-[var(--wl-text)]'
                          : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/20"
                        style={{
                          background: `linear-gradient(135deg, ${opt.colors.hourMinuteBody} 55%, ${opt.colors.secondsTip} 55%)`,
                        }}
                      />
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] p-2.5">
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-[var(--wl-text)]">
                  <input
                    type="checkbox"
                    checked={design.showSecondsHand}
                    onChange={(ev) => updateDesign({ showSecondsHand: ev.target.checked })}
                    className="accent-[var(--wl-accent)]"
                  />
                  Include Sweep Seconds Hand
                </label>

                <div className="flex items-center gap-1">
                  <InfoTip termId="hand_pinion_bore" />
                  {(['cb_std', 'quartz'] as HandPostSpecId[]).map((post) => (
                    <button
                      key={post}
                      type="button"
                      disabled={design.compatibleOnly && post !== movement.handPostFamily}
                      onClick={() => updateDesign({ handPostFamily: post })}
                      className={`rounded border px-2 py-0.5 font-mono text-[10px] ${
                        design.handPostFamily === post
                          ? 'border-[var(--wl-accent-tech)] bg-[var(--wl-accent-tech)]/15 text-[var(--wl-accent-tech)]'
                          : 'border-[var(--wl-border)] text-[var(--wl-text-muted)]'
                      } disabled:opacity-40`}
                    >
                      {post === 'cb_std' ? '1.50/0.89 mm' : '1.20/0.70 mm'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeStep === 'bezel' && (
            <div className="space-y-3">
              {bezelLocked && (
                <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 text-[11px] text-amber-300">
                  <Lock className="mr-1 inline h-3.5 w-3.5" />
                  Rotating dive bezels, tachymeters, and separate chapter rings are locked on{' '}
                  <strong>{caseItem.name}</strong>. Switch to <strong>Scalloped Diver 41 mm</strong>,{' '}
                  <strong>Racing Chrono 39 mm</strong>, or <strong>Round Diver 40 mm</strong> to customize.
                </div>
              )}

              <div>
                <h3 className="mb-1.5 font-semibold text-[var(--wl-text)]">Bezel Insert</h3>
                <div className="grid grid-cols-2 gap-1.5">
                  {BEZEL_CATALOG.map((b) => {
                    const lockedOpt =
                      !caseItem.supportsBezel &&
                      b.id !== 'bezel_smooth' &&
                      !(caseItem.supportsFlutedBezel && b.id === 'bezel_fluted') &&
                      !(caseItem.supportsTachymeter && b.id === 'bezel_tachymeter')
                    return (
                      <button
                        key={b.id}
                        type="button"
                        disabled={design.compatibleOnly && lockedOpt}
                        onClick={() => updateDesign({ bezelId: b.id as BezelCatalogId })}
                        className={`rounded-lg border p-2 text-left ${
                          design.bezelId === b.id
                            ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/12'
                            : 'border-[var(--wl-border)] bg-[var(--wl-surface-alt)]'
                        } disabled:opacity-40`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[var(--wl-text)]">{b.name}</span>
                          <span className="font-mono text-[10px] text-[var(--wl-accent)]">
                            {formatCost(b.priceUsd, b.priceInr)}
                          </span>
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <h3 className="mb-1.5 font-semibold text-[var(--wl-text)]">Chapter Ring</h3>
                <div className="grid grid-cols-1 gap-1.5">
                  {CHAPTER_RING_CATALOG.map((r) => {
                    const lockedOpt = !caseItem.supportsChapterRing && r.id !== 'ring_none'
                    return (
                      <button
                        key={r.id}
                        type="button"
                        disabled={design.compatibleOnly && lockedOpt}
                        onClick={() => updateDesign({ chapterRingId: r.id as ChapterRingId })}
                        className={`flex items-center justify-between rounded-lg border px-2.5 py-2 text-left ${
                          design.chapterRingId === r.id
                            ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/12'
                            : 'border-[var(--wl-border)] bg-[var(--wl-surface-alt)]'
                        } disabled:opacity-40`}
                      >
                        <span className="font-medium text-[var(--wl-text)]">{r.name}</span>
                        <span className="font-mono text-[10px] text-[var(--wl-accent)]">
                          {formatCost(r.priceUsd, r.priceInr)}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          {activeStep === 'strap' && (
            <div className="space-y-2">
              <h3 className="inline-flex items-center gap-1.5 font-semibold text-[var(--wl-text)]">
                Strap / Bracelet (Case Lugs: {caseItem.lugWidthMm} mm)
                <InfoTip termId="lug" />
              </h3>
              {STRAP_CATALOG.map((s) => {
                const diff = Math.abs(s.widthMm - caseItem.lugWidthMm)
                const mismatch = diff > 0
                const dimmed = design.compatibleOnly && mismatch
                return (
                  <button
                    key={s.id}
                    type="button"
                    disabled={dimmed}
                    onClick={() => updateDesign({ strapId: s.id as StrapCatalogId })}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg border p-2.5 text-left transition ${
                      design.strapId === s.id
                        ? 'border-[var(--wl-accent)] bg-[var(--wl-accent)]/12'
                        : mismatch
                          ? 'border-amber-500/40 bg-[var(--wl-surface-alt)] opacity-60'
                          : 'border-[var(--wl-border)] bg-[var(--wl-surface-alt)] hover:border-[var(--wl-accent-tech)]'
                    } disabled:cursor-not-allowed`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded border border-white/20"
                        style={{ backgroundColor: s.primaryHex }}
                      />
                      <div>
                        <div className="font-semibold text-[var(--wl-text)]">{s.name}</div>
                        <div className="text-[10px] text-[var(--wl-text-muted)]">
                          {s.widthMm} mm · {s.material}
                          {mismatch ? ` · ${diff} mm lug delta` : ' · Exact lug fit'}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-[var(--wl-accent)]">
                      {formatCost(s.priceUsd, s.priceInr)}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </div>
        </div>
      </aside>

      {/* Review & Export BOM Modal */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="wl-pop-in max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[var(--wl-border)] bg-[var(--wl-surface)] p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-[var(--wl-text)]">
                  Build Review &amp; Export BOM
                </h2>
                <p className="text-xs text-[var(--wl-text-muted)]">
                  Representative showcase specs &amp; approximate cost (~)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowExportModal(false)}
                className="rounded p-1 text-[var(--wl-text-muted)] hover:text-[var(--wl-text)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-hidden rounded-lg border border-[var(--wl-border)] text-xs">
              <table className="w-full text-left">
                <thead className="bg-[var(--wl-surface-alt)] text-[10px] uppercase text-[var(--wl-text-muted)]">
                  <tr>
                    <th className="px-3 py-2">Category</th>
                    <th className="px-3 py-2">Selected Part</th>
                    <th className="px-3 py-2 text-right">Est.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--wl-border)]">
                  {[
                    ['Case', `${caseItem.name} (${design.caseFinish})`, formatCost(caseItem.priceUsd, caseItem.priceInr)],
                    ['Movement', movement.name, formatCost(movement.priceUsd, movement.priceInr)],
                    ['Dial', `${dialItem.name} · ${dialSize.label} (${design.indexStyle})`, formatCost(dialItem.priceUsd, dialItem.priceInr)],
                    ['Hands', `${handShape.name} · ${handFinish}`, formatCost(handShape.priceUsd, handShape.priceInr)],
                    ['Bezel / Ring', caseItem.supportsBezel ? `${bezel.name} / ${chapterRing.name}` : 'Integrated Fixed', formatCost(caseItem.supportsBezel ? bezel.priceUsd + chapterRing.priceUsd : 0, caseItem.supportsBezel ? bezel.priceInr + chapterRing.priceInr : 0)],
                    ['Strap', strap.name, formatCost(strap.priceUsd, strap.priceInr)],
                    ['Custom Signature', design.logoDataUrl ? `PNG (${design.logoTransform.tint})` : design.dialText.line1 || 'None', 'Free'],
                  ].map(([cat, part, price]) => (
                    <tr key={cat}>
                      <td className="px-3 py-2 font-medium text-[var(--wl-text-muted)]">{cat}</td>
                      <td className="px-3 py-2 text-[var(--wl-text)]">{part}</td>
                      <td className="px-3 py-2 text-right font-mono text-[var(--wl-accent)]">{price}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-1.5 text-xs">
              <h3 className="font-semibold text-[var(--wl-text)]">Fit-Validation Breakdown</h3>
              {compatibility.results.map((r) => (
                <div
                  key={r.id}
                  className="flex items-start justify-between gap-2 rounded border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-2.5 py-1.5 text-[11px]"
                >
                  <div>
                    <strong
                      className={
                        r.severity === 'error'
                          ? 'text-[#E75B55]'
                          : r.severity === 'warning'
                            ? 'text-amber-400'
                            : 'text-[#10B981]'
                      }
                    >
                      {r.severity.toUpperCase()}
                    </strong>{' '}
                    — {r.detail}
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-[var(--wl-text-muted)]">
                    {r.actualValue}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={exportBuildJson}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-3 py-1.5 text-xs font-medium text-[var(--wl-text)] hover:border-[var(--wl-accent)]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Build Spec (JSON)
                </button>
                <button
                  type="button"
                  onClick={exportSnapshotPng}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--wl-border)] bg-[var(--wl-surface-alt)] px-3 py-1.5 text-xs font-medium text-[var(--wl-text)] hover:border-[var(--wl-accent)]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Snapshot (PNG)
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setShowExportModal(false)
                  setActiveTab('test')
                }}
                className="inline-flex items-center gap-1.5 rounded-md bg-[var(--wl-accent)] px-3.5 py-1.5 text-xs font-semibold text-[#121417] hover:brightness-105"
              >
                Continue to Test Lab
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
        </div>
      )}
    </div>
  )
}

export default CustomStudio
