/**
 * WatchLab Dedicated Architecture: Seiko Meca-Quartz Chrono Cal. VK63 (`seiko_vk63`).
 *
 * Signature physical features (Two Distinct Stacked Decks!):
 * - Lower Electronic Quartz Deck: SR936SW coin cell, crescent green PCB/IC, quartz tube, TWO copper coils
 * - Upper Brushed-Steel Mechanical Chronograph Deck:
 *   - 3 asymmetrical heart-shaped reset cams (center chrono, 60-min, 24h)
 *   - Pivoting 2 o'clock Start/Stop mechanical operating lever
 *   - Spring-loaded Y-shaped Dual-Beak Reset Hammer striking all 3 heart cams on 4h Reset
 *   - Central chronograph shaft stepping crisply 5 beats/sec (1/5 s) when running!
 */

import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { createGearGeometry } from '../gearGeometry'
import {
  CoinBatteryWithClip,
  createHeartCamGeometry,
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

export function SeikoMecaQuartzVK63Movement({
  mode,
  explodeAmount = 0,
  layerVisibility = { bridges: true, mainplate: true },
  onSelectPart,
  installedSteps,
  isBenchMode = false,
  isOperational = true,
}: MovementComponentProps) {
  const geos = useDisposedGeometries(() => ({
    heartCam: createHeartCamGeometry(1.45, 0.34),
    chronoCenterWheel: createGearGeometry(60, 4.4, 4.05, 0.24, 5, 0.28),
    subWheel60m: createGearGeometry(36, 2.75, 2.48, 0.22, 4, 0.3),
    subWheel24h: createGearGeometry(36, 2.75, 2.48, 0.22, 4, 0.3),
    quartzTrainWheel: createGearGeometry(32, 2.2, 1.92, 0.18, 4, 0.3),
  }))

  const centerChronoRef = useRef<THREE.Group>(null)
  const minChronoRef = useRef<THREE.Group>(null)
  const hour24Ref = useRef<THREE.Group>(null)
  const timeTrainRef = useRef<THREE.Mesh>(null)
  const startLeverRef = useRef<THREE.Group>(null)
  const hammerRef = useRef<THREE.Group>(null)
  const crownRef = useRef<THREE.Group>(null)

  useFrame(() => {
    const { pose, manualCrownAngleRad } = sampleCaliberPose({
      engineType: 'meca_quartz',
      defaultBeatRateVph: 21600,
      powerReserveHours: 26280,
      isBenchMode,
      isOperational,
    })

    if (centerChronoRef.current) centerChronoRef.current.rotation.y = -pose.chronoSecondsAngleRad
    if (minChronoRef.current) minChronoRef.current.rotation.y = -pose.chronoMinutesAngleRad
    if (hour24Ref.current) hour24Ref.current.rotation.y = -pose.hourWheelAngleRad * 0.5
    if (timeTrainRef.current) timeTrainRef.current.rotation.y = pose.quartzSecondsAngleRad
    if (startLeverRef.current) startLeverRef.current.rotation.y = pose.chronoLeverAngleRad
    if (hammerRef.current) {
      hammerRef.current.position.z = 3.2 - pose.resetHammerAngleRad * 2.8
    }
    if (crownRef.current) crownRef.current.rotation.x = manualCrownAngleRad
  })

  const e = explodeAmount
  const click = (pid: string) => (ev: { stopPropagation: () => void }) => {
    ev.stopPropagation()
    onSelectPart?.(pid)
  }

  const isEd = mode === 'educational'
  const yBase = 0
  const yElec = 0.72 + e * 2.6
  const yMechCams = 1.92 + e * 6.2
  const yLevers = 2.28 + e * 9.0
  const yDeck = 2.75 + e * 12.2

  return (
    <group>
      {/* Dual-Tier Insulator & Brass Baseplate (Ø 30.8 mm -> radius 14.2) */}
      {(layerVisibility.mainplate ?? true) && stepVisible(installedSteps, 'mainplate') && (
        <group>
          <mesh position={[0, yBase, 0]} receiveShadow>
            <cylinderGeometry args={[14.2, 14.2, 0.42, 64]} />
            <meshStandardMaterial color={isEd ? '#475569' : '#3B4252'} roughness={0.62} metalness={0.35} />
          </mesh>
          <mesh position={[0, yBase + 0.24, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[12.8, 14.2, 64]} />
            <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.26} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}

      {/* Lower Electronic Quartz Layer: Twin Copper Coils + Timekeeping Train */}
      {stepVisible(installedSteps, 'quartz_train') && (
        <group position={[0, yElec, 0]}>
          {/* Coil 1: Timekeeping 1 Hz Coil */}
          <WoundCopperCoil
            position={[5.0, 0.1, -5.8]}
            rotationY={-0.3}
            length={4.2}
            radius={0.92}
            onClick={() => onSelectPart?.('copper_coil')}
          />
          {/* Coil 2: Dedicated 5 bps Chronograph Coil */}
          <WoundCopperCoil
            position={[6.2, 0.1, 4.8]}
            rotationY={0.45}
            length={4.2}
            radius={0.92}
            onClick={() => onSelectPart?.('copper_coil')}
          />
          <mesh
            ref={timeTrainRef}
            geometry={geos.quartzTrainWheel}
            position={[1.8, 0.1, -5.2]}
            onClick={click('fourth_wheel')}
          >
            <meshStandardMaterial color={isEd ? '#6D9C37' : '#D4AF5A'} metalness={0.78} roughness={0.28} />
          </mesh>
        </group>
      )}

      {/* Electronic Crescent PCB + Quartz Crystal + SR936SW Battery */}
      {stepVisible(installedSteps, 'pcb_battery') && (
        <group>
          <GreenPCBWithIC
            position={[-5.2, yElec + 0.22, 3.2]}
            rotationY={0.35}
            width={7.4}
            depth={4.6}
            onClick={() => onSelectPart?.('pcb_ic')}
          />
          <QuartzCrystalCanister
            position={[-1.4, yElec + 0.45, 7.6]}
            rotationY={-0.1}
            onClick={() => onSelectPart?.('quartz_canister')}
          />
          <CoinBatteryWithClip
            position={[-5.4, yElec + 0.35, -5.0]}
            radius={4.55}
            thickness={1.0}
            label="SR936SW"
            onClick={() => onSelectPart?.('coin_battery')}
          />
        </group>
      )}

      {/* UPPER MECHANICAL CHRONOGRAPH DECK: 3 HEART-SHAPED RESET CAMS */}
      {stepVisible(installedSteps, 'chrono_cams') && (
        <group position={[0, yMechCams, 0]}>
          {/* Center Chrono Wheel + Heart Cam 1 (Zero Reset) */}
          <group
            ref={centerChronoRef}
            position={[0, 0, 0]}
            onClick={click('heart_cams')}
            onPointerOver={() => setHoverCursor(true)}
            onPointerOut={() => setHoverCursor(false)}
          >
            <mesh geometry={geos.chronoCenterWheel} castShadow>
              <meshStandardMaterial color={isEd ? '#E48850' : '#D4AF5A'} metalness={0.85} roughness={0.24} />
            </mesh>
            <mesh geometry={geos.heartCam} position={[0, 0.26, 0]} castShadow>
              <meshStandardMaterial color="#E2E8F0" metalness={0.92} roughness={0.18} />
            </mesh>
          </group>

          {/* 9 o'clock 60-Min Chrono Register + Heart Cam 2 */}
          <group ref={minChronoRef} position={[-6.4, 0, 0]} onClick={click('heart_cams')}>
            <mesh geometry={geos.subWheel60m} castShadow>
              <meshStandardMaterial color={isEd ? '#D3A832' : '#CBD5E1'} metalness={0.85} roughness={0.24} />
            </mesh>
            <mesh geometry={geos.heartCam} position={[0, 0.24, 0]} scale={[0.85, 1, 0.85]}>
              <meshStandardMaterial color="#E2E8F0" metalness={0.92} roughness={0.18} />
            </mesh>
          </group>

          {/* 3 o'clock 24h Sub-Register + Heart Cam 3 */}
          <group ref={hour24Ref} position={[6.4, 0, 0]} onClick={click('heart_cams')}>
            <mesh geometry={geos.subWheel24h} castShadow>
              <meshStandardMaterial color={isEd ? '#6D9C37' : '#CBD5E1'} metalness={0.85} roughness={0.24} />
            </mesh>
            <mesh geometry={geos.heartCam} position={[0, 0.24, 0]} scale={[0.85, 1, 0.85]}>
              <meshStandardMaterial color="#E2E8F0" metalness={0.92} roughness={0.18} />
            </mesh>
          </group>
        </group>
      )}

      {/* Pivoting 2 o'clock Start/Stop Mechanical Operating Lever */}
      {stepVisible(installedSteps, 'start_stop_lever') && (
        <group
          ref={startLeverRef}
          position={[8.4, yLevers, -4.8]}
          onClick={click('start_stop_lever')}
          onPointerOver={() => setHoverCursor(true)}
          onPointerOut={() => setHoverCursor(false)}
        >
          <mesh position={[-3.2, 0, 1.4]} rotation={[0, -0.42, 0]} castShadow>
            <boxGeometry args={[7.4, 0.24, 1.05]} />
            <meshStandardMaterial color={isEd ? '#7CC4FA' : '#CBD5E1'} metalness={0.88} roughness={0.22} />
          </mesh>
          <SlottedScrew position={[0, 0.16, 0]} color="#94A3B8" radius={0.38} />
        </group>
      )}

      {/* Fine Wire Return Springs */}
      {stepVisible(installedSteps, 'return_springs') && (
        <group position={[2.8, yLevers - 0.05, 5.2]}>
          <mesh rotation={[0, 0.45, 0]}>
            <boxGeometry args={[5.4, 0.12, 0.22]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[2.4, 0, -1.6]} rotation={[0, -0.5, 0]}>
            <boxGeometry args={[3.4, 0.12, 0.22]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      )}

      {/* Broad Dual-Beak Mechanical Zero-Reset Hammer Facing All 3 Heart Cams */}
      {stepVisible(installedSteps, 'reset_hammer') && (
        <group
          ref={hammerRef}
          position={[0, yLevers + 0.08, 3.2]}
          onClick={click('reset_hammer')}
          onPointerOver={() => setHoverCursor(true)}
          onPointerOut={() => setHoverCursor(false)}
        >
          {/* Main hammer cross-yoke spanning left, center & right heart cams */}
          <mesh position={[0, 0, 0]} castShadow>
            <boxGeometry args={[13.8, 0.28, 1.15]} />
            <meshStandardMaterial color={isEd ? '#F06449' : '#E2E8F0'} metalness={0.88} roughness={0.22} />
          </mesh>
          {/* 3 Striking Hammer Beaks aimed directly at Heart Cams */}
          {[-6.4, 0, 6.4].map((hx, idx) => (
            <mesh key={idx} position={[hx, 0, -1.05]} castShadow>
              <boxGeometry args={[1.1, 0.28, 1.55]} />
              <meshStandardMaterial color={isEd ? '#F06449' : '#CBD5E1'} metalness={0.9} roughness={0.2} />
            </mesh>
          ))}
        </group>
      )}

      {/* Upper Brushed-Steel Mechanical Chrono Deck Retaining Bridge */}
      {(layerVisibility.bridges ?? true) && stepVisible(installedSteps, 'chrono_bridge') && (
        <group position={[0, yDeck, 0]}>
          <mesh position={[0, 0, 2.2]} castShadow receiveShadow>
            <boxGeometry args={[15.8, 0.34, 3.2]} />
            <meshStandardMaterial color="#D1D6DD" metalness={0.86} roughness={0.26} />
          </mesh>
          <SlottedScrew position={[-6.5, 0.2, 2.8]} color="#64748B" radius={0.38} />
          <SlottedScrew position={[6.5, 0.2, 2.8]} color="#64748B" radius={0.38} />
        </group>
      )}

      {/* Crown & Twin Chrono Pump Pushers on 3 o'clock edge */}
      {stepVisible(installedSteps, 'case_pushers', 'mainplate') && (
        <group>
          <group ref={crownRef} position={[-15.2, 0.8 + e * 1.4, 0]} onClick={click('crown_stem')}>
            <mesh position={[3.0, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.3, 0.3, 6.0, 14]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.24} />
            </mesh>
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[1.45, 1.45, 1.35, 22]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.88} roughness={0.2} />
            </mesh>
          </group>
          {/* 2h Start/Stop & 4h Reset Pushers visually mounted at -X side/radial (+X when flipped) */}
          {[-4.2, 4.2].map((pz, i) => (
            <mesh
              key={i}
              position={[-14.6, 1.2 + e * 2.0, pz]}
              rotation={[0, -0.25 * (i === 0 ? 1 : -1), Math.PI / 2]}
              onClick={() => {
                if (i === 0) onSelectPart?.('start_stop_lever')
                else onSelectPart?.('reset_hammer')
              }}
            >
              <cylinderGeometry args={[0.92, 0.92, 2.4, 18]} />
              <meshStandardMaterial color={i === 1 && isEd ? '#F06449' : '#CBD5E1'} metalness={0.88} roughness={0.22} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  )
}
