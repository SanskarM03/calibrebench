/**
 * WatchLab Dedicated Architecture: Grand Seiko Spring Drive Cal. 9R65 (`gs_9r65`).
 *
 * Signature physical features (ZERO battery, ZERO balance wheel, ZERO pallet fork, ZERO tick!):
 * - Rhodium-plated Shinshu frosted striped mainplate & chamfered bridges
 * - High-torque ~72h single barrel + Seiko V-Magic Lever bidirectional rotor
 * - 72h planetary Power Reserve Differential gear
 * - Unmistakable One-Way 3-Arm Glide Wheel spinning continuously at 8 rev/s (480 RPM)
 * - Crescent Tri-Synchro Copper Stator Coil & magnetic yoke framing the Glide Wheel with
 *   glowing cyan electromagnetic braking field + compact 32,768 Hz Quartz & Flex IC bridge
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
  createCutoutRotorGeometry,
  createGlideWheelGeometry,
  createVMagicLeverGeometry,
  QuartzCrystalCanister,
  RubyJewelCup,
  sampleCaliberPose,
  setHoverCursor,
  SlottedScrew,
  stepVisible,
  useDisposedGeometries,
  WoundCopperCoil,
  type MovementComponentProps,
} from './sharedParts'

export function GrandSeiko9R65Movement({
  mode,
  theme,
  explodeAmount = 0,
  layerVisibility = { rotor: true, bridges: true, mainplate: true },
  onSelectPart,
  installedSteps,
  isBenchMode = false,
  isOperational = true,
}: MovementComponentProps) {
  const palette = getMovementPalette(mode)
  const isRealistic = mode === 'realistic'
  const [shinshuTex, setShinshuTex] = useState<THREE.CanvasTexture | null>(null)

  useEffect(() => {
    const tex = createGenevaStripesTexture(theme, isRealistic)
    setShinshuTex(tex)
    return () => tex.dispose()
  }, [theme, isRealistic])

  const geos = useDisposedGeometries(() => {
    const { radii } = NH35_LAYOUT
    return {
      barrel72h: createGearGeometry(78, 5.95, 5.58, 0.56, 0),
      centerWheel: createGearGeometry(64, radii.centerPitch + 0.18, radii.centerPitch - 0.15, 0.28, 5, 0.26),
      thirdWheel: createGearGeometry(60, radii.thirdPitch + 0.16, radii.thirdPitch - 0.14, 0.26, 5, 0.26),
      fourthWheel: createGearGeometry(84, radii.fourthPitch + 0.14, radii.fourthPitch - 0.12, 0.25, 5, 0.26),
      reserveDiff: createGearGeometry(36, 2.55, 2.25, 0.24, 3, 0.34),
      glideWheel: createGlideWheelGeometry(2.75, 0.28),
      magicLever: createVMagicLeverGeometry(0.24),
      trainBridge: createTrainBridgeGeometry(0.42),
      gsRotor: createCutoutRotorGeometry(1.7, 13.0, 0.44, 3),
    }
  })

  const barrelRef = useRef<THREE.Mesh>(null)
  const diffRef = useRef<THREE.Mesh>(null)
  const cRef = useRef<THREE.Mesh>(null)
  const tRef = useRef<THREE.Mesh>(null)
  const fRef = useRef<THREE.Mesh>(null)
  const glideRef = useRef<THREE.Group>(null)
  const brakeFieldRef = useRef<THREE.MeshStandardMaterial>(null)
  const rotorRef = useRef<THREE.Group>(null)
  const magicRef = useRef<THREE.Mesh>(null)
  const crownRef = useRef<THREE.Group>(null)

  useFrame((clock) => {
    const { pose, manualCrownAngleRad } = sampleCaliberPose({
      engineType: 'spring_drive',
      defaultBeatRateVph: 28800,
      powerReserveHours: 72,
      isBenchMode,
      isOperational,
    })

    const { meshOffsets } = NH35_LAYOUT
    if (barrelRef.current) barrelRef.current.rotation.y = meshOffsets.barrel + pose.barrelAngleRad
    if (diffRef.current) diffRef.current.rotation.y = pose.ratchetAngleRad * 0.45
    if (cRef.current) cRef.current.rotation.y = meshOffsets.center + pose.centerWheelAngleRad
    if (tRef.current) tRef.current.rotation.y = meshOffsets.third + pose.thirdWheelAngleRad
    if (fRef.current) fRef.current.rotation.y = meshOffsets.fourth + pose.fourthWheelAngleRad
    if (glideRef.current) glideRef.current.rotation.y = pose.glideWheelAngleRad
    if (rotorRef.current) rotorRef.current.rotation.y = pose.rotorAngleRad
    if (magicRef.current) {
      magicRef.current.position.x = -2.2 + Math.cos(pose.rotorAngleRad * 2) * 0.25
      magicRef.current.rotation.y = -0.35 + Math.sin(pose.rotorAngleRad * 2) * 0.14
    }
    if (crownRef.current) crownRef.current.rotation.x = manualCrownAngleRad
    if (brakeFieldRef.current) {
      const pulse = 0.45 + 0.35 * Math.sin(clock.clock.elapsedTime * 8)
      brakeFieldRef.current.emissiveIntensity = pulse
      brakeFieldRef.current.opacity = 0.22 + 0.2 * Math.sin(clock.clock.elapsedTime * 8)
    }
  })

  const e = explodeAmount
  const click = (pid: string) => (ev: { stopPropagation: () => void }) => {
    ev.stopPropagation()
    onSelectPart?.(pid)
  }

  const yB = 0.98 + e * 2.4
  const yTrain = 1.6 + e * 4.5
  const yGlide = 2.32 + e * 7.4
  const yBridge = 2.95 + e * 9.5
  const yCoil = 2.58 + e * 11.4
  const yRotor = 4.25 + e * 14.5

  return (
    <group>
      {/* Shinshu Frosted Rhodium Mainplate */}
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
      <group ref={crownRef} position={[-14.9, 0.58 + e * 1.4, 0]} onClick={click('crown_stem')}>
        <mesh position={[3.2, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.32, 0.32, 6.4, 16]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[1.55, 1.55, 1.45, 24]} />
          <meshStandardMaterial color="#CBD5E1" metalness={0.88} roughness={0.18} />
        </mesh>
      </group>

      {/* 72-Hour High-Torque Mainspring Barrel */}
      {stepVisible(installedSteps, 'barrel') && (
        <mesh
          ref={barrelRef}
          geometry={geos.barrel72h}
          position={[-5.0, yB, -4.8]}
          onClick={click('mainspring_barrel')}
          castShadow
        >
          <meshStandardMaterial color={palette.barrel} metalness={palette.metalnessWheel} roughness={palette.roughnessWheel} />
        </mesh>
      )}

      {/* Unidirectional Continuous Gear Train + 72h Reserve Differential Gear */}
      {stepVisible(installedSteps, 'gear_train') && (
        <group>
          <mesh ref={cRef} geometry={geos.centerWheel} position={[0, yTrain, 0]} onClick={click('center_wheel')}>
            <meshStandardMaterial color={palette.centerWheel} metalness={palette.metalnessWheel} roughness={palette.roughnessWheel} />
          </mesh>
          <mesh ref={tRef} geometry={geos.thirdWheel} position={[NH35_LAYOUT.third[0], yTrain + 0.3, NH35_LAYOUT.third[1]]} onClick={click('third_wheel')}>
            <meshStandardMaterial color={palette.thirdWheel} metalness={palette.metalnessWheel} roughness={palette.roughnessWheel} />
          </mesh>
          <mesh ref={fRef} geometry={geos.fourthWheel} position={[NH35_LAYOUT.fourth[0], yTrain + 0.58, NH35_LAYOUT.fourth[1]]} onClick={click('fourth_wheel')}>
            <meshStandardMaterial color={palette.fourthWheel} metalness={palette.metalnessWheel} roughness={palette.roughnessWheel} />
          </mesh>
        </group>
      )}

      {stepVisible(installedSteps, 'reserve_diff') && (
        <mesh
          ref={diffRef}
          geometry={geos.reserveDiff}
          position={[-6.8, yTrain + 0.42, 3.2]}
          onClick={click('reserve_diff')}
        >
          <meshStandardMaterial color="#D3A832" metalness={0.86} roughness={0.22} />
        </mesh>
      )}

      {/* UNMISTAKABLE ONE-WAY 3-ARM GLIDE WHEEL (Continuous 8 rps Spin, Zero Escape Oscillation!) */}
      {stepVisible(installedSteps, 'glide_wheel') && (
        <group
          ref={glideRef}
          position={[2.2, yGlide, 6.4]}
          onClick={click('glide_wheel')}
          onPointerOver={() => setHoverCursor(true)}
          onPointerOut={() => setHoverCursor(false)}
        >
          <mesh geometry={geos.glideWheel} castShadow>
            <meshStandardMaterial color="#38BDF8" metalness={0.88} roughness={0.18} />
          </mesh>
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.7, 0.7, 0.4, 20]} />
            <meshStandardMaterial color="#E2E8F0" metalness={0.92} roughness={0.16} />
          </mesh>
        </group>
      )}

      {/* TRI-SYNCHRO CRESCENT COPPER STATOR COIL + ZERO-BATTERY QUARTZ FLEX IC BRIDGE */}
      {stepVisible(installedSteps, 'tri_synchro_coil') && (
        <group position={[2.2, yCoil, 6.4]}>
          {/* Twin Crescent Stator Coils cupping Glide Wheel Rim */}
          <WoundCopperCoil
            position={[3.6, 0, -0.6]}
            rotationY={1.35}
            length={4.0}
            radius={0.95}
            pulseGlow={0.75}
            onClick={() => onSelectPart?.('tri_synchro_coil')}
          />
          {/* Curved Iron Stator Yoke + Electromagnetic Eddy-Current Field Ring */}
          <mesh position={[0, -0.1, 0]} rotation={[-Math.PI / 2, 0, -Math.PI * 0.45]}>
            <ringGeometry args={[2.95, 3.85, 36, 1, 0, Math.PI * 1.15]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.86} roughness={0.24} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[2.2, 3.2, 36]} />
            <meshStandardMaterial
              ref={brakeFieldRef}
              color="#38BDF8"
              emissive="#38BDF8"
              emissiveIntensity={0.65}
              transparent
              opacity={0.35}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {stepVisible(installedSteps, 'quartz_flex_ic') && (
        <group position={[-4.5, yCoil + 0.15, 7.2]} onClick={click('tri_synchro_coil')}>
          {/* Golden Flex Foil Strip + Ultra-Low-Power ~25 nW IC + Sealed Quartz Canister */}
          <mesh castShadow>
            <boxGeometry args={[6.8, 0.16, 3.2]} />
            <meshStandardMaterial color="#D97706" metalness={0.75} roughness={0.28} />
          </mesh>
          <mesh position={[1.2, 0.22, 0]}>
            <boxGeometry args={[2.4, 0.34, 1.8]} />
            <meshStandardMaterial color="#111827" roughness={0.42} />
          </mesh>
          <QuartzCrystalCanister
            position={[-1.8, 0.48, 0]}
            rotationY={0.1}
            onClick={() => onSelectPart?.('quartz_canister')}
          />
        </group>
      )}

      {/* Shinshu Striped Main Bridge */}
      {(layerVisibility.bridges ?? true) && stepVisible(installedSteps, 'train_bridge') && (
        <group position={[0, yBridge, 0]}>
          <mesh geometry={geos.trainBridge} receiveShadow castShadow>
            <meshStandardMaterial
              key={shinshuTex?.uuid ?? 'gs-tb'}
              color={shinshuTex && isRealistic ? '#ffffff' : palette.bridge}
              map={shinshuTex ?? undefined}
              metalness={palette.metalnessBridge}
              roughness={palette.roughnessBridge}
            />
          </mesh>
          {[NH35_LAYOUT.center, NH35_LAYOUT.third, NH35_LAYOUT.fourth].map(([jx, jz], i) => (
            <RubyJewelCup key={i} position={[jx, 0.24, jz]} color={palette.jewel} />
          ))}
          <SlottedScrew position={[6.4, 0.24, -2.5]} color="#1E4D8C" />
        </group>
      )}

      {/* Seiko Bidirectional Magic Lever */}
      {stepVisible(installedSteps, 'magic_lever') && (
        <mesh
          ref={magicRef}
          geometry={geos.magicLever}
          position={[-2.2, yBridge + 0.42, -0.4]}
          rotation={[0, -0.35, 0]}
          onClick={click('automatic_rotor')}
        >
          <meshStandardMaterial color={palette.fourthWheel} metalness={0.85} roughness={0.24} />
        </mesh>
      )}

      {/* Openworked Grand Seiko Rotor */}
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
          <mesh geometry={geos.gsRotor} castShadow>
            <meshStandardMaterial
              key={shinshuTex?.uuid ?? 'gs-rot'}
              color={shinshuTex && isRealistic ? '#ffffff' : palette.rotor}
              map={shinshuTex ?? undefined}
              metalness={0.86}
              roughness={0.24}
              transparent
              opacity={mode === 'educational' ? 0.78 : 0.95}
            />
          </mesh>
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[1.7, 1.7, 0.46, 24]} />
            <meshStandardMaterial color="#E3C068" metalness={0.88} roughness={0.2} />
          </mesh>
        </group>
      )}
    </group>
  )
}
