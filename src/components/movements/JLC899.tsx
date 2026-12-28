/**
 * WatchLab Dedicated Architecture: Jaeger-LeCoultre Calibre 899 (`jlc_899`).
 *
 * Signature physical features:
 * - True ultra-thin ~3.30 mm vertical compression (~45% slimmer stack from side view)
 * - Compact Ø 26.0 mm chamfered rhodium chassis and hairline flat bridges
 * - White zirconium-oxide ceramic ball bearings visible in center rotor hub
 * - Deeply skeletonized 22k rose-gold rotor (3 narrow radial spokes + heavy outer mass arc)
 */

import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useWatchStore } from '../../store/watchStore'
import {
  createBalanceCockGeometry,
  createEscapeWheelGeometry,
  createGearGeometry,
  createPalletForkGeometry,
  createSpiralSpringGeometry,
  createTrainBridgeGeometry,
  getMovementPalette,
  NH35_LAYOUT,
} from '../gearGeometry'
import { createGenevaStripesTexture, createPerlageTexture } from '../horologyTextures'
import {
  RubyJewelCup,
  sampleCaliberPose,
  setHoverCursor,
  SlottedScrew,
  stepVisible,
  useDisposedGeometries,
  type MovementComponentProps,
} from './sharedParts'

export function JLC899Movement({
  mode,
  theme,
  explodeAmount = 0,
  layerVisibility = { rotor: true, bridges: true, mainplate: true },
  onSelectPart,
  installedSteps,
  isBenchMode = false,
  isOperational = true,
  amplitudeOverrideDeg,
}: MovementComponentProps) {
  const palette = getMovementPalette(mode)
  const isRealistic = mode === 'realistic'
  const [perlageTex, setPerlageTex] = useState<THREE.CanvasTexture | null>(null)
  const [genevaTex, setGenevaTex] = useState<THREE.CanvasTexture | null>(null)

  useEffect(() => {
    const pTex = createPerlageTexture(theme, isRealistic)
    const gTex = createGenevaStripesTexture(theme, isRealistic)
    setPerlageTex(pTex)
    setGenevaTex(gTex)
    return () => {
      pTex.dispose()
      gTex.dispose()
    }
  }, [theme, isRealistic])

  const geos = useDisposedGeometries(() => {
    const { radii } = NH35_LAYOUT
    return {
      barrelDrum: createGearGeometry(72, 5.7, 5.35, 0.28, 0),
      centerWheel: createGearGeometry(64, radii.centerPitch * 0.94, radii.centerPitch * 0.85, 0.16, 5, 0.26),
      thirdWheel: createGearGeometry(60, radii.thirdPitch * 0.94, radii.thirdPitch * 0.85, 0.15, 5, 0.26),
      fourthWheel: createGearGeometry(84, radii.fourthPitch * 0.94, radii.fourthPitch * 0.85, 0.15, 5, 0.26),
      escapeWheel: createEscapeWheelGeometry(15, radii.escapeOuter * 0.94, 0.14),
      palletFork: createPalletForkGeometry(0.14),
      hairspring: createSpiralSpringGeometry(0.42, 2.25, 5.2, 0.04, 0.12),
      trainBridge: createTrainBridgeGeometry(0.2),
      balanceCock: createBalanceCockGeometry(0.2),
    }
  })

  const barrelRef = useRef<THREE.Mesh>(null)
  const cRef = useRef<THREE.Mesh>(null)
  const tRef = useRef<THREE.Mesh>(null)
  const fRef = useRef<THREE.Mesh>(null)
  const eRef = useRef<THREE.Mesh>(null)
  const pRef = useRef<THREE.Group>(null)
  const balRef = useRef<THREE.Group>(null)
  const hsRef = useRef<THREE.Mesh>(null)
  const rotorRef = useRef<THREE.Group>(null)
  const crownRef = useRef<THREE.Group>(null)

  useFrame(() => {
    const { pose, manualCrownAngleRad } = sampleCaliberPose({
      engineType: 'mechanical',
      defaultBeatRateVph: 28800,
      powerReserveHours: 70,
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
    if (rotorRef.current) rotorRef.current.rotation.y = pose.rotorAngleRad
    if (crownRef.current) crownRef.current.rotation.x = manualCrownAngleRad
  })

  const e = explodeAmount
  // Ultra-thin 3.30 mm compression (vertical offsets ~45% slimmer!)
  const yB = 0.42 + e * 2.1
  const yC = 0.65 + e * 3.4
  const yT = 0.86 + e * 4.5
  const yF = 1.06 + e * 5.6
  const yE = 1.24 + e * 6.7
  const yBridge = 1.52 + e * 8.6
  const yBal = 1.66 + e * 10.4
  const yCock = 1.96 + e * 11.8
  const yRot = 2.38 + e * 13.8

  const click = (pid: string) => (ev: { stopPropagation: () => void }) => {
    ev.stopPropagation()
    onSelectPart?.(pid)
  }

  return (
    <group>
      {/* Ultra-Thin Ø 26.0 mm Mainplate (radius 13.0) */}
      {(layerVisibility.mainplate ?? true) && stepVisible(installedSteps, 'mainplate') && (
        <group>
          <mesh position={[0, 0, 0]} receiveShadow>
            <cylinderGeometry args={[13.0, 13.0, 0.32, 64]} />
            <meshStandardMaterial
              key={perlageTex?.uuid ?? 'jlc-mp'}
              color={perlageTex && isRealistic ? '#ffffff' : palette.mainplate}
              map={perlageTex ?? undefined}
              metalness={palette.metalnessBridge}
              roughness={palette.roughnessBridge}
            />
          </mesh>
          <mesh position={[0, 0.22, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[12.1, 13.0, 64]} />
            <meshStandardMaterial color={palette.bridge} metalness={0.85} roughness={0.25} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}

      {/* Slim Keyless Stem & Dress Crown */}
      {stepVisible(installedSteps, 'keyless_works', 'winding_stem') && (
        <group ref={crownRef} position={[-14.1, 0.38 + e * 1.4, 0]} onClick={click('crown_stem')}>
          <mesh position={[2.8, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.24, 0.24, 5.6, 14]} />
            <meshStandardMaterial color={palette.crown} metalness={0.82} roughness={0.24} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[1.15, 1.15, 1.2, 24]} />
            <meshStandardMaterial color={palette.crown} metalness={0.86} roughness={0.2} />
          </mesh>
        </group>
      )}

      {/* Slim Mainspring Barrel */}
      {stepVisible(installedSteps, 'barrel') && (
        <mesh
          ref={barrelRef}
          geometry={geos.barrelDrum}
          position={[NH35_LAYOUT.barrel[0] * 0.94, yB, NH35_LAYOUT.barrel[1] * 0.94]}
          onClick={click('mainspring_barrel')}
          castShadow
        >
          <meshStandardMaterial color={palette.barrel} metalness={palette.metalnessWheel} roughness={palette.roughnessWheel} />
        </mesh>
      )}

      {/* Compressed Going Train */}
      {stepVisible(installedSteps, 'gear_train') && (
        <group scale={[0.94, 1, 0.94]}>
          <mesh ref={cRef} geometry={geos.centerWheel} position={[0, yC, 0]} onClick={click('center_wheel')}>
            <meshStandardMaterial color={palette.centerWheel} metalness={palette.metalnessWheel} roughness={palette.roughnessWheel} />
          </mesh>
          <mesh ref={tRef} geometry={geos.thirdWheel} position={[NH35_LAYOUT.third[0], yT, NH35_LAYOUT.third[1]]} onClick={click('third_wheel')}>
            <meshStandardMaterial color={palette.thirdWheel} metalness={palette.metalnessWheel} roughness={palette.roughnessWheel} />
          </mesh>
          <mesh ref={fRef} geometry={geos.fourthWheel} position={[NH35_LAYOUT.fourth[0], yF, NH35_LAYOUT.fourth[1]]} onClick={click('fourth_wheel')}>
            <meshStandardMaterial color={palette.fourthWheel} metalness={palette.metalnessWheel} roughness={palette.roughnessWheel} />
          </mesh>
          <mesh ref={eRef} geometry={geos.escapeWheel} position={[NH35_LAYOUT.escape[0], yE, NH35_LAYOUT.escape[1]]} onClick={click('escape_wheel')}>
            <meshStandardMaterial color={palette.escapeWheel} metalness={palette.metalnessWheel} roughness={palette.roughnessWheel} />
          </mesh>
        </group>
      )}

      {stepVisible(installedSteps, 'pallet_fork') && (
        <group ref={pRef} position={[NH35_LAYOUT.pallet[0] * 0.94, yE, NH35_LAYOUT.pallet[1] * 0.94]} onClick={click('pallet_fork')}>
          <mesh geometry={geos.palletFork}>
            <meshStandardMaterial color={palette.palletFork} metalness={palette.metalnessWheel} roughness={palette.roughnessWheel} />
          </mesh>
        </group>
      )}

      {/* Hairline Chamfered Ultra-Thin Train Bridge */}
      {(layerVisibility.bridges ?? true) && stepVisible(installedSteps, 'train_bridge') && (
        <group position={[0, yBridge, 0]} scale={[0.94, 1, 0.94]}>
          <mesh geometry={geos.trainBridge} receiveShadow>
            <meshStandardMaterial
              key={genevaTex?.uuid ?? 'jlc-tb'}
              color={genevaTex && isRealistic ? '#ffffff' : palette.bridge}
              map={genevaTex ?? undefined}
              metalness={palette.metalnessBridge}
              roughness={palette.roughnessBridge}
            />
          </mesh>
          {[NH35_LAYOUT.center, NH35_LAYOUT.third, NH35_LAYOUT.fourth].map(([jx, jz], i) => (
            <RubyJewelCup key={i} position={[jx, 0.14, jz]} color={palette.jewel} radius={0.36} />
          ))}
        </group>
      )}

      {/* 4 Hz Balance & Fine Cock */}
      {stepVisible(installedSteps, 'balance_assembly') && (
        <group scale={[0.94, 1, 0.94]}>
          <group position={[NH35_LAYOUT.balance[0], yBal, NH35_LAYOUT.balance[1]]}>
            <group ref={balRef} onClick={click('balance_wheel')}>
              <mesh rotation={[-Math.PI / 2, 0, 0]} castShadow>
                <torusGeometry args={[4.1, 0.2, 10, 44]} />
                <meshStandardMaterial color="#E3C068" metalness={0.88} roughness={0.2} />
              </mesh>
              {[0, 1, 2].map((sp) => (
                <mesh key={sp} rotation={[0, (sp * Math.PI * 2) / 3, 0]}>
                  <boxGeometry args={[8.0, 0.11, 0.26]} />
                  <meshStandardMaterial color="#E3C068" metalness={0.88} roughness={0.2} />
                </mesh>
              ))}
            </group>
            <mesh ref={hsRef} geometry={geos.hairspring} position={[0, 0.18, 0]}>
              <meshStandardMaterial color="#94A3B8" metalness={0.84} roughness={0.2} />
            </mesh>
          </group>
          {(layerVisibility.bridges ?? true) && (
            <group position={[0, yCock, 0]}>
              <mesh geometry={geos.balanceCock}>
                <meshStandardMaterial
                  key={genevaTex?.uuid ?? 'jlc-bc'}
                  color={genevaTex && isRealistic ? '#ffffff' : palette.bridge}
                  map={genevaTex ?? undefined}
                  metalness={palette.metalnessBridge}
                  roughness={palette.roughnessBridge}
                />
              </mesh>
              <RubyJewelCup position={[NH35_LAYOUT.balance[0], 0.15, NH35_LAYOUT.balance[1]]} color={palette.jewel} radius={0.44} />
              <SlottedScrew position={[-11.2, 0.15, 7.1]} color="#CBD5E1" radius={0.32} />
            </group>
          )}
        </group>
      )}

      {/* Deeply Skeletonized 22k Rose-Gold Rotor (Narrow Spokes + Heavy Outer Arc + White Ceramic Ball Race) */}
      {(layerVisibility.rotor ?? true) && stepVisible(installedSteps, 'rotor') && (
        <group
          ref={rotorRef}
          position={[0, yRot, 0]}
          onClick={(ev) => {
            ev.stopPropagation()
            onSelectPart?.('peripheral_rotor')
            useWatchStore.getState().spinRotor(1.15, 1.8)
          }}
          onPointerOver={() => setHoverCursor(true)}
          onPointerOut={() => setHoverCursor(false)}
        >
          {/* Heavy stepped outer 22k rose-gold inertia arc */}
          <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, -Math.PI * 0.48]}>
            <ringGeometry args={[10.35, 12.85, 52, 1, 0, Math.PI * 0.96]} />
            <meshStandardMaterial color="#DDA08E" metalness={0.86} roughness={0.22} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.18, 0]} rotation={[-Math.PI / 2, 0, -Math.PI * 0.48]}>
            <ringGeometry args={[11.25, 12.85, 52, 1, 0, Math.PI * 0.96]} />
            <meshStandardMaterial color="#E3C068" metalness={0.9} roughness={0.18} side={THREE.DoubleSide} />
          </mesh>
          {/* 3 slender skeletonized radial arms connecting hub to outer gold segment */}
          {[-0.62, 0, 0.62].map((ang, i) => (
            <mesh
              key={i}
              position={[Math.cos(ang) * 6.1, 0.02, -Math.sin(ang) * 6.1]}
              rotation={[0, ang, 0]}
            >
              <boxGeometry args={[9.4, 0.15, 0.44]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.88} roughness={0.22} />
            </mesh>
          ))}
          {/* Central White Zirconia Ceramic Ball-Bearing Hub */}
          <mesh position={[0, 0.06, 0]}>
            <cylinderGeometry args={[1.75, 1.75, 0.24, 24]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.86} roughness={0.24} />
          </mesh>
          {Array.from({ length: 7 }).map((_, i) => {
            const a = (i / 7) * Math.PI * 2
            return (
              <mesh key={i} position={[Math.cos(a) * 1.15, 0.2, Math.sin(a) * 1.15]}>
                <sphereGeometry args={[0.25, 12, 12]} />
                <meshPhysicalMaterial color="#FFFFFF" roughness={0.08} metalness={0.05} clearcoat={1} />
              </mesh>
            )
          })}
        </group>
      )}
    </group>
  )
}
