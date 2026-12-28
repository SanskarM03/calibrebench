/**
 * WatchLab Dedicated Architecture: Rolex Calibre 3235 (`rolex_3235`).
 *
 * Signature physical features:
 * - ZERO Magic Lever — twin crimson/magenta anodized reversing wheels (#E11D48) driven by rotor
 * - Skeletonized lattice Chronergy nickel-phosphorus escape wheel & offset anchor fork
 * - Vivid electric-blue Parachrom hairspring with physically rising +Y Breguet overcoil
 * - Thick full-width chamfered traversing balance bridge (2 screws) + gold Microstella nuts
 * - Openworked ball-bearing Perpetual rotor showing steel center bearings
 */

import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useWatchStore } from '../../store/watchStore'
import {
  createGearGeometry,
  createTrainBridgeGeometry,
  getMovementPalette,
  NH35_LAYOUT,
} from '../gearGeometry'
import { createGenevaStripesTexture } from '../horologyTextures'
import { MachinedMainplate } from '../MovementParts3D'
import {
  createBreguetOvercoilGeometry,
  createChronergyEscapeGeometry,
  createCutoutRotorGeometry,
  RubyJewelCup,
  sampleCaliberPose,
  setHoverCursor,
  SlottedScrew,
  stepVisible,
  useDisposedGeometries,
  type MovementComponentProps,
} from './sharedParts'

