/**
 * WatchLab Dedicated Architecture: Seiko Quartz Cal. 7N42 (`seiko_7n42`).
 *
 * Signature physical features (ZERO barrel, balance wheel, pallet fork, or automatic rotor):
 * - Slim Ø 25.6 × 2.6 mm matte dielectric insulator baseplate
 * - SR920SW 1.55 V silver-oxide coin battery with raised spring `+` clamp
 * - Emerald-green FR4 PCB with gold traces & 15-stage CMOS divider IC
 * - Cylindrical vacuum-sealed 32,768 Hz quartz tuning-fork canister
 * - Exposed wound copper electromagnetic coil bobbin + U-shaped notched soft-iron stator
 * - 2-pole Lavet magnetic stepper rotor flipping instantaneously 180° every 1.0 s
 * - Pulsing golden electromagnetic trace highlight showing 32,768 Hz -> 1 Hz energy pulse
 */

import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { createGearGeometry } from '../gearGeometry'
import {
  CoinBatteryWithClip,
  createUStatorGeometry,
  GreenPCBWithIC,
  QuartzCrystalCanister,
  sampleCaliberPose,
  setHoverCursor,
  SlottedScrew,
  stepVisible,
  useDisposedGeometries,
  WoundCopperCoil,
  type MovementComponentProps,
} from './sharedParts'

