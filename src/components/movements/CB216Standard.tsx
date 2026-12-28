/**
 * CalibreBench Dedicated Architecture: CB-216 Standard Auto (`cb_216`).
 *
 * Signature physical features:
 * - Single flat alloy mainspring barrel
 * - True V-shaped twin-pawl winding lever riding an eccentric pin cam beside reduction wheel
 * - Standard 15T club-tooth Swiss lever escapement + 2-stone pallet fork
 * - Single-arm cantilevered balance cock (1 securing screw)
 * - Broad stamped half-disc oscillating rotor with heavy outer mass rim
 */

import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CB216_TRAIN_SPEC } from '../../engine/kinematics'
import { useWatchStore } from '../../store/watchStore'
import {
  CB216_LAYOUT,
  createBalanceCockGeometry,
  createEscapeWheelGeometry,
  createGearGeometry,
  createPalletCockGeometry,
  createPalletForkGeometry,
  createRotorGeometry,
  createSpiralSpringGeometry,
  createTrainBridgeGeometry,
  EDUCATIONAL_COLORS,
  getMovementPalette,
} from '../gearGeometry'
import { createGenevaStripesTexture } from '../horologyTextures'
import { MachinedMainplate } from '../MovementParts3D'
import {
  createTwinPawlLeverGeometry,
  RubyJewelCup,
  sampleCaliberPose,
  setHoverCursor,
  SlottedScrew,
  stepVisible,
  useDisposedGeometries,
  type MovementComponentProps,
} from './sharedParts'

