/**
 * Procedural Three.js Exterior Renderer for any validated `CustomExteriorSpec`.
 *
 * Architectural rules followed:
 * - Strictly XZ-plane horizontal (`rotation.x = -Math.PI / 2` or oriented vertically on Y)
 * - Overlapping contoured lugs welded seamlessly into case flanks + solid steel spring bars
 * - UV-normalized dial face (`ShapeGeometry` normalized `[0..1]`, never raw `ExtrudeGeometry` UVs)
 * - Non-Z-fighting hand stack with strict Y elevation clearance
 * - Instanced flutes / notches via `<Instances>` + `<Instance>` and full disposal on rebuild/unmount
 */

import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Instance, Instances, Lightformer, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import { findCaliber, type LearnableCaliberId } from '../data/calibers'
import { drawCustomExterior2D } from '../engine/exteriorRender2D'
import { computeGearPose, type BeatRateVph } from '../engine/kinematics'
import { useWatchStore } from '../store/watchStore'
import type {
  CustomExteriorSpec,
  ExteriorCaseShape,
  ExteriorHandStyle,
} from '../types/exteriorGraph'
import {
  createWatchHandGeometry,
  disposeGeometries,
} from './gearGeometry'
import { DedicatedMovement3D } from './movements'
import {
  SapphireExhibitionGlass,
  WorkbenchGrounding,
} from './MovementParts3D'
import { WebGLViewportGuard } from './WebGLViewportGuard'

function buildCaseShape2D(
  shape: ExteriorCaseShape,
  halfW: number,
  halfL: number,
  cornerRadius: number,
): THREE.Shape {
  const s = new THREE.Shape()
  if (shape === 'round') {
    s.absarc(0, 0, halfW, 0, Math.PI * 2, false)
    return s
  }
  if (shape === 'octagonal') {
    const ch = Math.max(halfW * 0.22, Math.min(halfW * 0.52, (0.28 + cornerRadius * 0.24) * halfW))
    const hL = Math.max(halfW, halfL * 0.92)
    s.moveTo(-halfW + ch, -hL)
    s.lineTo(halfW - ch, -hL)
    s.lineTo(halfW, -hL + ch)
    s.lineTo(halfW, hL - ch)
    s.lineTo(halfW - ch, hL)
    s.lineTo(-halfW + ch, hL)
    s.lineTo(-halfW, hL - ch)
    s.lineTo(-halfW, -hL + ch)
    s.closePath()
    return s
  }
  if (shape === 'tonneau') {
    const topW = halfW * 0.72
    const bulge = halfW * (0.14 + cornerRadius * 0.14)
    s.moveTo(-topW, -halfL)
    s.quadraticCurveTo(0, -halfL - 1.4, topW, -halfL)
    s.quadraticCurveTo(halfW + bulge, 0, topW, halfL)
    s.quadraticCurveTo(0, halfL + 1.4, -topW, halfL)
    s.quadraticCurveTo(-halfW - bulge, 0, -topW, -halfL)
    s.closePath()
    return s
  }
  if (shape === 'cushion') {
    const r = Math.max(2.5, (0.26 + cornerRadius * 0.42) * halfW)
    const bulge = halfW * 0.08
    const hL = Math.max(halfW, halfL * 0.94)
    s.moveTo(-halfW + r, -hL)
    s.quadraticCurveTo(0, -hL - bulge, halfW - r, -hL)
    s.quadraticCurveTo(halfW, -hL, halfW, -hL + r)
    s.quadraticCurveTo(halfW + bulge, 0, halfW, hL - r)
    s.quadraticCurveTo(halfW, hL, halfW - r, hL)
    s.quadraticCurveTo(0, hL + bulge, -halfW + r, hL)
    s.quadraticCurveTo(-halfW, hL, -halfW, hL - r)
    s.quadraticCurveTo(-halfW - bulge, 0, -halfW, -hL + r)
    s.quadraticCurveTo(-halfW, -hL, -halfW + r, -hL)
    s.closePath()
    return s
  }
  // brancard
  const rad = Math.max(1.2, (0.08 + cornerRadius * 0.28) * halfW)
  s.moveTo(-halfW + rad, -halfL)
  s.lineTo(halfW - rad, -halfL)
  s.quadraticCurveTo(halfW, -halfL, halfW, -halfL + rad)
  s.lineTo(halfW, halfL - rad)
  s.quadraticCurveTo(halfW, halfL, halfW - rad, halfL)
  s.lineTo(-halfW + rad, halfL)
  s.quadraticCurveTo(-halfW, halfL, -halfW, halfL - rad)
  s.lineTo(-halfW, -halfL + rad)
  s.quadraticCurveTo(-halfW, -halfL, -halfW + rad, -halfL)
  s.closePath()
  return s
}

function buildHollowExtrude(
  outerShape: THREE.Shape,
  holeShape: THREE.Shape,
  depth: number,
  bevelSize = 0.22,
): THREE.BufferGeometry {
  const holePath = new THREE.Path(holeShape.getPoints(48))
  // Reverse points so hole winds opposite to outer shape
  const reversed = holePath.getPoints(48).reverse()
  const revPath = new THREE.Path()
  revPath.setFromPoints(reversed)
  revPath.closePath()
  outerShape.holes.push(revPath)

  const geom = new THREE.ExtrudeGeometry(outerShape, {
    depth,
    bevelEnabled: bevelSize > 0,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 2,
    curveSegments: 48,
  })
  geom.rotateX(-Math.PI / 2)
  geom.translate(0, -depth * 0.5, 0)
  geom.computeVertexNormals()
  return geom
}