export function SeikoQuartz7N42Movement({
  mode,
  explodeAmount = 0,
  layerVisibility = { bridges: true, mainplate: true },
  onSelectPart,
  installedSteps,
  isBenchMode = false,
  isOperational = true,
}: MovementComponentProps) {
  const geos = useDisposedGeometries(() => ({
    uStator: createUStatorGeometry(8.8, 3.6, 1.35, 0.34),
    rotorPinionWheel: createGearGeometry(28, 2.25, 1.98, 0.16, 4, 0.28),
    interWheel: createGearGeometry(42, 3.1, 2.82, 0.16, 5, 0.26),
    centerWheel: createGearGeometry(54, 4.15, 3.85, 0.18, 5, 0.25),
    trainBridge: createGearGeometry(24, 3.8, 3.6, 0.18, 3, 0.28),
  }))

  const lavetRef = useRef<THREE.Group>(null)
  const centerRef = useRef<THREE.Mesh>(null)
  const interRef = useRef<THREE.Mesh>(null)
  const fourthRef = useRef<THREE.Mesh>(null)
  const crownRef = useRef<THREE.Group>(null)
  const traceMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const coilGlowRef = useRef<THREE.Mesh>(null)

  useFrame(() => {
    const { pose, manualCrownAngleRad } = sampleCaliberPose({
      engineType: 'quartz',
      defaultBeatRateVph: 21600,
      powerReserveHours: 43800,
      isBenchMode,
      isOperational,
    })

    if (lavetRef.current) lavetRef.current.rotation.y = pose.lavetStepperAngleRad
    if (fourthRef.current) fourthRef.current.rotation.y = pose.quartzSecondsAngleRad
    if (interRef.current) interRef.current.rotation.y = -pose.quartzSecondsAngleRad / 4
    if (centerRef.current) centerRef.current.rotation.y = pose.centerWheelAngleRad
    if (crownRef.current) crownRef.current.rotation.x = manualCrownAngleRad
    if (traceMatRef.current) {
      traceMatRef.current.emissiveIntensity = 0.2 + pose.quartzPulseWave * 1.4
      traceMatRef.current.opacity = 0.45 + pose.quartzPulseWave * 0.55
    }
    if (coilGlowRef.current) {
      coilGlowRef.current.scale.setScalar(1 + pose.quartzPulseWave * 0.35)
    }
  })

  const e = explodeAmount
  const click = (pid: string) => (ev: { stopPropagation: () => void }) => {
    ev.stopPropagation()
    onSelectPart?.(pid)
  }

  const isEd = mode === 'educational'
  const yPlate = 0
  const yTrain = 0.55 + e * 2.1
  const yStator = 0.85 + e * 3.8
  const yCoil = 0.95 + e * 5.4
  const yPcb = 1.05 + e * 7.2
  const yCell = 1.15 + e * 9.0

  return (
    <group>
      {/* Slim Matte Insulator Carrier Baseplate (Ø 25.6 mm -> radius 12.8) */}
      {(layerVisibility.mainplate ?? true) && stepVisible(installedSteps, 'mainplate') && (
        <group>
          <mesh position={[0, yPlate, 0]} receiveShadow>
            <cylinderGeometry args={[12.8, 12.8, 0.34, 64]} />
            <meshStandardMaterial color={isEd ? '#2D3748' : '#334155'} roughness={0.68} metalness={0.22} />
          </mesh>
          <mesh position={[0, yPlate + 0.18, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[11.8, 12.8, 64]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.85} roughness={0.28} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}

      {/* Slim Setting Crown */}
      {stepVisible(installedSteps, 'dial_hands', 'case_caseback', 'mainplate') && (
        <group ref={crownRef} position={[-13.8, 0.4 + e * 1.2, 0]} onClick={click('crown_stem')}>
          <mesh position={[2.5, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.24, 0.24, 5.0, 14]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.84} roughness={0.24} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[1.15, 1.15, 1.15, 20]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.88} roughness={0.2} />
          </mesh>
        </group>
      )}

      {/* Minimal Low-Inertia Quartz Stepping Gear Train (No Barrel / No Escapement) */}
      {stepVisible(installedSteps, 'gear_train') && (
        <group position={[0, yTrain, 0]}>
          <mesh ref={centerRef} geometry={geos.centerWheel} position={[0, 0, 0]} onClick={click('center_wheel')}>
            <meshStandardMaterial color={isEd ? '#E48850' : '#D4AF5A'} metalness={0.75} roughness={0.3} />
          </mesh>
          <mesh ref={interRef} geometry={geos.interWheel} position={[3.8, 0.14, 0.4]} onClick={click('third_wheel')}>
            <meshStandardMaterial color={isEd ? '#D3A832' : '#E2E8F0'} metalness={0.68} roughness={0.34} />
          </mesh>
          <mesh ref={fourthRef} geometry={geos.rotorPinionWheel} position={[4.5, 0.28, 3.6]} onClick={click('fourth_wheel')}>
            <meshStandardMaterial color={isEd ? '#6D9C37' : '#D4AF5A'} metalness={0.75} roughness={0.3} />
          </mesh>
        </group>
      )}

      {/* Lightweight Resin/Nickel Retaining Bridge */}
      {(layerVisibility.bridges ?? true) && stepVisible(installedSteps, 'train_bridge') && (
        <group position={[1.8, yTrain + 0.48, 1.2]} onClick={click('pcb_ic')}>
          <mesh castShadow>
            <boxGeometry args={[9.6, 0.2, 4.2]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.78} roughness={0.3} />
          </mesh>
          <SlottedScrew position={[-3.8, 0.14, 1.2]} color="#94A3B8" radius={0.34} />
          <SlottedScrew position={[3.8, 0.14, -1.2]} color="#94A3B8" radius={0.34} />
        </group>
      )}

      {/* 2-Pole Lavet Magnetic Stepper Rotor (180°/sec flip) + U-Notched Iron Stator */}
      {stepVisible(installedSteps, 'stepper_rotor') && (
        <group
          ref={lavetRef}
          position={[4.8, yStator, 1.4]}
          onClick={click('lavet_rotor')}
          onPointerOver={() => setHoverCursor(true)}
          onPointerOut={() => setHoverCursor(false)}
        >
          {/* Magnetized permanent rotor drum with red North / blue South polarity tabs */}
          <mesh castShadow>
            <cylinderGeometry args={[1.05, 1.05, 0.34, 24]} />
            <meshStandardMaterial color="#1E293B" metalness={0.45} roughness={0.35} />
          </mesh>
          <mesh position={[0.55, 0.2, 0]}>
            <boxGeometry args={[0.9, 0.08, 0.55]} />
            <meshStandardMaterial color="#E75B55" roughness={0.35} />
          </mesh>
          <mesh position={[-0.55, 0.2, 0]}>
            <boxGeometry args={[0.9, 0.08, 0.55]} />
            <meshStandardMaterial color="#38BDF8" roughness={0.35} />
          </mesh>
        </group>
      )}

      {stepVisible(installedSteps, 'u_stator') && (
        <mesh
          geometry={geos.uStator}
          position={[4.8, yStator, -0.8]}
          rotation={[0, Math.PI * 0.5, 0]}
          onClick={click('lavet_rotor')}
          onPointerOver={() => setHoverCursor(true)}
          onPointerOut={() => setHoverCursor(false)}
        >
          <meshStandardMaterial color="#94A3B8" metalness={0.86} roughness={0.25} />
        </mesh>
      )}

      {/* Exposed Wound Copper Electromagnetic Coil Bobbin */}
      {stepVisible(installedSteps, 'copper_coil') && (
        <group>
          <WoundCopperCoil
            position={[4.8, yCoil, -5.0]}
            rotationY={0.12}
            length={5.0}
            radius={1.1}
            onClick={() => onSelectPart?.('copper_coil')}
          />
          {/* Pulsing 1 Hz Electromagnetic Flux Halo around coil -> stator path */}
          <mesh
            ref={coilGlowRef}
            position={[4.8, yCoil + 0.05, -2.1]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <ringGeometry args={[1.25, 1.7, 28]} />
            <meshStandardMaterial
              ref={traceMatRef}
              color="#FBBF24"
              emissive="#F59E0B"
              emissiveIntensity={0.6}
              transparent
              opacity={0.75}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
        </group>
      )}

      {/* Emerald-Green FR4 PCB, Gold Signal Traces, 15-Stage CMOS Divider IC & Quartz Tuning Fork Tube */}
      {stepVisible(installedSteps, 'pcb_quartz') && (
        <group>
          <GreenPCBWithIC
            position={[-2.6, yPcb, 2.6]}
            rotationY={-0.18}
            width={8.6}
            depth={5.2}
            onClick={() => onSelectPart?.('pcb_ic')}
          />
          <QuartzCrystalCanister
            position={[-5.4, yPcb + 0.45, 6.8]}
            rotationY={0.32}
            onClick={() => onSelectPart?.('quartz_canister')}
          />
          {/* Gold conductor ribbon linking PCB -> Copper Coil */}
          <mesh position={[1.2, yPcb + 0.04, -1.6]} rotation={[0, -0.55, 0]}>
            <boxGeometry args={[7.2, 0.06, 0.42]} />
            <meshStandardMaterial color="#E3C068" metalness={0.92} roughness={0.18} />
          </mesh>
        </group>
      )}

      {/* SR920SW Silver-Oxide Coin Cell + Spring `+` Clamp */}
      {stepVisible(installedSteps, 'battery_clamp') && (
        <CoinBatteryWithClip
          position={[-4.6, yCell, -4.4]}
          radius={4.35}
          thickness={0.95}
          label="SR920SW"
          onClick={() => onSelectPart?.('coin_battery')}
        />
      )}
    </group>
  )
}
