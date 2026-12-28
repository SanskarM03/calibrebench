/**
 * WatchLab Dedicated Architecture: Omega Calibre 8900 (`omega_8900`).
 *
 * Signature physical features:
 * - TWO visibly side-by-side meshing series mainspring barrels (DLC charcoal & brass)
 * - 3-level Co-Axial radial escape wheel paired with 3-stone Co-Axial anchor fork
 * - Matte charcoal-black Si14 silicon hairspring
 * - Full-width blackened balance bridge secured by two gold screws + balance Micro-weights
 * - Arabesque sweeping cutout oscillating rotor
 */

import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useWatchStore } from '../../store/watchStore'
import {
  createGearGeometry,
  createSpiralSpringGeometry,
  createTrainBridgeGeometry,
  getMovementPalette,
  NH35_LAYOUT,
} from '../gearGeometry'
import { createGenevaStripesTexture } from '../horologyTextures'
import { MachinedMainplate } from '../MovementParts3D'
import {
  createCoAxialEscapeGeometry,
  createCutoutRotorGeometry,
  RubyJewelCup,
  sampleCaliberPose,
  setHoverCursor,
  SlottedScrew,
  stepVisible,
  useDisposedGeometries,
  type MovementComponentProps,
} from './sharedParts'

export function Omega8900Movement({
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
  const [arabesqueTex, setArabesqueTex] = useState<THREE.CanvasTexture | null>(null)

  useEffect(() => {
    const tex = createGenevaStripesTexture(theme, isRealistic)
    setArabesqueTex(tex)
    return () => tex.dispose()
  }, [theme, isRealistic])

  const geos = useDisposedGeometries(() => {
    const { radii } = NH35_LAYOUT
    return {
      barrelDrum: createGearGeometry(72, 5.15, 4.78, 0.56, 0),
      mainspring: createSpiralSpringGeometry(0.85, 4.25, 4.8, 0.08, 0.44),
      ratchet: createGearGeometry(36, 3.6, 3.3, 0.24, 6, 0.34),
      centerWheel: createGearGeometry(64, radii.centerPitch + 0.18, radii.centerPitch - 0.15, 0.28, 5, 0.26),
      thirdWheel: createGearGeometry(60, radii.thirdPitch + 0.16, radii.thirdPitch - 0.14, 0.26, 5, 0.26),
      fourthWheel: createGearGeometry(84, radii.fourthPitch + 0.14, radii.fourthPitch - 0.12, 0.25, 5, 0.26),
      coaxialLower: createCoAxialEscapeGeometry(2.15, 0.18),
      coaxialMiddle: createCoAxialEscapeGeometry(1.52, 0.16),
      coaxialUpper: createGearGeometry(8, 0.92, 0.68, 0.16, 0, 0.2),
      trainBridge: createTrainBridgeGeometry(0.42),
      si14Hairspring: createSpiralSpringGeometry(0.45, 2.45, 5.2, 0.052, 0.16),
      cutoutRotor: createCutoutRotorGeometry(1.75, 13.0, 0.44, 2),
      rotorRim: createGearGeometry(96, 13.2, 12.85, 0.52, 0, 0.96),
    }
  })

  const b1Ref = useRef<THREE.Group>(null)
  const b2Ref = useRef<THREE.Group>(null)
  const cRef = useRef<THREE.Group>(null)
  const tRef = useRef<THREE.Group>(null)
  const fRef = useRef<THREE.Group>(null)
  const coAxRef = useRef<THREE.Group>(null)
  const forkRef = useRef<THREE.Group>(null)
  const balRef = useRef<THREE.Group>(null)
  const si14Ref = useRef<THREE.Mesh>(null)
  const rotRef = useRef<THREE.Group>(null)
  const crownRef = useRef<THREE.Group>(null)

  useFrame(() => {
    const { pose, manualCrownAngleRad } = sampleCaliberPose({
      engineType: 'mechanical',
      defaultBeatRateVph: 25200,
      powerReserveHours: 60,
      isBenchMode,
      isOperational,
      amplitudeOverrideDeg,
    })

    const { meshOffsets } = NH35_LAYOUT
    if (b1Ref.current) b1Ref.current.rotation.y = meshOffsets.barrel + pose.barrelAngleRad
    if (b2Ref.current) b2Ref.current.rotation.y = -pose.barrelAngleRad + 0.18
    if (cRef.current) cRef.current.rotation.y = meshOffsets.center + pose.centerWheelAngleRad
    if (tRef.current) tRef.current.rotation.y = meshOffsets.third + pose.thirdWheelAngleRad
    if (fRef.current) fRef.current.rotation.y = meshOffsets.fourth + pose.fourthWheelAngleRad
    if (coAxRef.current) coAxRef.current.rotation.y = meshOffsets.escape + pose.escapeWheelAngleRad
    if (forkRef.current) forkRef.current.rotation.y = pose.palletForkAngleRad
    if (balRef.current) balRef.current.rotation.y = pose.balanceWheelAngleRad
    if (si14Ref.current) si14Ref.current.scale.set(pose.hairspringScale, 1, pose.hairspringScale)
    if (rotRef.current) rotRef.current.rotation.y = pose.rotorAngleRad
    if (crownRef.current) crownRef.current.rotation.x = manualCrownAngleRad
  })

  const e = explodeAmount
  const click = (pid: string) => (ev: { stopPropagation: () => void }) => {
    ev.stopPropagation()
    onSelectPart?.(pid)
  }

  const yB = 1.0 + e * 2.4
  const yTrain = 1.65 + e * 4.4
  const yCoAx = 2.45 + e * 7.2
  const yBridge = 2.95 + e * 9.0
  const yBal = 3.25 + e * 11.2
  const yRot = 4.35 + e * 14.0

  const barrelColor = isRealistic ? '#272C35' : palette.barrel

  return (
    <group>
      {(layerVisibility.mainplate ?? true) && stepVisible(installedSteps, 'mainplate') && (
        <MachinedMainplate
          palette={palette}
          theme={theme}
          isRealistic={isRealistic}
          y={0}
          onSelectJewel={() => onSelectPart?.('ruby_jewel')}
          setCursor={setHoverCursor}
        />
      )}

      {/* Keyless Winding Crown */}
      {stepVisible(installedSteps, 'keyless_works', 'winding_stem') && (
        <group
          ref={crownRef}
          position={[-14.9, 0.58 + e * 1.4, 0]}
          onClick={click('crown_stem')}
        >
          <mesh position={[3.2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.32, 0.32, 6.4, 16]} />
            <meshStandardMaterial color={palette.crown} metalness={0.8} roughness={0.25} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[1.6, 1.6, 1.5, 24]} />
            <meshStandardMaterial color={palette.crown} metalness={0.85} roughness={0.22} />
          </mesh>
        </group>
      )}

      {/* TWIN SIDE-BY-SIDE SERIES BARRELS (Barrel 1 DLC & Meshing Barrel 2) */}
      {stepVisible(installedSteps, 'barrel') && (
        <group position={[0, yB, 0]}>
          <group
            ref={b1Ref}
            position={[-4.8, 0, -4.8]}
            onClick={click('mainspring_barrel')}
            onPointerOver={() => setHoverCursor(true)}
            onPointerOut={() => setHoverCursor(false)}
          >
            <mesh geometry={geos.barrelDrum} castShadow>
              <meshStandardMaterial color={barrelColor} metalness={0.78} roughness={0.26} />
            </mesh>
            <mesh ref={undefined} geometry={geos.mainspring} position={[0, 0.08, 0]}>
              <meshStandardMaterial color="#7C8594" metalness={0.75} roughness={0.28} />
            </mesh>
            <mesh position={[0, 0.48, 0]}>
              <cylinderGeometry args={[0.72, 0.72, 1.7, 18]} />
              <meshStandardMaterial color="#E3C068" metalness={0.88} roughness={0.22} />
            </mesh>
          </group>

          {/* Secondary Meshing Barrel 2 */}
          <group
            ref={b2Ref}
            position={[4.6, 0, -5.6]}
            onClick={click('mainspring_barrel')}
            onPointerOver={() => setHoverCursor(true)}
            onPointerOut={() => setHoverCursor(false)}
          >
            <mesh geometry={geos.barrelDrum} castShadow>
              <meshStandardMaterial color={barrelColor} metalness={0.78} roughness={0.26} />
            </mesh>
            <mesh geometry={geos.mainspring} position={[0, 0.08, 0]}>
              <meshStandardMaterial color="#7C8594" metalness={0.75} roughness={0.28} />
            </mesh>
            <mesh position={[0, 0.48, 0]}>
              <cylinderGeometry args={[0.72, 0.72, 1.7, 18]} />
              <meshStandardMaterial color="#E3C068" metalness={0.88} roughness={0.22} />
            </mesh>
          </group>

          {/* Twin-barrel bridge strut bridging directly over both barrels */}
          {(layerVisibility.bridges ?? true) && stepVisible(installedSteps, 'ratchet_click') && (
            <group position={[0, 0.62, -5.2]}>
              <mesh castShadow>
                <boxGeometry args={[14.2, 0.28, 3.4]} />
                <meshStandardMaterial
                  key={arabesqueTex?.uuid ?? 'om-tb2'}
                  color={arabesqueTex && isRealistic ? '#ffffff' : palette.bridge}
                  map={arabesqueTex ?? undefined}
                  metalness={palette.metalnessBridge}
                  roughness={palette.roughnessBridge}
                />
              </mesh>
              <RubyJewelCup position={[-4.8, 0.16, 0.4]} color={palette.jewel} radius={0.46} />
              <RubyJewelCup position={[4.6, 0.16, -0.4]} color={palette.jewel} radius={0.46} />
            </group>
          )}
        </group>
      )}

      {/* Going Train feeding Co-Axial Wheel */}
      {stepVisible(installedSteps, 'gear_train') && (
        <group>
          <group ref={cRef} position={[0, yTrain, 0]} onClick={click('center_wheel')}>
            <mesh geometry={geos.centerWheel} castShadow>
              <meshStandardMaterial color={palette.centerWheel} metalness={palette.metalnessWheel} roughness={palette.roughnessWheel} />
            </mesh>
          </group>
          <group ref={tRef} position={[NH35_LAYOUT.third[0], yTrain + 0.3, NH35_LAYOUT.third[1]]} onClick={click('third_wheel')}>
            <mesh geometry={geos.thirdWheel} castShadow>
              <meshStandardMaterial color={palette.thirdWheel} metalness={palette.metalnessWheel} roughness={palette.roughnessWheel} />
            </mesh>
          </group>
          <group ref={fRef} position={[NH35_LAYOUT.fourth[0], yTrain + 0.58, NH35_LAYOUT.fourth[1]]} onClick={click('fourth_wheel')}>
            <mesh geometry={geos.fourthWheel} castShadow>
              <meshStandardMaterial color={palette.fourthWheel} metalness={palette.metalnessWheel} roughness={palette.roughnessWheel} />
            </mesh>
          </group>

          {/* 3-LEVEL CO-AXIAL RADIAL ESCAPE WHEEL */}
          <group
            ref={coAxRef}
            position={[NH35_LAYOUT.escape[0], yCoAx, NH35_LAYOUT.escape[1]]}
            onClick={click('coaxial_escapement')}
            onPointerOver={() => setHoverCursor(true)}
            onPointerOut={() => setHoverCursor(false)}
          >
            <mesh geometry={geos.coaxialLower} castShadow>
              <meshStandardMaterial color={isRealistic ? '#E3C068' : palette.escapeWheel} metalness={0.88} roughness={0.2} />
            </mesh>
            <mesh geometry={geos.coaxialMiddle} position={[0, 0.22, 0]} rotation={[0, 0.32, 0]}>
              <meshStandardMaterial color="#E2E8F0" metalness={0.92} roughness={0.16} />
            </mesh>
            <mesh geometry={geos.coaxialUpper} position={[0, 0.4, 0]}>
              <meshStandardMaterial color="#F59E0B" metalness={0.9} roughness={0.2} />
            </mesh>
          </group>
        </group>
      )}

      {/* 3-STONE CO-AXIAL ANCHOR FORK (Clearly 3 ruby pallet stones!) */}
      {stepVisible(installedSteps, 'pallet_fork') && (
        <group
          ref={forkRef}
          position={[NH35_LAYOUT.pallet[0], yCoAx + 0.08, NH35_LAYOUT.pallet[1]]}
          onClick={click('coaxial_escapement')}
          onPointerOver={() => setHoverCursor(true)}
          onPointerOut={() => setHoverCursor(false)}
        >
          {/* Central 3-way anchor body */}
          <mesh position={[-1.6, 0, 0]}>
            <boxGeometry args={[3.4, 0.18, 0.38]} />
            <meshStandardMaterial color={palette.palletFork} metalness={0.85} roughness={0.24} />
          </mesh>
          <mesh position={[0.7, 0, 0.8]} rotation={[0, 0.48, 0]}>
            <boxGeometry args={[1.9, 0.18, 0.32]} />
            <meshStandardMaterial color={palette.palletFork} metalness={0.85} roughness={0.24} />
          </mesh>
          <mesh position={[0.7, 0, -0.8]} rotation={[0, -0.48, 0]}>
            <boxGeometry args={[1.9, 0.18, 0.32]} />
            <meshStandardMaterial color={palette.palletFork} metalness={0.85} roughness={0.24} />
          </mesh>
          {/* 3 Distinct Co-Axial Ruby Pallet Stones (Lock, Lock, Radial Impulse) */}
          <mesh position={[1.45, 0.04, 1.1]}>
            <boxGeometry args={[0.36, 0.24, 0.14]} />
            <meshPhysicalMaterial color={palette.jewel} transparent opacity={0.9} />
          </mesh>
          <mesh position={[1.45, 0.04, -1.1]}>
            <boxGeometry args={[0.36, 0.24, 0.14]} />
            <meshPhysicalMaterial color={palette.jewel} transparent opacity={0.9} />
          </mesh>
          <mesh position={[0.55, 0.22, 0]}>
            <boxGeometry args={[0.28, 0.26, 0.18]} />
            <meshPhysicalMaterial color="#F43F5E" transparent opacity={0.92} />
          </mesh>
        </group>
      )}

      {/* Arabesque Main Train Bridge */}
      {(layerVisibility.bridges ?? true) && stepVisible(installedSteps, 'train_bridge') && (
        <group position={[0, yBridge, 0]}>
          <mesh geometry={geos.trainBridge} receiveShadow castShadow>
            <meshStandardMaterial
              key={arabesqueTex?.uuid ?? 'om-tb'}
              color={arabesqueTex && isRealistic ? '#ffffff' : palette.bridge}
              map={arabesqueTex ?? undefined}
              metalness={palette.metalnessBridge}
              roughness={palette.roughnessBridge}
            />
          </mesh>
          {[NH35_LAYOUT.center, NH35_LAYOUT.third, NH35_LAYOUT.fourth].map(([jx, jz], i) => (
            <RubyJewelCup key={i} position={[jx, 0.24, jz]} color={palette.jewel} />
          ))}
        </group>
      )}

      {/* Matte Black Silicon Si14 Hairspring & Blackened Dual-Screw Balance Bridge */}
      {stepVisible(installedSteps, 'balance_assembly') && (
        <group>
          <group position={[NH35_LAYOUT.balance[0], yBal, NH35_LAYOUT.balance[1]]}>
            <group
              ref={balRef}
              onClick={click('balance_wheel')}
              onPointerOver={() => setHoverCursor(true)}
              onPointerOut={() => setHoverCursor(false)}
            >
              <mesh rotation={[-Math.PI / 2, 0, 0]} castShadow>
                <torusGeometry args={[4.35, 0.3, 12, 48]} />
                <meshStandardMaterial color="#E3C068" metalness={0.88} roughness={0.22} />
              </mesh>
              {[0, 1].map((sp) => (
                <mesh key={sp} rotation={[0, sp * Math.PI * 0.5, 0]}>
                  <boxGeometry args={[8.4, 0.16, 0.34]} />
                  <meshStandardMaterial color="#E3C068" metalness={0.88} roughness={0.22} />
                </mesh>
              ))}
              {/* Twin gold timing Micro-weights on balance rim */}
              {[-1, 1].map((sgn) => (
                <mesh key={sgn} position={[sgn * 3.9, 0.08, 0]}>
                  <cylinderGeometry args={[0.32, 0.32, 0.22, 12]} />
                  <meshStandardMaterial color="#F59E0B" metalness={0.92} roughness={0.18} />
                </mesh>
              ))}
            </group>

            {/* Matte Charcoal-Black Silicon Si14 Balance Spring */}
            <mesh ref={si14Ref} geometry={geos.si14Hairspring} position={[0, 0.28, 0]}>
              <meshStandardMaterial color="#181C24" metalness={0.22} roughness={0.55} />
            </mesh>
          </group>

          {/* Iconic Blackened Dual-Screw Full Balance Bridge */}
          {(layerVisibility.bridges ?? true) && (
            <group position={[NH35_LAYOUT.balance[0], yBal + 0.52, NH35_LAYOUT.balance[1]]} rotation={[0, -0.22, 0]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[13.2, 0.38, 2.3]} />
                <meshStandardMaterial color="#1E232B" metalness={0.62} roughness={0.32} />
              </mesh>
              <RubyJewelCup position={[0, 0.22, 0]} color={palette.jewel} radius={0.52} />
              <SlottedScrew position={[-5.4, 0.22, 0]} color="#E3C068" radius={0.4} />
              <SlottedScrew position={[5.4, 0.22, 0]} color="#E3C068" radius={0.4} />
            </group>
          )}
        </group>
      )}

      {/* Sweeping Cutout Arabesque Rotor */}
      {(layerVisibility.rotor ?? true) && stepVisible(installedSteps, 'rotor') && (
        <group
          ref={rotRef}
          position={[0, yRot, 0]}
          onClick={(ev) => {
            ev.stopPropagation()
            onSelectPart?.('automatic_rotor')
            useWatchStore.getState().spinRotor(1.15, 1.8)
          }}
          onPointerOver={() => setHoverCursor(true)}
          onPointerOut={() => setHoverCursor(false)}
        >
          <mesh geometry={geos.cutoutRotor} castShadow>
            <meshStandardMaterial
              key={arabesqueTex?.uuid ?? 'om-rot'}
              color={arabesqueTex && isRealistic ? '#ffffff' : palette.rotor}
              map={arabesqueTex ?? undefined}
              metalness={0.86}
              roughness={0.25}
              transparent
              opacity={mode === 'educational' ? 0.8 : 0.96}
            />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[1.75, 1.75, 0.48, 24]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.88} roughness={0.22} />
          </mesh>
        </group>
      )}
    </group>
  )
}