function buildNormalizedDialPlane(
  shape: ExteriorCaseShape,
  halfW: number,
  halfH: number,
  cornerRadius: number,
  openHeart: boolean,
): THREE.BufferGeometry {
  const s = buildCaseShape2D(shape, halfW, halfH, cornerRadius)
  if (openHeart && shape === 'round') {
    const h = new THREE.Path()
    // rotateX(-Math.PI / 2) maps XY (x, -y) -> XZ (x, +y), so 6h (+Z) lives at y = -halfH * 0.58
    h.absarc(0, -halfH * 0.58, halfW * 0.26, 0, Math.PI * 2, true)
    s.holes.push(h)
  }
  const geom = new THREE.ShapeGeometry(s, 56)
  const posAttr = geom.attributes.position
  const uvs = new Float32Array(posAttr.count * 2)
  const wSpan = Math.max(0.1, halfW * 2)
  const hSpan = Math.max(0.1, halfH * 2)
  for (let i = 0; i < posAttr.count; i += 1) {
    const px = posAttr.getX(i)
    const py = posAttr.getY(i)
    uvs[i * 2] = (px + halfW) / wSpan
    uvs[i * 2 + 1] = (py + halfH) / hSpan
  }
  geom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  geom.rotateX(-Math.PI / 2)
  geom.computeVertexNormals()
  return geom
}

function buildCurvedLugGeometry(
  zRoot: number,
  zTip: number,
  lugThickness: number,
  hornWidth: number,
): THREE.BufferGeometry {
  const s = new THREE.Shape()
  const halfT = lugThickness * 0.36
  s.moveTo(zRoot, halfT)
  s.quadraticCurveTo((zRoot + zTip) * 0.55, halfT * 0.88, zTip, -0.35)
  s.lineTo(zTip - 0.15, -1.25)
  s.quadraticCurveTo((zRoot + zTip) * 0.5, -halfT * 1.15, zRoot, -halfT * 1.05)
  s.closePath()
  const geom = new THREE.ExtrudeGeometry(s, {
    depth: hornWidth,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.12,
    bevelSegments: 2,
    curveSegments: 14,
  })
  geom.rotateY(-Math.PI / 2)
  geom.translate(hornWidth * 0.5, 0, 0)
  geom.computeVertexNormals()
  return geom
}

function buildCustomHandShape(
  style: ExteriorHandStyle,
  length: number,
  width: number,
  tail: number,
): THREE.BufferGeometry {
  // Reuse verified hand builder shapes directly mapped cleanly (-Z tip / +Z tail after rotateX(PI/2))
  if (style === 'baton') {
    return createWatchHandGeometry(length, width, width * 0.72, tail, 0.11, false)
  }
  if (style === 'sword') {
    return createWatchHandGeometry(length, width * 0.78, width * 0.34, tail, 0.11, false)
  }
  if (style === 'dauphine') {
    return createWatchHandGeometry(length, width * 1.18, 0.08, tail, 0.11, true)
  }
  const s = new THREE.Shape()
  if (style === 'leaf') {
    s.moveTo(0, tail)
    s.lineTo(-width * 0.35, 0)
    s.quadraticCurveTo(-width * 0.65, -length * 0.42, 0, -length)
    s.quadraticCurveTo(width * 0.65, -length * 0.42, width * 0.35, 0)
    s.closePath()
  } else if (style === 'alpha') {
    s.moveTo(-width * 0.4, tail)
    s.lineTo(-width * 0.65, -length * 0.16)
    s.lineTo(0, -length)
    s.lineTo(width * 0.65, -length * 0.16)
    s.lineTo(width * 0.4, tail)
    s.closePath()
  } else {
    // ring_pointer
    s.moveTo(-width * 0.36, tail)
    s.lineTo(-width * 0.32, -length * 0.6)
    s.lineTo(-width * 0.72, -length * 0.72)
    s.lineTo(0, -length)
    s.lineTo(width * 0.72, -length * 0.72)
    s.lineTo(width * 0.32, -length * 0.6)
    s.lineTo(width * 0.36, tail)
    s.closePath()
  }
  const geom = new THREE.ExtrudeGeometry(s, {
    depth: 0.11,
    bevelEnabled: false,
    curveSegments: 14,
  })
  geom.rotateX(Math.PI / 2)
  geom.translate(0, 0.055, 0)
  geom.computeVertexNormals()
  return geom
}