export function Rolex3235Movement({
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
  const [stripeTex, setStripeTex] = useState<THREE.CanvasTexture | null>(null)

  useEffect(() => {
    const tex = createGenevaStripesTexture(theme, isRealistic)
    setStripeTex(tex)
    return () => tex.dispose()
  }, [theme, isRealistic])

  const geos = useDisposedGeometries(() => {
    const { radii } = NH35_LAYOUT
    return {
      barrelDrum: createGearGeometry(72, radii.barrelOuter + 0.35, radii.barrelPitch + 0.1, 0.56, 0),
      ratchet: createGearGeometry(36, 4.45, 4.1, 0.28, 6, 0.34),
      reverserWheel: createGearGeometry(24, 1.75, 1.48, 0.28, 5, 0.32),
      centerWheel: createGearGeometry(64, radii.centerPitch + 0.18, radii.centerPitch - 0.15, 0.28, 5, 0.26),
      thirdWheel: createGearGeometry(60, radii.thirdPitch + 0.16, radii.thirdPitch - 0.14, 0.26, 5, 0.26),
      fourthWheel: createGearGeometry(84, radii.fourthPitch + 0.14, radii.fourthPitch - 0.12, 0.25, 5, 0.26),
      chronergyEscape: createChronergyEscapeGeometry(2.15, 0.2),
      blueOvercoil: createBreguetOvercoilGeometry(0.45, 2.45, 5.2, 0.048),
      trainBridge: createTrainBridgeGeometry(0.42),
      perpetualRotor: createCutoutRotorGeometry(1.75, 12.85, 0.42, 3),
    }
  })

  const barrelRef = useRef<THREE.Group>(null)
  const rev1Ref = useRef<THREE.Group>(null)
  const rev2Ref = useRef<THREE.Group>(null)
  const cRef = useRef<THREE.Group>(null)
  const tRef = useRef<THREE.Group>(null)
  const fRef = useRef<THREE.Group>(null)
  const chronRef = useRef<THREE.Mesh>(null)
  const forkRef = useRef<THREE.Group>(null)
  const balRef = useRef<THREE.Group>(null)
  const overcoilRef = useRef<THREE.Mesh>(null)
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
    if (rev1Ref.current) rev1Ref.current.rotation.y = pose.reversingWheel1AngleRad
    if (rev2Ref.current) rev2Ref.current.rotation.y = pose.reversingWheel2AngleRad
    if (cRef.current) cRef.current.rotation.y = meshOffsets.center + pose.centerWheelAngleRad
    if (tRef.current) tRef.current.rotation.y = meshOffsets.third + pose.thirdWheelAngleRad
    if (fRef.current) fRef.current.rotation.y = meshOffsets.fourth + pose.fourthWheelAngleRad
    if (chronRef.current) chronRef.current.rotation.y = meshOffsets.escape + pose.escapeWheelAngleRad
    if (forkRef.current) forkRef.current.rotation.y = pose.palletForkAngleRad
    if (balRef.current) balRef.current.rotation.y = pose.balanceWheelAngleRad
    if (overcoilRef.current) overcoilRef.current.scale.set(pose.hairspringScale, 1, pose.hairspringScale)
    if (rotorRef.current) rotorRef.current.rotation.y = pose.rotorAngleRad
    if (crownRef.current) crownRef.current.rotation.x = manualCrownAngleRad
  })

  const e = explodeAmount
  const click = (pid: string) => (ev: { stopPropagation: () => void }) => {
    ev.stopPropagation()
    onSelectPart?.(pid)
  }

  const yB = 0.98 + e * 2.5
  const yTrain = 1.62 + e * 4.6
  const yChron = 2.52 + e * 7.2
  const yBridge = 2.98 + e * 9.0
  const yRev = 3.42 + e * 10.2
  const yBal = 3.25 + e * 11.4
  const yRotor = 4.35 + e * 14.5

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

      {/* Keyless Crown */}
      {stepVisible(installedSteps, 'keyless_works', 'winding_stem') && (
        <group ref={crownRef} position={[-14.8, 0.6 + e * 1.5, 0]} onClick={click('crown_stem')}>
          <mesh position={[3.2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.32, 0.32, 6.4, 16]} />
            <meshStandardMaterial color={palette.crown} metalness={0.82} roughness={0.24} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[1.55, 1.55, 1.45, 24]} />
            <meshStandardMaterial color={palette.crown} metalness={0.86} roughness={0.2} />
          </mesh>
        </group>
      )}

      {/* High-Capacity Thin-Wall 70h Mainspring Barrel */}
      {stepVisible(installedSteps, 'barrel') && (
        <group
          ref={barrelRef}
          position={[NH35_LAYOUT.barrel[0], yB, NH35_LAYOUT.barrel[1]]}
          onClick={click('mainspring_barrel')}
          onPointerOver={() => setHoverCursor(true)}
          onPointerOut={() => setHoverCursor(false)}
        >
          <mesh geometry={geos.barrelDrum} castShadow>
            <meshStandardMaterial color={palette.barrel} metalness={0.88} roughness={0.22} />
          </mesh>
          <mesh position={[0, 0.45, 0]}>
            <cylinderGeometry args={[0.72, 0.72, 1.65, 20]} />
            <meshStandardMaterial color="#E2E8F0" metalness={0.9} roughness={0.18} />
          </mesh>
        </group>
      )}

      {/* Going Train + Skeletonized Chronergy Escape Wheel */}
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
          <mesh
            ref={chronRef}
            geometry={geos.chronergyEscape}
            position={[NH35_LAYOUT.escape[0], yChron, NH35_LAYOUT.escape[1]]}
            onClick={click('escape_wheel')}
            onPointerOver={() => setHoverCursor(true)}
            onPointerOut={() => setHoverCursor(false)}
          >
            <meshStandardMaterial color="#E2E8F0" metalness={0.92} roughness={0.18} />
          </mesh>
        </group>
      )}

      {/* Chronergy Offset Skeleton Fork */}
      {stepVisible(installedSteps, 'pallet_fork') && (
        <group
          ref={forkRef}
          position={[NH35_LAYOUT.pallet[0], yChron + 0.06, NH35_LAYOUT.pallet[1]]}
          onClick={click('pallet_fork')}
        >
          <mesh position={[-1.7, 0, 0]}>
            <boxGeometry args={[3.5, 0.16, 0.28]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.88} roughness={0.22} />
          </mesh>
          <mesh position={[0.85, 0, 0.72]} rotation={[0, 0.42, 0]}>
            <boxGeometry args={[1.9, 0.16, 0.22]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.88} roughness={0.22} />
          </mesh>
          <mesh position={[0.85, 0, -0.72]} rotation={[0, -0.42, 0]}>
            <boxGeometry args={[1.9, 0.16, 0.22]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.88} roughness={0.22} />
          </mesh>
        </group>
      )}

      {/* Main Train Bridge */}
      {(layerVisibility.bridges ?? true) && stepVisible(installedSteps, 'train_bridge') && (
        <group position={[0, yBridge, 0]}>
          <mesh geometry={geos.trainBridge} receiveShadow castShadow>
            <meshStandardMaterial
              key={stripeTex?.uuid ?? 'rx-tb'}
              color={stripeTex && isRealistic ? '#ffffff' : palette.bridge}
              map={stripeTex ?? undefined}
              metalness={palette.metalnessBridge}
              roughness={palette.roughnessBridge}
            />
          </mesh>
          {[NH35_LAYOUT.center, NH35_LAYOUT.third, NH35_LAYOUT.fourth].map(([jx, jz], i) => (
            <RubyJewelCup key={i} position={[jx, 0.24, jz]} color={palette.jewel} />
          ))}
        </group>
      )}

      {/* NO MAGIC LEVER: UNMISTAKABLE TWIN CRIMSON/MAGENTA ANODIZED REVERSING WHEELS */}
      {stepVisible(installedSteps, 'magic_lever', 'ratchet_click') && (
        <group position={[-1.4, yRev, -7.8]}>
          {[
            { ref: rev1Ref, x: -1.75, z: 0.7 },
            { ref: rev2Ref, x: 1.75, z: 0.45 },
          ].map((rw, idx) => (
            <group
              key={idx}
              ref={rw.ref}
              position={[rw.x, 0, rw.z]}
              onClick={click('reversing_wheels')}
              onPointerOver={() => setHoverCursor(true)}
              onPointerOut={() => setHoverCursor(false)}
            >
              <mesh geometry={geos.reverserWheel} castShadow>
                <meshStandardMaterial color="#E11D48" metalness={0.62} roughness={0.24} />
              </mesh>
              {/* Inner clutch pawl hub */}
              <mesh position={[0, 0.16, 0]}>
                <cylinderGeometry args={[0.58, 0.58, 0.16, 16]} />
                <meshStandardMaterial color="#E2E8F0" metalness={0.9} roughness={0.18} />
              </mesh>
              <RubyJewelCup position={[0, 0.26, 0]} color="#FB7185" radius={0.26} />
            </group>
          ))}
          {/* Reversing bridge plate retaining twin crimson gears */}
          <mesh position={[0, 0.28, 0.6]} castShadow>
            <boxGeometry args={[5.6, 0.18, 1.55]} />
            <meshStandardMaterial color={palette.bridge} metalness={0.86} roughness={0.26} />
          </mesh>
        </group>
      )}

      {/* BLUE PARACHROM OVERCOIL BALANCE + THICK TRAVERSING BRIDGE + MICROSTELLA NUTS */}
      {stepVisible(installedSteps, 'balance_assembly') && (
        <group>
          <group position={[NH35_LAYOUT.balance[0], yBal, NH35_LAYOUT.balance[1]]}>
            <group
              ref={balRef}
              onClick={click('blue_parachrom')}
              onPointerOver={() => setHoverCursor(true)}
              onPointerOut={() => setHoverCursor(false)}
            >
              <mesh rotation={[-Math.PI / 2, 0, 0]} castShadow>
                <torusGeometry args={[4.35, 0.3, 12, 48]} />
                <meshStandardMaterial color="#E3C068" metalness={0.88} roughness={0.22} />
              </mesh>
              {[0, 1].map((sp) => (
                <mesh key={sp} rotation={[0, sp * Math.PI * 0.5, 0]}>
                  <boxGeometry args={[8.4, 0.16, 0.36]} />
                  <meshStandardMaterial color="#E3C068" metalness={0.88} roughness={0.22} />
                </mesh>
              ))}
              {/* 4 Gold Microstella Regulating Star Nuts inside Balance Rim */}
              {Array.from({ length: 4 }).map((_, i) => {
                const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25
                return (
                  <mesh key={i} position={[Math.cos(a) * 3.72, 0.08, Math.sin(a) * 3.72]}>
                    <cylinderGeometry args={[0.28, 0.28, 0.22, 8]} />
                    <meshStandardMaterial color="#F59E0B" metalness={0.92} roughness={0.16} />
                  </mesh>
                )
              })}
            </group>

            {/* Vivid Electric-Blue Parachrom Hairspring Rising Physically in +Y Breguet Overcoil! */}
            <mesh
              ref={overcoilRef}
              geometry={geos.blueOvercoil}
              position={[0, 0.26, 0]}
              onClick={click('blue_parachrom')}
            >
              <meshStandardMaterial color="#2563EB" metalness={0.78} roughness={0.18} emissive="#1D4ED8" emissiveIntensity={0.22} />
            </mesh>
          </group>

          {/* Thick Chamfered Traversing Balance Bridge (Secured at BOTH ends w/ 2 screws) */}
          {(layerVisibility.bridges ?? true) && (
            <group position={[NH35_LAYOUT.balance[0], yBal + 0.78, NH35_LAYOUT.balance[1]]} rotation={[0, -0.22, 0]}>
              <mesh castShadow receiveShadow>
                <boxGeometry args={[13.6, 0.52, 2.55]} />
                <meshStandardMaterial color={palette.bridge} metalness={0.88} roughness={0.24} />
              </mesh>
              <RubyJewelCup position={[0, 0.28, 0]} color={palette.jewel} radius={0.55} />
              <SlottedScrew position={[-5.7, 0.28, 0]} color="#CBD5E1" radius={0.42} />
              <SlottedScrew position={[5.7, 0.28, 0]} color="#CBD5E1" radius={0.42} />
            </group>
          )}
        </group>
      )}

      {/* Openworked Ball-Bearing Perpetual Rotor (Showing 7 Center Steel Balls!) */}
      {(layerVisibility.rotor ?? true) && stepVisible(installedSteps, 'rotor') && (
        <group
          ref={rotorRef}
          position={[0, yRotor, 0]}
          onClick={(ev) => {
            ev.stopPropagation()
            onSelectPart?.('automatic_rotor')
            useWatchStore.getState().spinRotor(1.15, 1.8)
          }}
          onPointerOver={() => setHoverCursor(true)}
          onPointerOut={() => setHoverCursor(false)}
        >
          <mesh geometry={geos.perpetualRotor} castShadow>
            <meshStandardMaterial
              color={palette.rotor}
              metalness={0.88}
              roughness={0.24}
              transparent
              opacity={mode === 'educational' ? 0.76 : 0.94}
            />
          </mesh>
          {/* Central Steel Ball-Bearing Race with 7 Exposed Bearing Balls */}
          <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.92, 1.72, 28]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.88} roughness={0.26} side={THREE.DoubleSide} />
          </mesh>
          {Array.from({ length: 7 }).map((_, i) => {
            const a = (i / 7) * Math.PI * 2
            return (
              <mesh key={i} position={[Math.cos(a) * 1.32, 0.2, Math.sin(a) * 1.32]}>
                <sphereGeometry args={[0.24, 12, 12]} />
                <meshStandardMaterial color="#F8FAFC" metalness={0.96} roughness={0.1} />
              </mesh>
            )
          })}
        </group>
      )}
    </group>
  )
}
