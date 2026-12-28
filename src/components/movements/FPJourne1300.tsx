/**
 * WatchLab Dedicated Architecture: F.P. Journe Calibre 1300.3 (`fpj_1300_3`).
 *
 * Signature physical features:
 * - Solid 18k warm rose-gold (#DDA08E) mainplate AND circular-grained bridges (never silver!)
 * - Oversized 1-meter ~160-hour single mainspring barrel dominating nearly half the movement
 * - Straight-arm 18k rose-gold balance bridge spanning a 4-weight free-sprung balance wheel
 * - Asymmetric off-center 22k gold Clous-de-Paris guilloché rotor offset from center axis
 */

import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useWatchStore } from '../../store/watchStore'
import {
  createEscapeWheelGeometry,
  createGearGeometry,
  createPalletForkGeometry,
  createRotorGeometry,
  createSpiralSpringGeometry,
  getMovementPalette,
  NH35_LAYOUT,
} from '../gearGeometry'
import {
  RubyJewelCup,
  sampleCaliberPose,
  setHoverCursor,
  SlottedScrew,
  stepVisible,
  useDisposedGeometries,
  type MovementComponentProps,
} from './sharedParts'

function createRoseGoldGuillocheRotorTexture(): THREE.CanvasTexture {
  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#E3C068'
    ctx.fillRect(0, 0, size, size)
    const step = 20
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        ctx.fillStyle = 'rgba(255,255,255,0.18)'
        ctx.beginPath()
        ctx.moveTo(x + step / 2, y)
        ctx.lineTo(x + step, y + step / 2)
        ctx.lineTo(x + step / 2, y + step)
        ctx.lineTo(x, y + step / 2)
        ctx.closePath()
        ctx.fill()
        ctx.strokeStyle = 'rgba(130, 88, 22, 0.25)'
        ctx.lineWidth = 1
        ctx.stroke()
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(0.12, 0.12)
  tex.needsUpdate = true
  return tex
}