function ExteriorCameraRig({ viewSide }: { viewSide: 'front' | 'caseback' }) {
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

function CustomExteriorScene3D({
  spec,
  dialTexture,
  viewSide,
  showCrystal,
  lumeMode,
}: {
  spec: CustomExteriorSpec
  dialTexture: THREE.CanvasTexture | null
  viewSide: 'front' | 'caseback'
  showCrystal: boolean
  lumeMode: boolean
}) {
  const theme = useWatchStore((s) => s.theme)
  const qualityMode = useWatchStore((s) => s.qualityMode)
  const materialMode = useWatchStore((s) => s.materialMode)
  const activeCaliberId = useWatchStore((s) => s.activeCaliberId)
  const customBlueprint = useWatchStore((s) => s.customBlueprint)
  const { gl } = useThree()

  const { case: cSpec, bezel, crown, dial, indices, hands, strap, crystal } = spec
  const isRound = cSpec.shape === 'round'
  const halfW = cSpec.widthMm / 2
  const halfCaseL = isRound
    ? halfW
    : cSpec.shape === 'brancard' || cSpec.shape === 'tonneau'
      ? cSpec.lugToLugMm * 0.44
      : halfW * 1.02
  const halfL2L = cSpec.lugToLugMm / 2
  const caseThick = Math.min(8.2, Math.max(3.6, cSpec.thicknessMm * 0.56))
  const dialHalfW = isRound
    ? Math.max(8.5, halfW * (0.72 / Math.max(0.75, bezel.widthScale * 0.92)))
    : halfW * 0.78
  const dialHalfH = isRound ? dialHalfW : Math.max(dialHalfW, halfCaseL * 0.8)

  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping
    gl.toneMappingExposure = lumeMode ? 0.82 : 1.18
  }, [gl, lumeMode])

  const geos = useMemo(() => {
    const outerMid = buildCaseShape2D(cSpec.shape, halfW, halfCaseL, cSpec.cornerRadius)
    const holeMid = buildCaseShape2D(cSpec.shape, dialHalfW * 0.96, dialHalfH * 0.96, cSpec.cornerRadius)
    const midCase = buildHollowExtrude(outerMid, holeMid, caseThick, 0.24)

    const bezOuter = buildCaseShape2D(cSpec.shape, halfW * 0.97, halfCaseL * 0.97, cSpec.cornerRadius)
    const bezHole = buildCaseShape2D(cSpec.shape, dialHalfW * 1.01, dialHalfH * 1.01, cSpec.cornerRadius)
    const bezelRing = buildHollowExtrude(bezOuter, bezHole, 0.82, 0.16)

    const dialBackingShape = buildCaseShape2D(cSpec.shape, dialHalfW * 1.02, dialHalfH * 1.02, cSpec.cornerRadius)
    const dialBacking = new THREE.ExtrudeGeometry(dialBackingShape, {
      depth: 0.42,
      bevelEnabled: false,
      curveSegments: 48,
    })
    dialBacking.rotateX(-Math.PI / 2)
    dialBacking.computeVertexNormals()

    const dialFace = buildNormalizedDialPlane(
      cSpec.shape,
      dialHalfW,
      dialHalfH,
      cSpec.cornerRadius,
      dial.texture === 'open_heart',
    )

    const hornW = cSpec.lugStyle === 'integrated' ? cSpec.lugWidthMm * 0.85 : cSpec.lugStyle === 'stepped_brancard' ? 2.1 : 2.3
    const zRoot = isRound
      ? Math.sqrt(Math.max(9, halfW * halfW - (cSpec.lugWidthMm / 2) ** 2)) - 2.35
      : halfCaseL - 2.4
    const lug = buildCurvedLugGeometry(zRoot, halfL2L, caseThick, hornW)

    const wScale = hands.widthScale
    const hourHand = buildCustomHandShape(hands.style, dialHalfW * 0.56, 1.02 * wScale, 1.45)
    const minuteHand = buildCustomHandShape(hands.style, dialHalfW * 0.86, 0.78 * wScale, 1.85)
    const secondsHand = buildCustomHandShape('baton', dialHalfW * 0.92, 0.24 * wScale, 3.1)

    return {
      midCase,
      bezelRing,
      dialBacking,
      dialFace,
      lug,
      hourHand,
      minuteHand,
      secondsHand,
    }
  }, [
    cSpec.shape,
    halfW,
    halfCaseL,
    cSpec.cornerRadius,
    cSpec.lugStyle,
    cSpec.lugWidthMm,
    halfL2L,
    caseThick,
    dialHalfW,
    dialHalfH,
    bezel.widthScale,
    dial.texture,
    hands.style,
    hands.widthScale,
    isRound,
  ])

  useEffect(() => {
    return () => {
      disposeGeometries(Object.values(geos))
    }
  }, [geos])

  const hourRef = useRef<THREE.Group | null>(null)
  const minRef = useRef<THREE.Group | null>(null)
  const secRef = useRef<THREE.Group | null>(null)
  const openBalanceRef = useRef<THREE.Mesh | null>(null)

  useFrame((_, delta) => {
    const st = useWatchStore.getState()
    st.tickSimulation(delta)
    const updated = useWatchStore.getState()
    const cal = findCaliber(updated.activeCaliberId)
    const vph: BeatRateVph =
      updated.customBlueprint?.beatRateVph === 28800
        ? 28800
        : updated.customBlueprint?.beatRateVph === 25200
          ? 25200
          : updated.customBlueprint?.beatRateVph === 21600
            ? 21600
            : updated.beatRateVph

    const eng = updated.customBlueprint?.engineType ?? cal.engineType
    const pose = computeGearPose({
      phase: updated.phase,
      powerReservePct: updated.powerReservePct,
      beatRateVph: vph,
      crownPosition: 0,
      isPlaying: updated.isPlaying,
      speedMultiplier: 1,
      manualCrownAngleRad: 0,
      steppedEscapement: eng === 'mechanical',
      rotorAngleRad: updated.rotorAngleRad,
      engineType: eng,
    })

    if (hourRef.current) hourRef.current.rotation.y = -pose.hourWheelAngleRad
    if (minRef.current) minRef.current.rotation.y = -pose.centerWheelAngleRad
    if (secRef.current) {
      const sA =
        eng === 'quartz'
          ? pose.quartzSecondsAngleRad
          : eng === 'meca_quartz'
            ? pose.chronoSecondsAngleRad
            : pose.fourthWheelAngleRad
      secRef.current.rotation.y = -sA
    }
    if (openBalanceRef.current) {
      openBalanceRef.current.rotation.y = pose.balanceWheelAngleRad
    }
  })

  const dialBackTopY = caseThick * 0.5 - 0.14
  const dialSurfaceY = dialBackTopY + 0.03
  const crystalY = Math.max(dialSurfaceY + 0.78, caseThick * 0.5 + 0.92 + crystal.domeHeightMm * 0.45)
  const bg = lumeMode ? '#090B10' : theme === 'dark' ? '#121417' : '#F8F8F8'
  const fluteCount =
    qualityMode === 'eco' ? Math.min(48, bezel.fluteCount) : Math.min(96, bezel.fluteCount)
  const isMetalBracelet =
    strap.type === 'bracelet_3link' || strap.type === 'bracelet_5link'
  const lugHalfW = cSpec.lugWidthMm / 2
  const calId: LearnableCaliberId = customBlueprint
    ? customBlueprint.hasTourbillon
      ? 'cb_ot4'
      : customBlueprint.hasChrono
        ? 'cb_hc5'
        : customBlueprint.isEMGlide
          ? 'cb_eg72'
          : customBlueprint.isQuartz
            ? 'cb_q10'
            : customBlueprint.barrelCount === 2
              ? 'cb_252'
              : customBlueprint.hairspringType === 'blue_overcoil'
                ? 'cb_288'
                : customBlueprint.rotorStyle === 'skeleton_22k'
                  ? 'cb_33u'
                  : customBlueprint.rotorStyle === 'offcenter_guilloche'
                    ? 'cb_160r'
                    : 'cb_216'
    : activeCaliberId
  const crownX = halfW + 0.9 * crown.diameterScale

  return (
    <>
      <color attach="background" args={[bg]} />
      <ambientLight intensity={lumeMode ? 0.15 : theme === 'dark' ? 0.48 : 0.68} />
      <directionalLight
        position={[14, 26, 16]}
        intensity={lumeMode ? 0.34 : 2.35}
        castShadow={qualityMode !== 'eco'}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <directionalLight position={[-16, 10, -14]} intensity={lumeMode ? 0.18 : 0.95} color="#FFE8C8" />
      <directionalLight position={[0, -24, 12]} intensity={lumeMode ? 0.2 : 1.05} color="#E6F2FF" />

      <Environment resolution={qualityMode === 'eco' ? 128 : 256} frames={1}>
        <Lightformer form="rect" intensity={lumeMode ? 0.35 : 2.8} position={[0, 18, 0]} scale={[18, 18, 1]} rotation={[Math.PI / 2, 0, 0]} />
        <Lightformer form="rect" intensity={lumeMode ? 0.25 : 2.1} position={[-16, 8, 0]} scale={[18, 8, 1]} rotation={[0, Math.PI / 2, 0]} color="#FFF5E6" />
        <Lightformer form="rect" intensity={lumeMode ? 0.25 : 2.1} position={[16, 8, 0]} scale={[18, 8, 1]} rotation={[0, -Math.PI / 2, 0]} color="#E6F2FF" />
      </Environment>

      <ExteriorCameraRig viewSide={viewSide} />

      {!lumeMode && (
        <WorkbenchGrounding theme={theme} y={-caseThick * 0.5 - 6.6} radius={44} showHolderRing={false} />
      )}

      <group>
        {/* Mid-Case Housing */}
        <mesh geometry={geos.midCase} castShadow receiveShadow>
          <meshStandardMaterial
            color={cSpec.metalHex}
            metalness={cSpec.metalness}
            roughness={cSpec.roughness}
          />
        </mesh>

        {/* Seamless Contoured Lugs + Spring Bars */}
        {cSpec.lugStyle === 'integrated' ? (
          [-1, 1].map((zSign) => (
            <group key={`int_${zSign}`}>
              <mesh
                position={[0, -0.25, zSign * (halfCaseL + (halfL2L - halfCaseL) * 0.45)]}
                rotation={[zSign * 0.12, 0, 0]}
                castShadow
                receiveShadow
              >
                <boxGeometry args={[cSpec.lugWidthMm * 0.92, caseThick * 0.55, Math.max(2.6, halfL2L - halfCaseL + 1.8)]} />
                <meshStandardMaterial color={cSpec.metalHex} metalness={cSpec.metalness} roughness={cSpec.roughness} />
              </mesh>
              <mesh position={[0, -0.58, zSign * (halfL2L - 0.72)]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.35, 0.35, cSpec.lugWidthMm + 0.5, 14]} />
                <meshStandardMaterial color="#CBD5E1" metalness={0.88} roughness={0.22} />
              </mesh>
            </group>
          ))
        ) : (
          [-1, 1].map((zSign) => (
            <group key={`lug_pair_${zSign}`}>
              {[-1, 1].map((xSign) => (
                <mesh
                  key={`l_${xSign}_${zSign}`}
                  geometry={geos.lug}
                  position={[xSign * (lugHalfW + 1.05), 0, 0]}
                  scale={[1, 1, zSign]}
                  castShadow
                  receiveShadow
                >
                  <meshStandardMaterial
                    color={cSpec.metalHex}
                    metalness={cSpec.metalness}
                    roughness={cSpec.roughness}
                  />
                </mesh>
              ))}
              <mesh position={[0, -0.55, zSign * (halfL2L - 0.7)]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.35, 0.35, cSpec.lugWidthMm + 0.5, 14]} />
                <meshStandardMaterial color="#CBD5E1" metalness={0.88} roughness={0.22} />
              </mesh>
            </group>
          ))
        )}

        {/* Sculpted Crown Guards */}
        {cSpec.lugStyle === 'crown_guard' &&
          [-1, 1].map((zSign) => (
            <mesh key={`cg_${zSign}`} position={[halfW + 0.12, -0.08, zSign * 2.3]} rotation={[0, -zSign * 0.25, 0]} castShadow>
              <boxGeometry args={[2.1, caseThick * 0.54, 1.3]} />
              <meshStandardMaterial color={cSpec.metalHex} metalness={cSpec.metalness} roughness={cSpec.roughness} />
            </mesh>
          ))}

        {/* Top Bezel Ring */}
        <mesh geometry={geos.bezelRing} position={[0, caseThick * 0.5 + 0.38, 0]} castShadow>
          <meshPhysicalMaterial
            color={
              bezel.style === 'dive_60' || bezel.style === 'tachymeter'
                ? bezel.insertColorHex
                : bezel.colorHex
            }
            metalness={bezel.style === 'dive_60' || bezel.style === 'tachymeter' ? 0.26 : cSpec.metalness}
            roughness={bezel.style === 'dive_60' || bezel.style === 'tachymeter' ? 0.14 : Math.max(0.14, cSpec.roughness - 0.05)}
            clearcoat={bezel.style === 'dive_60' || bezel.style === 'tachymeter' ? 0.9 : 0.25}
          />
        </mesh>

        {/* Instanced Flutes / Coin-Edge Notches / Dive / Tachymeter Ticks */}
        {(bezel.style === 'fluted' || bezel.style === 'coin_edge') && isRound && (() => {
          const rPos = bezel.style === 'fluted' ? dialHalfW + (halfW - dialHalfW) * 0.45 : halfW - 0.1
          return (
            <Instances limit={96} position={[0, caseThick * 0.5 + (bezel.style === 'fluted' ? 0.78 : 0.28), 0]}>
              <boxGeometry args={bezel.style === 'fluted' ? [0.36, 0.44, 1.4] : [0.38, 0.85, 0.52]} />
              <meshStandardMaterial color={bezel.colorHex} metalness={0.92} roughness={0.14} />
              {Array.from({ length: fluteCount }).map((_, idx) => {
                const a = (idx / fluteCount) * Math.PI * 2
                return (
                  <Instance
                    key={idx}
                    position={[Math.sin(a) * rPos, 0, -Math.cos(a) * rPos]}
                    rotation={[0, -a, bezel.style === 'fluted' ? Math.PI / 4 : 0]}
                  />
                )
              })}
            </Instances>
          )
        })()}

        {(bezel.style === 'dive_60' || bezel.style === 'tachymeter') && isRound && (
          <group position={[0, caseThick * 0.5 + 0.9, 0]}>
            {bezel.style === 'dive_60' && bezel.lumePip && (
              <mesh position={[0, 0.06, -(dialHalfW + (halfW - dialHalfW) * 0.45)]}>
                <cylinderGeometry args={[0.44, 0.44, 0.16, 16]} />
                <meshStandardMaterial color="#A7F3D0" emissive="#7CC4FA" emissiveIntensity={lumeMode ? 1.1 : 0.35} />
              </mesh>
            )}
            <Instances limit={28}>
              <boxGeometry args={[0.24, 0.06, 0.9]} />
              <meshStandardMaterial color={bezel.markerHex} />
              {Array.from({ length: bezel.style === 'tachymeter' ? 24 : 11 }).map((_, idx) => {
                const stepIdx = bezel.style === 'tachymeter' ? idx : idx + 1
                const a = (stepIdx / (bezel.style === 'tachymeter' ? 24 : 12)) * Math.PI * 2
                const r = dialHalfW + (halfW - dialHalfW) * 0.45
                return (
                  <Instance
                    key={idx}
                    position={[Math.sin(a) * r, 0.02, -Math.cos(a) * r]}
                    rotation={[0, -a, 0]}
                  />
                )
              })}
            </Instances>
          </group>
        )}

        {/* 3 o'clock Crown */}
        <group position={[crownX, 0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.68, 0.68, 2.2, 16]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.88} roughness={0.22} />
          </mesh>
          <mesh
            position={[0.62 * crown.diameterScale, 0, 0]}
            rotation={[0, 0, Math.PI / 2]}
            castShadow
          >
            <cylinderGeometry
              args={[
                1.55 * crown.diameterScale,
                1.55 * crown.diameterScale,
                crown.style === 'slim_dress' ? 1.2 : 2.1,
                crown.style === 'octagonal_cabochon' ? 8 : 22,
              ]}
            />
            <meshStandardMaterial color={crown.colorHex} metalness={cSpec.metalness} roughness={cSpec.roughness} />
          </mesh>
          {crown.style === 'octagonal_cabochon' && (
            <mesh position={[1.4 * crown.diameterScale, 0, 0]}>
              <sphereGeometry args={[0.85 * crown.diameterScale, 16, 12]} />
              <meshPhysicalMaterial
                color={crown.cabochonHex || '#1D4ED8'}
                roughness={0.08}
                metalness={0.1}
                clearcoat={1}
              />
            </mesh>
          )}
        </group>

        {/* Solid Dial Backing Plate */}
        <mesh geometry={geos.dialBacking} position={[0, dialBackTopY - 0.42, 0]}>
          <meshStandardMaterial color={dial.primaryHex} roughness={0.65} metalness={0.12} />
        </mesh>

        {/* UV-Normalized Horizontal Dial Artwork */}
        <mesh geometry={geos.dialFace} position={[0, dialSurfaceY, 0]}>
          <meshPhysicalMaterial
            key={dialTexture?.uuid ?? 'ext-dial'}
            color={dialTexture ? '#ffffff' : dial.primaryHex}
            map={dialTexture ?? undefined}
            transparent={dial.texture === 'open_heart'}
            alphaTest={dial.texture === 'open_heart' ? 0.42 : 0}
            roughness={Math.max(0.16, 0.52 - dial.glossiness * 0.34)}
            metalness={dial.texture === 'sunburst' ? 0.28 : 0.08}
            clearcoat={dial.glossiness}
            clearcoatRoughness={0.14}
          />
        </mesh>

        {/* Open-Heart Live Oscillating Balance Rotor Under 6h Aperture */}
        {dial.texture === 'open_heart' && isRound && (
          <mesh
            ref={openBalanceRef}
            position={[0, dialBackTopY - 0.55, dialHalfH * 0.58]}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <torusGeometry args={[dialHalfW * 0.2, 0.24, 12, 32]} />
            <meshStandardMaterial color="#E3C068" metalness={0.88} roughness={0.22} />
          </mesh>
        )}

        {/* Raised 3D Metallic Hour Batons (Instanced) */}
        {indices.style === 'baton' && (
          <Instances limit={16} position={[0, dialSurfaceY + 0.03, 0]}>
            <boxGeometry args={[0.52 * indices.scale, 0.06, 1.75 * indices.scale]} />
            <meshStandardMaterial
              color={lumeMode && indices.lumeEnabled ? indices.lumeHex : indices.colorHex}
              emissive={indices.lumeEnabled ? indices.lumeHex : '#000000'}
              emissiveIntensity={lumeMode ? 0.85 : 0.12}
              metalness={0.78}
              roughness={0.22}
            />
            {Array.from({ length: 12 }).map((_, h) => {
              if (indices.dateWindow === '3h' && h === 3) return null
              if (indices.dateWindow === '6h' && h === 6) return null
              if (dial.texture === 'open_heart' && h === 6) return null
              const a = (h / 12) * Math.PI * 2
              const r = dialHalfW * 0.77
              return (
                <Instance
                  key={h}
                  position={[Math.sin(a) * r, 0, -Math.cos(a) * r]}
                  rotation={[0, -a, 0]}
                />
              )
            })}
          </Instances>
        )}

        {/* Date Magnifier Bubble (3h) */}
        {indices.dateWindow === '3h' && indices.dateMagnifier && (
          <mesh position={[dialHalfW * 0.54, dialSurfaceY + 0.58, 0]} scale={[1.1, 0.35, 1.4]}>
            <sphereGeometry args={[1.35, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
            <meshPhysicalMaterial
              color={crystal.arTintHex}
              transparent
              opacity={0.26}
              roughness={0.04}
              clearcoat={1}
              depthWrite={false}
            />
          </mesh>
        )}

        {/* Non-Z-Fighting Watch Hand Stack */}
        <group ref={hourRef} position={[0, dialSurfaceY + 0.16, 0]}>
          <mesh geometry={geos.hourHand} castShadow>
            <meshStandardMaterial
              color={lumeMode && hands.showLume ? hands.lumeHex : hands.hourMinHex}
              emissive={hands.showLume ? hands.lumeHex : '#000000'}
              emissiveIntensity={lumeMode ? 0.9 : 0.12}
              metalness={0.78}
              roughness={0.2}
            />
          </mesh>
        </group>
        <group ref={minRef} position={[0, dialSurfaceY + 0.3, 0]}>
          <mesh geometry={geos.minuteHand} castShadow>
            <meshStandardMaterial
              color={lumeMode && hands.showLume ? hands.lumeHex : hands.hourMinHex}
              emissive={hands.showLume ? hands.lumeHex : '#000000'}
              emissiveIntensity={lumeMode ? 0.95 : 0.14}
              metalness={0.78}
              roughness={0.2}
            />
          </mesh>
        </group>
        {hands.showSeconds && (
          <group ref={secRef} position={[0, dialSurfaceY + 0.44, 0]}>
            <mesh geometry={geos.secondsHand} castShadow>
              <meshStandardMaterial color={hands.secondsHex} metalness={0.68} roughness={0.24} />
            </mesh>
            {hands.counterpoise !== 'none' && (
              <mesh position={[0, 0.04, 2.45]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[hands.counterpoise === 'spade' ? 0.62 : 0.45, 18]} />
                <meshStandardMaterial color={hands.secondsHex} side={THREE.DoubleSide} />
              </mesh>
            )}
          </group>
        )}
        <mesh position={[0, dialSurfaceY + 0.49, 0]}>
          <cylinderGeometry args={[0.72, 0.78, 0.24, 18]} />
          <meshStandardMaterial color={hands.hourMinHex} metalness={0.9} roughness={0.18} />
        </mesh>

        {/* Sapphire Crystal Top Lens */}
        {showCrystal && (
          isRound ? (
            crystal.style === 'flat' ? (
              <SapphireExhibitionGlass y={crystalY} radius={dialHalfW + 0.35} />
            ) : (
              <mesh
                position={[0, crystalY - crystal.domeHeightMm * 0.22, 0]}
                scale={[1, Math.max(0.08, crystal.domeHeightMm * 0.14), 1]}
              >
                <sphereGeometry args={[dialHalfW + 0.4, 40, 16, 0, Math.PI * 2, 0, Math.PI * 0.46]} />
                <meshPhysicalMaterial
                  color={crystal.arTintHex}
                  transparent
                  opacity={crystal.opacity}
                  roughness={0.05}
                  metalness={0.05}
                  clearcoat={1}
                  depthWrite={false}
                />
              </mesh>
            )
          ) : (
            <mesh position={[0, crystalY, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[dialHalfW * 1.92, dialHalfH * 1.92]} />
              <meshPhysicalMaterial
                color={crystal.arTintHex}
                transparent
                opacity={crystal.opacity}
                roughness={0.05}
                clearcoat={1}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          )
        )}

        {/* Exhibition Caseback Active Movement */}
        <group position={[0, -caseThick * 0.44, 0]} scale={[0.78, 0.78, 0.78]}>
          <DedicatedMovement3D caliberId={calId} mode={materialMode} theme={theme} explodeAmount={0} />
        </group>

        {showCrystal && isRound && (
          <SapphireExhibitionGlass y={-caseThick * 0.5 - 0.24} radius={dialHalfW + 0.4} />
        )}

        {/* Dynamic Articulated Straps & Clasps */}
        {[-1, 1].map((zDir) => (
          <group key={`str_${zDir}`}>
            {[0, 1, 2, 3, 4].map((segIdx) => {
              const t = segIdx / 4
              const segStartZ = halfL2L - 0.65
              const zCenter = zDir * (segStartZ + 1.5 + segIdx * 3.7)
              const yDrop = -0.62 - t * t * 5.2
              const tiltX = -zDir * (0.16 + t * 0.48)
              const segW = strap.widthMm - strap.taperMm * t
              const segH = isMetalBracelet ? 1.52 : 1.34 - segIdx * 0.04

              return (
                <group key={segIdx} position={[0, yDrop, zCenter]} rotation={[tiltX, 0, 0]}>
                  {strap.type === 'bracelet_5link' ? (
                    <>
                      <mesh position={[-segW * 0.36, 0, 0]} castShadow>
                        <boxGeometry args={[segW * 0.24, segH, 3.55]} />
                        <meshStandardMaterial color={strap.colorHex} metalness={0.88} roughness={0.28} />
                      </mesh>
                      <mesh position={[segW * 0.36, 0, 0]} castShadow>
                        <boxGeometry args={[segW * 0.24, segH, 3.55]} />
                        <meshStandardMaterial color={strap.colorHex} metalness={0.88} roughness={0.28} />
                      </mesh>
                      {[-segW * 0.14, 0, segW * 0.14].map((cx, li) => (
                        <mesh key={li} position={[cx, 0.05, 0]} castShadow>
                          <boxGeometry args={[segW * 0.11, segH + 0.06, 3.6]} />
                          <meshStandardMaterial color={strap.secondaryHex} metalness={0.94} roughness={0.14} />
                        </mesh>
                      ))}
                    </>
                  ) : strap.type === 'bracelet_3link' ? (
                    <>
                      <mesh position={[-segW * 0.29, 0, 0]} castShadow>
                        <boxGeometry args={[segW * 0.36, segH, 3.55]} />
                        <meshStandardMaterial color={strap.colorHex} metalness={0.88} roughness={0.28} />
                      </mesh>
                      <mesh position={[segW * 0.29, 0, 0]} castShadow>
                        <boxGeometry args={[segW * 0.36, segH, 3.55]} />
                        <meshStandardMaterial color={strap.colorHex} metalness={0.88} roughness={0.28} />
                      </mesh>
                      <mesh position={[0, 0.04, 0]} castShadow>
                        <boxGeometry args={[segW * 0.26, segH + 0.05, 3.6]} />
                        <meshStandardMaterial color={strap.secondaryHex} metalness={0.94} roughness={0.14} />
                      </mesh>
                    </>
                  ) : (
                    <>
                      <mesh castShadow receiveShadow>
                        <boxGeometry args={[segW, segH, 3.7]} />
                        <meshStandardMaterial
                          color={strap.colorHex}
                          metalness={strap.type === 'smooth_rubber' ? 0.06 : 0.08}
                          roughness={
                            strap.type === 'suede'
                              ? 0.94
                              : strap.type === 'canvas'
                                ? 0.88
                                : strap.type === 'smooth_rubber'
                                  ? 0.42
                                  : 0.72
                          }
                        />
                      </mesh>
                      {strap.showStitching && (
                        <>
                          <mesh position={[segW * 0.5 - 0.85, segH * 0.52, 0]}>
                            <boxGeometry args={[0.24, 0.08, 3.1]} />
                            <meshStandardMaterial color={strap.stitchHex} roughness={0.85} />
                          </mesh>
                          <mesh position={[-segW * 0.5 + 0.85, segH * 0.52, 0]}>
                            <boxGeometry args={[0.24, 0.08, 3.1]} />
                            <meshStandardMaterial color={strap.stitchHex} roughness={0.85} />
                          </mesh>
                        </>
                      )}
                    </>
                  )}
                </group>
              )
            })}

            {/* Clasp Hardware at Tip */}
            {zDir === -1 && (
              <group position={[0, -5.95, -(halfL2L + 17.8)]} rotation={[0.66, 0, 0]}>
                <mesh castShadow>
                  <boxGeometry
                    args={[
                      (strap.widthMm - strap.taperMm) * 0.95,
                      strap.claspStyle === 'deployant' || strap.claspStyle === 'butterfly' ? 0.8 : 0.52,
                      strap.claspStyle === 'tang' ? 1.85 : 3.2,
                    ]}
                  />
                  <meshStandardMaterial color={strap.claspFinishHex} metalness={0.88} roughness={0.22} />
                </mesh>
              </group>
            )}
          </group>
        ))}
      </group>
    </>
  )
}

function CustomExteriorCanvas2D({
  spec,
  viewSide,
  lumeMode,
  loadedLogoImg,
  reason,
}: {
  spec: CustomExteriorSpec
  viewSide: 'front' | 'caseback'
  lumeMode: boolean
  loadedLogoImg: HTMLImageElement | null
  reason: string
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const dialCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const phaseRef = useRef(10 * 3600 + 10 * 60 + 32)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    if (!dialCanvasRef.current) {
      dialCanvasRef.current = document.createElement('canvas')
      dialCanvasRef.current.width = 512
      dialCanvasRef.current.height = 512
    }
    let raf = 0
    let last = performance.now()
    const frame = (now: number) => {
      const dt = Math.min(0.08, (now - last) / 1000)
      last = now
      const st = useWatchStore.getState()
      if (st.isPlaying) phaseRef.current += dt

      const rect = canvas.getBoundingClientRect()
      const w = Math.max(240, rect.width)
      const h = Math.max(240, rect.height)
      const dpr = window.devicePixelRatio || 1
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
      }
      const ctx = canvas.getContext('2d')
      if (ctx && dialCanvasRef.current) {
        ctx.save()
        ctx.scale(dpr, dpr)
        ctx.fillStyle = st.theme === 'dark' ? '#121417' : '#F8F8F8'
        ctx.fillRect(0, 0, w, h)
        const scale = Math.min(w, h) / 72
        ctx.translate(w / 2, h / 2)
        ctx.scale(scale, scale)
        drawCustomExterior2D(ctx, spec, {
          dialCanvas: dialCanvasRef.current,
          loadedLogoImg,
          phaseSec: phaseRef.current,
          beatRateVph: st.beatRateVph,
          lumeMode,
          viewSide,
        })
        ctx.restore()
      }
      raf = window.requestAnimationFrame(frame)
    }
    raf = window.requestAnimationFrame(frame)
    return () => window.cancelAnimationFrame(raf)
  }, [spec, viewSide, lumeMode, loadedLogoImg])

  return (
    <div className="relative h-full w-full">
      <canvas ref={canvasRef} className="block h-full w-full" />
      <div className="pointer-events-none absolute right-2.5 bottom-2.5 rounded-full border border-[var(--wl-border)] bg-[var(--wl-surface)]/90 px-2.5 py-0.5 text-[10px] text-[var(--wl-text-muted)]">
        2D Exterior ({reason})
      </div>
    </div>
  )
}