export function CB216StandardMovement({
  mode,
  theme,
  explodeAmount = 0,
  layerVisibility = { rotor: true, bridges: true, mainplate: true },
  selectedPartId,
  onSelectPart,
  installedSteps,
  isBenchMode = false,
  isOperational = true,
  amplitudeOverrideDeg,
}: MovementComponentProps) {
  const palette = getMovementPalette(mode)
  const isRealistic = mode === 'realistic'
  const [genevaTex, setGenevaTex] = useState<THREE.CanvasTexture | null>(null)

  useEffect(() => {
    const tex = createGenevaStripesTexture(theme, isRealistic)
    setGenevaTex(tex)
    return () => tex.dispose()
  }, [theme, isRealistic])

  const geos = useDisposedGeometries(() => {
    const { radii } = CB216_LAYOUT
    const rotorGeos = createRotorGeometry(1.65, 12.7, 0.45)
    return {
      barrelDrum: createGearGeometry(CB216_TRAIN_SPEC.barrelTeeth, radii.barrelOuter, radii.barrelPitch - 0.18, 0.52, 0),
      mainspring: createSpiralSpringGeometry(0.9, 4.9, 5.2, 0.085, 0.46),
      ratchet: createGearGeometry(36, radii.ratchetOuter, radii.ratchetOuter - 0.35, 0.28, 6, 0.34),
      crownWheel: createGearGeometry(28, 2.35, 2.05, 0.28, 0, 0.32),
      windingPinion: createGearGeometry(14, 1.05, 0.82, 0.6, 0, 0.4),
      centerPinion: createGearGeometry(CB216_TRAIN_SPEC.centerPinionLeaves, radii.centerPinionPitch + 0.16, radii.centerPinionPitch - 0.14, 0.56, 0, 0.35),
      centerWheel: createGearGeometry(CB216_TRAIN_SPEC.centerWheelTeeth, radii.centerPitch + 0.18, radii.centerPitch - 0.15, 0.28, 5, 0.26),
      thirdPinion: createGearGeometry(CB216_TRAIN_SPEC.thirdPinionLeaves, radii.thirdPinionPitch + 0.14, radii.thirdPinionPitch - 0.12, 0.55, 0, 0.35),
      thirdWheel: createGearGeometry(CB216_TRAIN_SPEC.thirdWheelTeeth, radii.thirdPitch + 0.16, radii.thirdPitch - 0.14, 0.26, 5, 0.26),
      fourthPinion: createGearGeometry(CB216_TRAIN_SPEC.fourthPinionLeaves, radii.fourthPinionPitch + 0.13, radii.fourthPinionPitch - 0.12, 0.55, 0, 0.35),
      fourthWheel: createGearGeometry(CB216_TRAIN_SPEC.fourthWheelTeeth, radii.fourthPitch + 0.14, radii.fourthPitch - 0.12, 0.25, 5, 0.26),
      escapePinion: createGearGeometry(CB216_TRAIN_SPEC.escapePinionLeaves, radii.escapePinionPitch + 0.1, radii.escapePinionPitch - 0.09, 0.5, 0, 0.35),
      escapeWheel: createEscapeWheelGeometry(CB216_TRAIN_SPEC.escapeWheelTeeth, radii.escapeOuter, 0.22),
      palletFork: createPalletForkGeometry(0.22),
      palletCock: createPalletCockGeometry(0.28),
      hairspring: createSpiralSpringGeometry(0.42, 2.35, 5.5, 0.045, 0.16),
      trainBridge: createTrainBridgeGeometry(0.4),
      balanceCock: createBalanceCockGeometry(0.38),
      twinPawlLever: createTwinPawlLeverGeometry(0.24),
      reductionGear: createGearGeometry(26, 2.3, 2.02, 0.24, 0, 0.3),
      rotorBody: rotorGeos.body,
      rotorRim: rotorGeos.heavyRim,
    }
  })

  const barrelRef = useRef<THREE.Group>(null)
  const mainspringRef = useRef<THREE.Mesh>(null)
  const ratchetRef = useRef<THREE.Mesh>(null)
  const crownWheelRef = useRef<THREE.Mesh>(null)
  const clickRef = useRef<THREE.Group>(null)
  const crownAssyRef = useRef<THREE.Group>(null)
  const crownSpinRef = useRef<THREE.Group>(null)
  const centerRef = useRef<THREE.Group>(null)
  const thirdRef = useRef<THREE.Group>(null)
  const fourthRef = useRef<THREE.Group>(null)
  const escapeRef = useRef<THREE.Group>(null)
  const palletRef = useRef<THREE.Group>(null)
  const balanceRef = useRef<THREE.Group>(null)
  const hairspringRef = useRef<THREE.Mesh>(null)
  const twinPawlRef = useRef<THREE.Mesh>(null)
  const reductionRef = useRef<THREE.Mesh>(null)
  const rotorRef = useRef<THREE.Group>(null)

  useFrame(() => {
    const { pose, manualCrownAngleRad, crownPosition } = sampleCaliberPose({
      engineType: 'mechanical',
      defaultBeatRateVph: 21600,
      powerReserveHours: 41,
      isBenchMode,
      isOperational,
      amplitudeOverrideDeg,
    })

    const { meshOffsets } = CB216_LAYOUT
    if (barrelRef.current) barrelRef.current.rotation.y = meshOffsets.barrel + pose.barrelAngleRad
    if (mainspringRef.current) {
      const coilScale = 1 - pose.mainspringTension * 0.2
      mainspringRef.current.scale.set(coilScale, 1, coilScale)
      mainspringRef.current.rotation.y = pose.ratchetAngleRad
    }
    if (ratchetRef.current) ratchetRef.current.rotation.y = pose.ratchetAngleRad
    if (crownWheelRef.current) crownWheelRef.current.rotation.y = -pose.ratchetAngleRad * 1.25
    if (clickRef.current) clickRef.current.rotation.y = pose.clickAngleRad
    if (crownAssyRef.current) crownAssyRef.current.position.x = -14.8 - crownPosition * 1.15
    if (crownSpinRef.current) crownSpinRef.current.rotation.x = manualCrownAngleRad

    if (centerRef.current) centerRef.current.rotation.y = meshOffsets.center + pose.centerWheelAngleRad
    if (thirdRef.current) thirdRef.current.rotation.y = meshOffsets.third + pose.thirdWheelAngleRad
    if (fourthRef.current) fourthRef.current.rotation.y = meshOffsets.fourth + pose.fourthWheelAngleRad
    if (escapeRef.current) escapeRef.current.rotation.y = meshOffsets.escape + pose.escapeWheelAngleRad
    if (palletRef.current) palletRef.current.rotation.y = pose.palletForkAngleRad
    if (balanceRef.current) balanceRef.current.rotation.y = pose.balanceWheelAngleRad
    if (hairspringRef.current) hairspringRef.current.scale.set(pose.hairspringScale, 1, pose.hairspringScale)
    if (twinPawlRef.current) {
      twinPawlRef.current.position.x = -2.2 + Math.cos(pose.rotorAngleRad * 2) * 0.28
      twinPawlRef.current.rotation.y = -0.35 + Math.sin(pose.rotorAngleRad * 2) * 0.14
    }
    if (reductionRef.current) reductionRef.current.rotation.y = Math.abs(pose.rotorAngleRad) * 0.45 + pose.ratchetAngleRad * 0.5
    if (rotorRef.current) rotorRef.current.rotation.y = pose.rotorAngleRad
  })

  const e = explodeAmount
  const yKeyless = 0.58 + e * 1.5
  const yBarrel = 0.95 + e * 2.5
  const yCenter = 1.38 + e * 3.6
  const yThird = 1.78 + e * 4.7
  const yFourth = 2.18 + e * 5.8
  const yEscape = 2.52 + e * 6.9
  const yPallet = 2.58 + e * 8.1
  const yBridge = 2.98 + e * 9.3
  const yRatchet = 3.35 + e * 10.4
  const yBalance = 3.22 + e * 11.4
  const yBalanceCock = 3.65 + e * 12.6
  const yRotor = 4.25 + e * 14.5

  const emissiveFor = (pid: string, col: string) => (selectedPartId === pid ? col : '#000000')
  const emissiveInt = (pid: string) => (selectedPartId === pid ? 0.35 : 0)
  const click = (pid: string) => (ev: { stopPropagation: () => void }) => {
    ev.stopPropagation()
    onSelectPart?.(pid)
  }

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

      {/* Keyless Works */}
      {stepVisible(installedSteps, 'keyless_works', 'winding_stem') && (
        <group position={[0, yKeyless, 0]}>
          {stepVisible(installedSteps, 'keyless_works') && (
            <mesh
              geometry={geos.windingPinion}
              position={[CB216_LAYOUT.windingPinion[0], 0, CB216_LAYOUT.windingPinion[1]]}
              rotation={[0, 0, Math.PI / 2]}
            >
              <meshStandardMaterial color={palette.screw} metalness={0.85} roughness={0.24} />
            </mesh>
          )}
          {stepVisible(installedSteps, 'winding_stem') && (
            <group
              ref={crownAssyRef}
              position={[-14.8, 0, 0]}
              onClick={(ev) => {
                ev.stopPropagation()
                onSelectPart?.('crown_stem')
                const st = useWatchStore.getState()
                if (st.activeTab === 'learn' && st.crownPosition === 0) st.windMainspring(3.5)
              }}
              onPointerOver={() => setHoverCursor(true)}
              onPointerOut={() => setHoverCursor(false)}
            >
              <mesh position={[3.2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.32, 0.32, 6.4, 16]} />
                <meshStandardMaterial color={palette.crown} metalness={0.8} roughness={0.25} />
              </mesh>
              <group ref={crownSpinRef}>
                <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                  <cylinderGeometry args={[1.55, 1.55, 1.45, 24]} />
                  <meshStandardMaterial
                    color={palette.crown}
                    metalness={0.84}
                    roughness={0.22}
                    emissive={emissiveFor('crown_stem', EDUCATIONAL_COLORS.pullHighlight)}
                    emissiveIntensity={emissiveInt('crown_stem')}
                  />
                </mesh>
              </group>
            </group>
          )}
        </group>
      )}

      {/* Single Flat Mainspring Barrel */}
      {stepVisible(installedSteps, 'barrel') && (
        <group
          ref={barrelRef}
          position={[CB216_LAYOUT.barrel[0], yBarrel, CB216_LAYOUT.barrel[1]]}
          onClick={click('mainspring_barrel')}
          onPointerOver={() => setHoverCursor(true)}
          onPointerOut={() => setHoverCursor(false)}
        >
          <mesh geometry={geos.barrelDrum} castShadow>
            <meshStandardMaterial
              color={palette.barrel}
              metalness={palette.metalnessWheel}
              roughness={palette.roughnessWheel}
              emissive={emissiveFor('mainspring_barrel', palette.barrel)}
              emissiveIntensity={emissiveInt('mainspring_barrel')}
            />
          </mesh>
          <mesh position={[0, -0.18, 0]}>
            <cylinderGeometry args={[5.5, 5.5, 0.12, 36]} />
            <meshStandardMaterial color={palette.barrel} metalness={palette.metalnessWheel} roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.5, 0]}>
            <cylinderGeometry args={[0.75, 0.75, 1.8, 20]} />
            <meshStandardMaterial color={palette.screw} metalness={0.8} roughness={0.25} />
          </mesh>
          <mesh ref={mainspringRef} geometry={geos.mainspring} position={[0, 0.08, 0]}>
            <meshStandardMaterial color={palette.mainspring} metalness={0.7} roughness={0.3} />
          </mesh>
        </group>
      )}

      {/* Standard CB-216 4-Wheel Going Train */}
      {stepVisible(installedSteps, 'gear_train') && (
        <group>
          <group
            ref={centerRef}
            position={[CB216_LAYOUT.center[0], yCenter, CB216_LAYOUT.center[1]]}
            onClick={click('center_wheel')}
            onPointerOver={() => setHoverCursor(true)}
            onPointerOut={() => setHoverCursor(false)}
          >
            <mesh geometry={geos.centerWheel} castShadow>
              <meshStandardMaterial color={palette.centerWheel} metalness={palette.metalnessWheel} roughness={palette.roughnessWheel} />
            </mesh>
            <mesh geometry={geos.centerPinion} position={[0, yBarrel - yCenter, 0]}>
              <meshStandardMaterial color={palette.screw} metalness={0.85} roughness={0.22} />
            </mesh>
          </group>
          <group
            ref={thirdRef}
            position={[CB216_LAYOUT.third[0], yThird, CB216_LAYOUT.third[1]]}
            onClick={click('third_wheel')}
            onPointerOver={() => setHoverCursor(true)}
            onPointerOut={() => setHoverCursor(false)}
          >
            <mesh geometry={geos.thirdWheel} castShadow>
              <meshStandardMaterial color={palette.thirdWheel} metalness={palette.metalnessWheel} roughness={palette.roughnessWheel} />
            </mesh>
            <mesh geometry={geos.thirdPinion} position={[0, yCenter - yThird, 0]}>
              <meshStandardMaterial color={palette.screw} metalness={0.85} roughness={0.22} />
            </mesh>
          </group>
          <group
            ref={fourthRef}
            position={[CB216_LAYOUT.fourth[0], yFourth, CB216_LAYOUT.fourth[1]]}
            onClick={click('fourth_wheel')}
            onPointerOver={() => setHoverCursor(true)}
            onPointerOut={() => setHoverCursor(false)}
          >
            <mesh geometry={geos.fourthWheel} castShadow>
              <meshStandardMaterial color={palette.fourthWheel} metalness={palette.metalnessWheel} roughness={palette.roughnessWheel} />
            </mesh>
            <mesh geometry={geos.fourthPinion} position={[0, yThird - yFourth, 0]}>
              <meshStandardMaterial color={palette.screw} metalness={0.85} roughness={0.22} />
            </mesh>
          </group>
          <group
            ref={escapeRef}
            position={[CB216_LAYOUT.escape[0], yEscape, CB216_LAYOUT.escape[1]]}
            onClick={click('escape_wheel')}
            onPointerOver={() => setHoverCursor(true)}
            onPointerOut={() => setHoverCursor(false)}
          >
            <mesh geometry={geos.escapeWheel} castShadow>
              <meshStandardMaterial color={palette.escapeWheel} metalness={palette.metalnessWheel} roughness={palette.roughnessWheel} />
            </mesh>
            <mesh geometry={geos.escapePinion} position={[0, yFourth - yEscape, 0]}>
              <meshStandardMaterial color={palette.screw} metalness={0.85} roughness={0.22} />
            </mesh>
          </group>
        </group>
      )}

      {/* 15T Swiss Lever Escapement & Pallet Cock */}
      {stepVisible(installedSteps, 'pallet_fork') && (
        <group
          ref={palletRef}
          position={[CB216_LAYOUT.pallet[0], yPallet, CB216_LAYOUT.pallet[1]]}
          onClick={click('pallet_fork')}
          onPointerOver={() => setHoverCursor(true)}
          onPointerOut={() => setHoverCursor(false)}
        >
          <mesh geometry={geos.palletFork} castShadow>
            <meshStandardMaterial color={palette.palletFork} metalness={palette.metalnessWheel} roughness={palette.roughnessWheel} />
          </mesh>
          <mesh position={[1.7, 0.04, 0.48]} rotation={[0, 0.35, 0]}>
            <boxGeometry args={[0.38, 0.24, 0.14]} />
            <meshPhysicalMaterial color={palette.jewel} transparent opacity={0.9} />
          </mesh>
          <mesh position={[1.05, 0.04, -1.32]} rotation={[0, -0.35, 0]}>
            <boxGeometry args={[0.38, 0.24, 0.14]} />
            <meshPhysicalMaterial color={palette.jewel} transparent opacity={0.9} />
          </mesh>
        </group>
      )}
      {(layerVisibility.bridges ?? true) && stepVisible(installedSteps, 'pallet_cock') && (
        <mesh geometry={geos.palletCock} position={[0, yBridge - 0.12, 0]}>
          <meshStandardMaterial color={palette.bridge} metalness={palette.metalnessBridge} roughness={palette.roughnessBridge} />
        </mesh>
      )}

      {/* Train Wheel Bridge + Upper Jewel Caps + Slotted Screws */}
      {(layerVisibility.bridges ?? true) && stepVisible(installedSteps, 'train_bridge') && (
        <group position={[0, yBridge, 0]}>
          <mesh geometry={geos.trainBridge} receiveShadow castShadow>
            <meshStandardMaterial
              key={genevaTex?.uuid ?? 'cb216-tb'}
              color={genevaTex && isRealistic ? '#ffffff' : palette.bridge}
              map={genevaTex ?? undefined}
              metalness={palette.metalnessBridge}
              roughness={palette.roughnessBridge}
            />
          </mesh>
          {[CB216_LAYOUT.center, CB216_LAYOUT.third, CB216_LAYOUT.fourth, CB216_LAYOUT.escape].map(([jx, jz], i) => (
            <RubyJewelCup key={i} position={[jx, 0.23, jz]} color={palette.jewel} />
          ))}
          <SlottedScrew position={[-2.2, 0.25, -7.2]} color={palette.screw} />
          <SlottedScrew position={[6.4, 0.25, -2.5]} rotationY={0.7} color={palette.screw} />
          <SlottedScrew position={[4.9, 0.25, 6.2]} rotationY={1.4} color={palette.screw} />
        </group>
      )}

      {/* Ratchet, Click & Crown Wheel */}
      {stepVisible(installedSteps, 'ratchet_click') && (
        <group position={[0, yRatchet, 0]}>
          <mesh
            ref={ratchetRef}
            geometry={geos.ratchet}
            position={[CB216_LAYOUT.barrel[0], 0, CB216_LAYOUT.barrel[1]]}
            onClick={click('ratchet_wheel')}
          >
            <meshStandardMaterial color={palette.ratchet} metalness={palette.metalnessWheel} roughness={palette.roughnessWheel} />
          </mesh>
          <mesh
            ref={crownWheelRef}
            geometry={geos.crownWheel}
            position={[CB216_LAYOUT.crownWheel[0], -0.1, CB216_LAYOUT.crownWheel[1]]}
          >
            <meshStandardMaterial color={palette.crownWheel} metalness={palette.metalnessWheel} roughness={palette.roughnessWheel} />
          </mesh>
          <group ref={clickRef} position={[CB216_LAYOUT.click[0], 0, CB216_LAYOUT.click[1]]}>
            <mesh position={[-1.0, 0, 0.35]} rotation={[0, -0.45, 0]}>
              <boxGeometry args={[2.1, 0.22, 0.45]} />
              <meshStandardMaterial color={palette.click} metalness={0.75} roughness={0.32} />
            </mesh>
          </group>
        </group>
      )}

      {/* V-Shaped Twin-Pawl Bidirectional Lever & Reduction Gear */}
      {stepVisible(installedSteps, 'magic_lever') && (
        <group position={[0, yRatchet + 0.28, 0]}>
          <mesh
            ref={reductionRef}
            geometry={geos.reductionGear}
            position={[-2.4, -0.05, -2.5]}
            onClick={click('automatic_rotor')}
          >
            <meshStandardMaterial color={palette.fourthWheel} metalness={palette.metalnessWheel} roughness={0.28} />
          </mesh>
          <mesh
            ref={twinPawlRef}
            geometry={geos.twinPawlLever}
            position={[-2.2, 0.12, -0.2]}
            rotation={[0, -0.35, 0]}
            onClick={click('automatic_rotor')}
          >
            <meshStandardMaterial color={palette.palletFork} metalness={0.84} roughness={0.24} />
          </mesh>
        </group>
      )}

      {/* Balance Wheel & Single-Arm Cantilevered Balance Cock (1 screw) */}
      {stepVisible(installedSteps, 'balance_assembly') && (
        <group>
          <group position={[CB216_LAYOUT.balance[0], yBalance, CB216_LAYOUT.balance[1]]}>
            <group
              ref={balanceRef}
              onClick={click('balance_wheel')}
              onPointerOver={() => setHoverCursor(true)}
              onPointerOut={() => setHoverCursor(false)}
            >
              <mesh rotation={[-Math.PI / 2, 0, 0]} castShadow>
                <torusGeometry args={[4.25, 0.28, 12, 48]} />
                <meshStandardMaterial color={palette.balanceWheel} metalness={palette.metalnessWheel} roughness={palette.roughnessWheel} />
              </mesh>
              {[0, 1, 2].map((sp) => (
                <mesh key={sp} rotation={[0, (sp * Math.PI * 2) / 3, 0]}>
                  <boxGeometry args={[8.2, 0.16, 0.34]} />
                  <meshStandardMaterial color={palette.balanceWheel} metalness={palette.metalnessWheel} roughness={palette.roughnessWheel} />
                </mesh>
              ))}
              <mesh position={[0.75, yPallet - yBalance, 0]}>
                <cylinderGeometry args={[0.16, 0.16, 0.45, 12]} />
                <meshPhysicalMaterial color={palette.jewel} transparent opacity={0.9} />
              </mesh>
            </group>
            <mesh ref={hairspringRef} geometry={geos.hairspring} position={[0, 0.28, 0]}>
              <meshStandardMaterial color={palette.hairspring} metalness={0.82} roughness={0.22} />
            </mesh>
          </group>

          {(layerVisibility.bridges ?? true) && (
            <group position={[0, yBalanceCock, 0]}>
              <mesh geometry={geos.balanceCock} castShadow receiveShadow>
                <meshStandardMaterial
                  key={genevaTex?.uuid ?? 'cb216-bc'}
                  color={genevaTex && isRealistic ? '#ffffff' : palette.bridge}
                  map={genevaTex ?? undefined}
                  metalness={palette.metalnessBridge}
                  roughness={palette.roughnessBridge}
                />
              </mesh>
              <RubyJewelCup position={[CB216_LAYOUT.balance[0], 0.24, CB216_LAYOUT.balance[1]]} color={palette.jewel} radius={0.5} />
              <SlottedScrew position={[-11.3, 0.24, 7.2]} rotationY={0.5} color={palette.screw} />
            </group>
          )}
        </group>
      )}

      {/* Broad Stamped Half-Disc Rotor */}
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
          <mesh geometry={geos.rotorBody} castShadow>
            <meshStandardMaterial
              key={genevaTex?.uuid ?? 'cb216-rot'}
              color={genevaTex && isRealistic ? '#ffffff' : palette.rotor}
              map={genevaTex ?? undefined}
              metalness={isRealistic ? 0.86 : 0.45}
              roughness={0.28}
              transparent
              opacity={mode === 'educational' ? 0.78 : 0.96}
            />
          </mesh>
          <mesh geometry={geos.rotorRim} castShadow>
            <meshStandardMaterial color={palette.rotorRim} metalness={0.88} roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[1.65, 1.65, 0.48, 24]} />
            <meshStandardMaterial color={palette.screw} metalness={0.82} roughness={0.24} />
          </mesh>
        </group>
      )}
    </group>
  )
}