export function FPJourne1300Movement({
  mode,
  explodeAmount = 0,
  layerVisibility = { rotor: true, bridges: true, mainplate: true },
  onSelectPart,
  installedSteps,
  isBenchMode = false,
  isOperational = true,
  amplitudeOverrideDeg,
}: MovementComponentProps) {
  const palette = getMovementPalette(mode)
  const isEd = mode === 'educational'
  const [rotorTex, setRotorTex] = useState<THREE.CanvasTexture | null>(null)

  useEffect(() => {
    const tex = createRoseGoldGuillocheRotorTexture()
    setRotorTex(tex)
    return () => tex.dispose()
  }, [])

  const geos = useDisposedGeometries(() => {
    const { radii } = NH35_LAYOUT
    const offRot = createRotorGeometry(1.45, 9.4, 0.42)
    return {
      hugeBarrel: createGearGeometry(84, 7.1, 6.72, 0.62, 0),
      barrelRatchet: createGearGeometry(40, 5.2, 4.85, 0.3, 6, 0.3),
      mainspring: createSpiralSpringGeometry(1.0, 6.1, 6.4, 0.1, 0.5),
      centerWheel: createGearGeometry(64, radii.centerPitch + 0.18, radii.centerPitch - 0.15, 0.28, 5, 0.26),
      thirdWheel: createGearGeometry(60, radii.thirdPitch + 0.16, radii.thirdPitch - 0.14, 0.26, 5, 0.26),
      fourthWheel: createGearGeometry(84, radii.fourthPitch + 0.14, radii.fourthPitch - 0.12, 0.25, 5, 0.26),
      escapeWheel: createEscapeWheelGeometry(15, radii.escapeOuter, 0.22),
      palletFork: createPalletForkGeometry(0.22),
      hairspring: createSpiralSpringGeometry(0.45, 2.35, 5.2, 0.045, 0.16),
      offCenterRotor: offRot.body,
      offCenterRim: offRot.heavyRim,
    }
  })

  const barrelRef = useRef<THREE.Group>(null)
  const cRef = useRef<THREE.Mesh>(null)
  const tRef = useRef<THREE.Mesh>(null)
  const fRef = useRef<THREE.Mesh>(null)
  const eRef = useRef<THREE.Mesh>(null)
  const pRef = useRef<THREE.Group>(null)
  const balRef = useRef<THREE.Group>(null)
  const hsRef = useRef<THREE.Mesh>(null)
  const rotRef = useRef<THREE.Group>(null)
  const crownRef = useRef<THREE.Group>(null)

  useFrame(() => {
    const { pose, manualCrownAngleRad } = sampleCaliberPose({
      engineType: 'mechanical',
      defaultBeatRateVph: 21600,
      powerReserveHours: 160,
      isBenchMode,
      isOperational,
      amplitudeOverrideDeg,
    })

    const { meshOffsets } = NH35_LAYOUT
    if (barrelRef.current) barrelRef.current.rotation.y = meshOffsets.barrel + pose.barrelAngleRad
    if (cRef.current) cRef.current.rotation.y = meshOffsets.center + pose.centerWheelAngleRad
    if (tRef.current) tRef.current.rotation.y = meshOffsets.third + pose.thirdWheelAngleRad
    if (fRef.current) fRef.current.rotation.y = meshOffsets.fourth + pose.fourthWheelAngleRad
    if (eRef.current) eRef.current.rotation.y = meshOffsets.escape + pose.escapeWheelAngleRad
    if (pRef.current) pRef.current.rotation.y = pose.palletForkAngleRad
    if (balRef.current) balRef.current.rotation.y = pose.balanceWheelAngleRad
    if (hsRef.current) hsRef.current.scale.set(pose.hairspringScale, 1, pose.hairspringScale)
    if (rotRef.current) rotRef.current.rotation.y = pose.rotorAngleRad
    if (crownRef.current) crownRef.current.rotation.x = manualCrownAngleRad
  })

  const e = explodeAmount
  const click = (pid: string) => (ev: { stopPropagation: () => void }) => {
    ev.stopPropagation()
    onSelectPart?.(pid)
  }

  const rosePlate = isEd ? '#C98B7A' : '#D69987'
  const roseBridge = isEd ? '#DDA08E' : '#E3AB99'
  const gold22k = '#E3C068'

  const yB = 0.98 + e * 2.4
  const yTrain = 1.68 + e * 4.5
  const yBridge = 2.95 + e * 8.8
  const yBal = 3.25 + e * 11.2
  const yRot = 4.25 + e * 14.0

  return (
    <group>
      {/* Solid 18k Warm Rose-Gold Mainplate (Ø 30.8 mm -> 14.5 scene ref) */}
      {(layerVisibility.mainplate ?? true) && stepVisible(installedSteps, 'mainplate') && (
        <group>
          <mesh position={[0, -0.05, 0]} receiveShadow>
            <cylinderGeometry args={[14.2, 14.2, 0.44, 64]} />
            <meshStandardMaterial color={rosePlate} metalness={0.82} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[12.8, 14.2, 64]} />
            <meshStandardMaterial color={roseBridge} metalness={0.84} roughness={0.22} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}

      {/* Keyless Crown */}
      {stepVisible(installedSteps, 'keyless_works', 'winding_stem') && (
        <group ref={crownRef} position={[-15.2, 0.58 + e * 1.4, 0]} onClick={click('crown_stem')}>
          <mesh position={[3.2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.32, 0.32, 6.4, 16]} />
            <meshStandardMaterial color={roseBridge} metalness={0.84} roughness={0.24} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[1.55, 1.55, 1.45, 24]} />
            <meshStandardMaterial color={roseBridge} metalness={0.86} roughness={0.2} />
          </mesh>
        </group>
      )}

      {/* HUGE 1-METER 160-HOUR OCTA MAINSPRING BARREL DOMINATING HALF THE PLATE */}
      {stepVisible(installedSteps, 'barrel') && (
        <group
          ref={barrelRef}
          position={[-4.5, yB, -4.4]}
          onClick={click('mainspring_barrel')}
          onPointerOver={() => setHoverCursor(true)}
          onPointerOut={() => setHoverCursor(false)}
        >
          <mesh geometry={geos.hugeBarrel} castShadow>
            <meshStandardMaterial color={isEd ? palette.barrel : gold22k} metalness={0.86} roughness={0.24} />
          </mesh>
          <mesh geometry={geos.mainspring} position={[0, 0.1, 0]}>
            <meshStandardMaterial color="#475569" metalness={0.75} roughness={0.32} />
          </mesh>
          <mesh geometry={geos.barrelRatchet} position={[0, 0.56, 0]}>
            <meshStandardMaterial color="#E2E8F0" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      )}

      {/* Going Train */}
      {stepVisible(installedSteps, 'gear_train') && (
        <group>
          <mesh ref={cRef} geometry={geos.centerWheel} position={[0, yTrain, 0]} onClick={click('center_wheel')}>
            <meshStandardMaterial color={isEd ? palette.centerWheel : gold22k} metalness={0.86} roughness={0.24} />
          </mesh>
          <mesh ref={tRef} geometry={geos.thirdWheel} position={[NH35_LAYOUT.third[0], yTrain + 0.32, NH35_LAYOUT.third[1]]} onClick={click('third_wheel')}>
            <meshStandardMaterial color={isEd ? palette.thirdWheel : gold22k} metalness={0.86} roughness={0.24} />
          </mesh>
          <mesh ref={fRef} geometry={geos.fourthWheel} position={[NH35_LAYOUT.fourth[0], yTrain + 0.62, NH35_LAYOUT.fourth[1]]} onClick={click('fourth_wheel')}>
            <meshStandardMaterial color={isEd ? palette.fourthWheel : gold22k} metalness={0.86} roughness={0.24} />
          </mesh>
          <mesh ref={eRef} geometry={geos.escapeWheel} position={[NH35_LAYOUT.escape[0], yTrain + 0.88, NH35_LAYOUT.escape[1]]} onClick={click('escape_wheel')}>
            <meshStandardMaterial color={isEd ? palette.escapeWheel : '#E2E8F0'} metalness={0.88} roughness={0.2} />
          </mesh>
        </group>
      )}

      {stepVisible(installedSteps, 'pallet_fork') && (
        <group ref={pRef} position={[NH35_LAYOUT.pallet[0], yTrain + 0.92, NH35_LAYOUT.pallet[1]]} onClick={click('pallet_fork')}>
          <mesh geometry={geos.palletFork}>
            <meshStandardMaterial color={isEd ? palette.palletFork : '#CBD5E1'} metalness={0.88} roughness={0.2} />
          </mesh>
        </group>
      )}

      {/* 18k Rose-Gold Circular-Grained Bridges */}
      {(layerVisibility.bridges ?? true) && stepVisible(installedSteps, 'train_bridge') && (
        <group position={[0, yBridge, 0]}>
          {/* Curved rose gold semi-plate over train & right quadrant */}
          <mesh position={[3.6, 0, -0.5]} castShadow receiveShadow>
            <cylinderGeometry args={[6.8, 6.8, 0.38, 40, 1, false, 0, Math.PI]} />
            <meshStandardMaterial color={roseBridge} metalness={0.84} roughness={0.24} />
          </mesh>
          <RubyJewelCup position={[NH35_LAYOUT.center[0], 0.22, NH35_LAYOUT.center[1]]} color={palette.jewel} />
          <RubyJewelCup position={[NH35_LAYOUT.third[0], 0.22, NH35_LAYOUT.third[1]]} color={palette.jewel} />
          <RubyJewelCup position={[NH35_LAYOUT.fourth[0], 0.22, NH35_LAYOUT.fourth[1]]} color={palette.jewel} />
          <SlottedScrew position={[6.5, 0.22, -2.5]} color="#CBD5E1" />
          <SlottedScrew position={[4.8, 0.22, 5.2]} color="#CBD5E1" />
        </group>
      )}

      {/* Free-Sprung 4-Inertia Balance + Straight-Arm 18k Rose-Gold Bridge */}
      {stepVisible(installedSteps, 'balance_assembly') && (
        <group>
          <group position={[NH35_LAYOUT.balance[0], yBal, NH35_LAYOUT.balance[1]]}>
            <group ref={balRef} onClick={click('balance_wheel')}>
              <mesh rotation={[-Math.PI / 2, 0, 0]} castShadow>
                <torusGeometry args={[4.2, 0.26, 12, 48]} />
                <meshStandardMaterial color={gold22k} metalness={0.88} roughness={0.2} />
              </mesh>
              {[0, 1].map((sp) => (
                <mesh key={sp} rotation={[0, sp * Math.PI * 0.5, 0]}>
                  <boxGeometry args={[8.1, 0.14, 0.32]} />
                  <meshStandardMaterial color={gold22k} metalness={0.88} roughness={0.2} />
                </mesh>
              ))}
              {/* 4 external free-sprung timing weights */}
              {Array.from({ length: 4 }).map((_, i) => {
                const a = (i / 4) * Math.PI * 2
                return (
                  <mesh key={i} position={[Math.cos(a) * 4.52, 0, Math.sin(a) * 4.52]}>
                    <cylinderGeometry args={[0.28, 0.28, 0.2, 12]} />
                    <meshStandardMaterial color="#F59E0B" metalness={0.9} roughness={0.18} />
                  </mesh>
                )
              })}
            </group>
            <mesh ref={hsRef} geometry={geos.hairspring} position={[0, 0.24, 0]}>
              <meshStandardMaterial color="#64748B" metalness={0.8} roughness={0.24} />
            </mesh>
          </group>

          {(layerVisibility.bridges ?? true) && (
            <group position={[NH35_LAYOUT.balance[0], yBal + 0.56, NH35_LAYOUT.balance[1]]} rotation={[0, -0.35, 0]}>
              <mesh castShadow>
                <boxGeometry args={[12.8, 0.36, 1.9]} />
                <meshStandardMaterial color={roseBridge} metalness={0.84} roughness={0.24} />
              </mesh>
              <RubyJewelCup position={[0, 0.2, 0]} color={palette.jewel} radius={0.5} />
              <SlottedScrew position={[-5.4, 0.2, 0]} color="#CBD5E1" />
              <SlottedScrew position={[5.4, 0.2, 0]} color="#CBD5E1" />
            </group>
          )}
        </group>
      )}

      {/* ASYMMETRIC OFF-CENTER 22K GUILLOCHÉ ROTOR (Exposes Huge Barrel & Balance!) */}
      {(layerVisibility.rotor ?? true) && stepVisible(installedSteps, 'rotor') && (
        <group
          ref={rotRef}
          position={[3.2, yRot, -2.1]}
          onClick={(ev) => {
            ev.stopPropagation()
            onSelectPart?.('automatic_rotor')
            useWatchStore.getState().spinRotor(1.15, 1.8)
          }}
          onPointerOver={() => setHoverCursor(true)}
          onPointerOut={() => setHoverCursor(false)}
        >
          <mesh geometry={geos.offCenterRotor} castShadow>
            <meshStandardMaterial
              key={rotorTex?.uuid ?? 'fpj-rot'}
              color={rotorTex ? '#ffffff' : gold22k}
              map={rotorTex ?? undefined}
              metalness={0.86}
              roughness={0.24}
              transparent
              opacity={isEd ? 0.85 : 0.98}
            />
          </mesh>
          <mesh geometry={geos.offCenterRim} castShadow>
            <meshStandardMaterial color="#C89E44" metalness={0.9} roughness={0.22} />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[1.45, 1.45, 0.44, 24]} />
            <meshStandardMaterial color="#E2E8F0" metalness={0.88} roughness={0.22} />
          </mesh>
        </group>
      )}
    </group>
  )
}