export function CustomExteriorViewport({
  spec,
  dialTexture,
  viewSide,
  showCrystal,
  lumeMode,
  loadedLogoImg,
  onCaptureReady,
}: {
  spec: CustomExteriorSpec
  dialTexture: THREE.CanvasTexture | null
  viewSide: 'front' | 'caseback'
  showCrystal: boolean
  lumeMode: boolean
  loadedLogoImg: HTMLImageElement | null
  onCaptureReady?: (captureFn: () => string | null) => void
}) {
  const isPlaying = useWatchStore((s) => s.isPlaying)
  const qualityMode = useWatchStore((s) => s.qualityMode)

  return (
    <WebGLViewportGuard
      cameraPosition={[0, 36, 22]}
      fov={36}
      isAnimating={isPlaying}
      invalidateToken={`${JSON.stringify(spec)}-${viewSide}-${showCrystal}-${lumeMode}-${qualityMode}`}
      onCaptureReady={onCaptureReady}
      renderFallback={(reason) => (
        <CustomExteriorCanvas2D
          spec={spec}
          viewSide={viewSide}
          lumeMode={lumeMode}
          loadedLogoImg={loadedLogoImg}
          reason={reason}
        />
      )}
    >
      <CustomExteriorScene3D
        spec={spec}
        dialTexture={dialTexture}
        viewSide={viewSide}
        showCrystal={showCrystal}
        lumeMode={lumeMode}
      />
    </WebGLViewportGuard>
  )
}
