/**
 * Clean-room procedural Haute Horlogerie 3D assemblies shared across
 * Learn (MovementLab), Build (AssemblyBench), and Design (CustomStudio).
 *
 * Coordinate convention:
 * - 1 scene unit = 1 mm
 * - XZ horizontal plane (+Y faces movement/caseback, -Y faces dial)
 * - Every Ring/Circle/Torus primitive uses rotation={[-Math.PI / 2, 0, 0]} to stay flat in XZ.
 */

import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { MasterCaliberId } from '../data/calibers'
import { computeGearPose } from '../engine/kinematics'
import { useWatchStore } from '../store/watchStore'
import {
  createGearGeometry,
  createSpiralSpringGeometry,
  getMovementPalette,
  type MovementPaletteConfig,
} from './gearGeometry'

export interface CaliberVisualTheme extends MovementPaletteConfig {
  siBlackHairspring?: boolean
  blueParachromHairspring?: boolean
  roseGoldMovement?: boolean
  bluedTitaniumPlate?: boolean
  crimsonReversers?: boolean
  blackenedBalanceBridge?: boolean
}

export function getCaliberVisualPalette(
  caliberId: MasterCaliberId,
  mode: 'educational' | 'realistic',
): CaliberVisualTheme {
  const base = getMovementPalette(mode)
  if (mode === 'educational') {
    if (caliberId === 'rolex_3235') {
      return {
        ...base,
        hairspring: '#2563EB',
        blueParachromHairspring: true,
        crimsonReversers: true,
      }
    }
    if (caliberId === 'omega_8900') {
      return {
        ...base,
        hairspring: '#22262E',
        siBlackHairspring: true,
        blackenedBalanceBridge: true,
      }
    }
    if (caliberId === 'fpj_1300_3') {
      return {
        ...base,
        mainplate: '#C98F7E',
        bridge: '#DDA08E',
        rotor: '#D9B45A',
        roseGoldMovement: true,
      }
    }
    if (caliberId === 'jacob_jcam11') {
      return {
        ...base,
        mainplate: '#1E3A6D',
        bridge: '#36548A',
        bluedTitaniumPlate: true,
      }
    }
    return base
  }

  switch (caliberId) {
    case 'omega_8900':
      return {
        ...base,
        hairspring: '#1A1E26',
        bridge: '#C6CCD5',
        rotor: '#BDC4CE',
        siBlackHairspring: true,
        blackenedBalanceBridge: true,
      }
    case 'rolex_3235':
      return {
        ...base,
        hairspring: '#2563EB',
        rotor: '#CFD5DF',
        blueParachromHairspring: true,
        crimsonReversers: true,
      }
    case 'jlc_899':
      return {
        ...base,
        mainplate: '#C2C8D1',
        bridge: '#CDD3DC',
        rotor: '#DDA08E',
        rotorRim: '#E3C068',
      }
    case 'fpj_1300_3':
      return {
        ...base,
        mainplate: '#D69987',
        bridge: '#DDA08E',
        barrel: '#E3C068',
        rotor: '#E6C36B',
        rotorRim: '#C8A14B',
        roseGoldMovement: true,
      }
    case 'jacob_jcam11':
      return {
        ...base,
        mainplate: '#172554',
        bridge: '#DDA08E',
        rotor: '#E3C068',
        hairspring: '#38BDF8',
        bluedTitaniumPlate: true,
      }
    case 'seiko_7n42':
    case 'tank_quartz_slim':
      return {
        ...base,
        mainplate: '#334155',
        bridge: '#94A3B8',
        barrel: '#CBD5E1',
      }
    case 'seiko_vk63':
      return {
        ...base,
        mainplate: '#3F4A5C',
        bridge: '#CBD5E1',
        barrel: '#B87333',
      }
    case 'gs_9r65':
      return {
        ...base,
        mainplate: '#CFD6DF',
        bridge: '#DCE2EA',
        rotor: '#C5CCD6',
        rotorRim: '#94A3B8',
      }
    case 'seiko_nh35':
    default:
      return base
  }
}

/**
 * Generates an Earth globe CanvasTexture cleanly for the Astronomia rotating globe satellite.
 */
function createEarthGlobeCanvasTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const ocean = ctx.createLinearGradient(0, 0, 0, 256)
    ocean.addColorStop(0, '#1D4ED8')
    ocean.addColorStop(0.5, '#0F3B82')
    ocean.addColorStop(1, '#1E3A8A')
    ctx.fillStyle = ocean
    ctx.fillRect(0, 0, 512, 256)

    // Stylized continental landmasses in metallic gold/emerald enamel
    const landmasses: Array<[number, number, number, number, number, string]> = [
      [96, 84, 52, 34, 0.25, '#2E8B57'],
      [135, 168, 28, 42, -0.2, '#34D399'],
      [255, 76, 44, 24, 0.1, '#D4AF63'],
      [262, 134, 34, 48, 0.08, '#10B981'],
      [352, 86, 68, 36, -0.15, '#D4AF63'],
      [412, 174, 32, 22, 0.2, '#34D399'],
    ]
    for (const [cx, cy, rx, ry, rot, fill] of landmasses) {
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(rot)
      ctx.fillStyle = fill
      ctx.beginPath()
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)'
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.restore()
    }

    // Subtle longitude/latitude gilt meridians (horological enamel globe aesthetic)
    ctx.strokeStyle = 'rgba(227, 192, 104, 0.25)'
    ctx.lineWidth = 1.5
    for (let i = 1; i < 6; i += 1) {
      const y = (i * 256) / 6
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(512, y)
      ctx.stroke()
    }
    for (let i = 0; i < 12; i += 1) {
      const x = (i * 512) / 12
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, 256)
      ctx.stroke()
    }
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

/**
 * Generates an aventurine night-sky baseplate CanvasTexture for JCAM11.
 */
function createStarryCelestialTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const grad = ctx.createRadialGradient(256, 256, 24, 256, 256, 256)
    grad.addColorStop(0, '#1E3A8A')
    grad.addColorStop(0.6, '#152554')
    grad.addColorStop(1, '#0D1738')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 512, 512)

    // Starlight particles
    let seed = 4219
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296
      return seed / 4294967296
    }
    for (let i = 0; i < 240; i += 1) {
      const x = rand() * 512
      const y = rand() * 512
      const r = 0.6 + rand() * 1.9
      ctx.fillStyle = i % 5 === 0 ? 'rgba(227, 192, 104, 0.85)' : 'rgba(224, 242, 254, 0.82)'
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
    // Delicate gilt concentric zodiac circles
    ctx.strokeStyle = 'rgba(227, 192, 104, 0.28)'
    ctx.lineWidth = 2
    for (const r of [90, 165, 224]) {
      ctx.beginPath()
      ctx.arc(256, 256, r, 0, Math.PI * 2)
      ctx.stroke()
    }
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

export interface AstronomiaOrbitalProps {
  scale?: number
  yOffset?: number
  educational?: boolean
  visibleParts?: {
    baseplate?: boolean
    carrier?: boolean
    tourbillon?: boolean
    globe?: boolean
    diamond?: boolean
    diffDial?: boolean
  }
  onSelectPart?: (partId: string) => void
  interactive?: boolean
  phaseOverride?: number
  amplitudeScale?: number
}

/**
 * Full 3D rotating 4-arm Astronomia Orbital Tourbillon carrier:
 * - Blued-titanium star celestial baseplate (flat in XZ)
 * - 4-arm orbital carrier revolving cleanly around Y
 * - Arm 1: 60-second spinning Flying Tourbillon cage w/ inner oscillating balance wheel
 * - Arm 2: Rotating lacquered Earth globe with gold meridian ring
 * - Arm 3: Differential counter-rotating mini hour/minute dial (always upright!)
 * - Arm 4: Rotating faceted diamond sphere
 */
export function AstronomiaOrbitalAssembly({
  scale = 1,
  yOffset = 0,
  educational = false,
  visibleParts,
  onSelectPart,
  interactive = false,
  phaseOverride,
  amplitudeScale = 1,
}: AstronomiaOrbitalProps) {
  const showBase = visibleParts?.baseplate ?? true
  const showCarrier = visibleParts?.carrier ?? true
  const showTourb = visibleParts?.tourbillon ?? true
  const showGlobe = visibleParts?.globe ?? true
  const showDiamond = visibleParts?.diamond ?? true
  const showDial = visibleParts?.diffDial ?? true

  const carrierRef = useRef<THREE.Group>(null)
  const tourbCageRef = useRef<THREE.Group>(null)
  const tourbBalanceRef = useRef<THREE.Group>(null)
  const globeRef = useRef<THREE.Mesh>(null)
  const diamondRef = useRef<THREE.Mesh>(null)
  const diffDialRef = useRef<THREE.Group>(null)
  const diffHourRef = useRef<THREE.Group>(null)
  const diffMinRef = useRef<THREE.Group>(null)

  const [earthTex, setEarthTex] = useState<THREE.CanvasTexture | null>(null)
  const [starTex, setStarTex] = useState<THREE.CanvasTexture | null>(null)

  useEffect(() => {
    const eTex = createEarthGlobeCanvasTexture()
    const sTex = createStarryCelestialTexture()
    setEarthTex(eTex)
    setStarTex(sTex)
    return () => {
      eTex.dispose()
      sTex.dispose()
    }
  }, [])

  const geoms = useMemo(() => {
    const cageWheel = createGearGeometry(30, 1.85, 1.62, 0.12, 3)
    const hairspring = createSpiralSpringGeometry(0.24, 1.15, 4.5, 0.025, 0.08)
    const planet = new THREE.SphereGeometry(1.75, 28, 20)
    const diamond = new THREE.OctahedronGeometry(1.55, 1)
    const balanceRim = new THREE.TorusGeometry(1.42, 0.14, 10, 32)
    return { cageWheel, hairspring, planet, diamond, balanceRim }
  }, [])

  useEffect(() => {
    return () => {
      geoms.cageWheel.dispose()
      geoms.hairspring.dispose()
      geoms.planet.dispose()
      geoms.diamond.dispose()
      geoms.balanceRim.dispose()
    }
  }, [geoms])

  useFrame(() => {
    const state = useWatchStore.getState()
    const effPhase = phaseOverride ?? state.phase
    const pose = computeGearPose({
      phase: effPhase,
      powerReservePct: state.powerReservePct,
      crownPosition: state.crownPosition,
      beatRateVph: 21600,
      isPlaying: state.isPlaying,
      speedMultiplier: state.speedMultiplier,
      manualCrownAngleRad: state.manualCrownAngleRad,
      rotorAngleRad: state.rotorAngleRad,
      steppedEscapement: state.steppedEscapement,
      amplitudeOverrideDeg: 270 * amplitudeScale,
    })

    if (carrierRef.current) {
      carrierRef.current.rotation.y = pose.orbitalCarrierAngleRad
    }
    if (tourbCageRef.current) {
      tourbCageRef.current.rotation.y = pose.tourbillonCageAngleRad
    }
    if (tourbBalanceRef.current) {
      tourbBalanceRef.current.rotation.y = pose.balanceWheelAngleRad
    }
    if (globeRef.current) {
      globeRef.current.rotation.y = pose.globeSpinAngleRad
    }
    if (diamondRef.current) {
      diamondRef.current.rotation.y = -pose.globeSpinAngleRad * 1.4
    }
    if (diffDialRef.current) {
      diffDialRef.current.rotation.y = pose.differentialDialCounterAngleRad
    }
    if (diffHourRef.current) {
      diffHourRef.current.rotation.y = -pose.hourWheelAngleRad
    }
    if (diffMinRef.current) {
      diffMinRef.current.rotation.y = -pose.centerWheelAngleRad
    }
  })

  const clickPart = (partId: string) => (e: { stopPropagation: () => void }) => {
    if (!interactive || !onSelectPart) return
    e.stopPropagation()
    onSelectPart(partId)
  }

  return (
    <group scale={scale} position={[0, yOffset, 0]}>
      {/* Blued-Titanium Star Baseplate (flat in XZ) */}
      {showBase && (
        <group onClick={clickPart('mainplate')}>
          <mesh position={[0, 0.08, 0]} receiveShadow>
            <cylinderGeometry args={[12.8, 13.0, 0.36, 64]} />
            <meshStandardMaterial
              key={starTex?.uuid ?? 'no-star-tex'}
              color={starTex ? '#ffffff' : '#172554'}
              map={starTex}
              metalness={0.35}
              roughness={0.38}
            />
          </mesh>
          <mesh position={[0, 0.28, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[12.1, 12.85, 64]} />
            <meshStandardMaterial color="#DDA08E" metalness={0.84} roughness={0.26} />
          </mesh>
        </group>
      )}

      {/* 4-Arm Orbital Satellite Carrier */}
      {showCarrier && (
        <group ref={carrierRef} position={[0, 1.5, 0]}>
          {/* Central differential hub & cross arms */}
          <mesh position={[0, 0.2, 0]} onClick={clickPart('center_wheel')}>
            <cylinderGeometry args={[1.95, 2.25, 0.9, 32]} />
            <meshStandardMaterial
              color={educational ? '#E48850' : '#DDA08E'}
              metalness={0.82}
              roughness={0.26}
            />
          </mesh>
          {/* Crossbar Arm 1-3 (Along X) */}
          <mesh position={[0, 0.22, 0]} onClick={clickPart('third_wheel')}>
            <boxGeometry args={[14.2, 0.36, 0.72]} />
            <meshStandardMaterial
              color={educational ? '#D3A832' : '#D4DAE2'}
              metalness={0.86}
              roughness={0.25}
            />
          </mesh>
          {/* Crossbar Arm 2-4 (Along Z) */}
          <mesh position={[0, 0.22, 0]} onClick={clickPart('fourth_wheel')}>
            <boxGeometry args={[0.72, 0.36, 14.2]} />
            <meshStandardMaterial
              color={educational ? '#6D9C37' : '#D4DAE2'}
              metalness={0.86}
              roughness={0.25}
            />
          </mesh>

          {/* Arm 1 (+X): 60-Second Flying Tourbillon Cage + Balance */}
          {showTourb && (
            <group
              ref={tourbCageRef}
              position={[6.9, 0.85, 0]}
              onClick={clickPart('balance_wheel')}
            >
              {/* Lower cage gear ring */}
              <mesh geometry={geoms.cageWheel} position={[0, -0.58, 0]}>
                <meshStandardMaterial
                  color={educational ? '#4BAFA7' : '#DDA08E'}
                  metalness={0.85}
                  roughness={0.24}
                />
              </mesh>
              {/* Upper cage ring & bridge */}
              <mesh position={[0, 0.62, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[1.5, 1.9, 32]} />
                <meshStandardMaterial
                  color={educational ? '#AB70B6' : '#E8EEF5'}
                  metalness={0.88}
                  roughness={0.2}
                />
              </mesh>
              <mesh position={[0, 0.72, 0]}>
                <boxGeometry args={[3.6, 0.16, 0.34]} />
                <meshStandardMaterial color="#E8EEF5" metalness={0.9} roughness={0.18} />
              </mesh>
              {/* Three vertical cage pillars */}
              {[0, 2.094, 4.189].map((ang, idx) => (
                <mesh
                  key={idx}
                  position={[Math.cos(ang) * 1.68, 0.04, Math.sin(ang) * 1.68]}
                >
                  <cylinderGeometry args={[0.1, 0.1, 1.24, 12]} />
                  <meshStandardMaterial color="#D4DAE2" metalness={0.9} roughness={0.2} />
                </mesh>
              ))}
              {/* Multi-ring vertical-axis balance mounted inside flying tourbillon cage */}
              <group ref={tourbBalanceRef} position={[0, 0.12, 0]} rotation={[0, 0, Math.PI / 2]}>
                <mesh geometry={geoms.balanceRim} rotation={[-Math.PI / 2, 0, 0]}>
                  <meshStandardMaterial
                    color={educational ? '#AB70B6' : '#E3C068'}
                    metalness={0.88}
                    roughness={0.22}
                  />
                </mesh>
                <mesh>
                  <boxGeometry args={[2.7, 0.1, 0.22]} />
                  <meshStandardMaterial color="#E3C068" metalness={0.86} roughness={0.24} />
                </mesh>
                <mesh geometry={geoms.hairspring} position={[0, 0.22, 0]}>
                  <meshStandardMaterial color="#38BDF8" metalness={0.75} roughness={0.3} />
                </mesh>
              </group>
            </group>
          )}

          {/* Arm 2 (+Z): Rotating Lacquered Earth Globe */}
          {showGlobe && (
            <group position={[0, 0.95, 6.9]} onClick={clickPart('barrel')}>
              <mesh ref={globeRef} geometry={geoms.planet}>
                <meshPhysicalMaterial
                  key={earthTex?.uuid ?? 'no-earth-tex'}
                  color={earthTex ? '#ffffff' : '#1D4ED8'}
                  map={earthTex}
                  roughness={0.24}
                  metalness={0.12}
                  clearcoat={0.85}
                  clearcoatRoughness={0.12}
                />
              </mesh>
              {/* Gilt meridian cradle */}
              <mesh position={[0, -1.78, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.9, 1.45, 28]} />
                <meshStandardMaterial color="#DDA08E" metalness={0.86} roughness={0.24} />
              </mesh>
            </group>
          )}

          {/* Arm 3 (-X): Upright Differential Counter-Rotating Mini Time Dial */}
          {showDial && (
            <group
              ref={diffDialRef}
              position={[-6.9, 0.92, 0]}
              onClick={clickPart('pallet_fork')}
            >
              {/* Mini dial case bezel */}
              <mesh position={[0, 0, 0]}>
                <cylinderGeometry args={[2.35, 2.2, 0.42, 36]} />
                <meshStandardMaterial color="#DDA08E" metalness={0.86} roughness={0.24} />
              </mesh>
              {/* Dark Roman/skeleton dial disc flat in XZ */}
              <mesh position={[0, 0.23, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[2.12, 36]} />
                <meshStandardMaterial color="#0F172A" metalness={0.25} roughness={0.45} />
              </mesh>
              {/* 12/3/6/9 gilt orientation pips so upright rotation is unmistakable */}
              {[
                [0, -1.72, '#E3C068', 0.24],
                [1.72, 0, '#94A3B8', 0.14],
                [0, 1.72, '#94A3B8', 0.14],
                [-1.72, 0, '#94A3B8', 0.14],
              ].map(([px, pz, col, rad], idx) => (
                <mesh
                  key={idx}
                  position={[Number(px), 0.27, Number(pz)]}
                  rotation={[-Math.PI / 2, 0, 0]}
                >
                  <circleGeometry args={[Number(rad), 16]} />
                  <meshStandardMaterial color={String(col)} metalness={0.8} roughness={0.25} />
                </mesh>
              ))}
              {/* Counter-rotated upright hour hand */}
              <group ref={diffHourRef} position={[0, 0.34, 0]}>
                <mesh position={[0, 0, -0.58]}>
                  <boxGeometry args={[0.2, 0.06, 1.15]} />
                  <meshStandardMaterial color="#38BDF8" metalness={0.65} roughness={0.25} />
                </mesh>
              </group>
              {/* Counter-rotated upright minute hand */}
              <group ref={diffMinRef} position={[0, 0.42, 0]}>
                <mesh position={[0, 0, -0.82]}>
                  <boxGeometry args={[0.14, 0.06, 1.64]} />
                  <meshStandardMaterial color="#F8FAFC" metalness={0.75} roughness={0.22} />
                </mesh>
              </group>
              <mesh position={[0, 0.47, 0]}>
                <cylinderGeometry args={[0.18, 0.18, 0.12, 16]} />
                <meshStandardMaterial color="#E3C068" metalness={0.88} roughness={0.22} />
              </mesh>
            </group>
          )}

          {/* Arm 4 (-Z): Faceted Jacob-Cut Diamond Sphere */}
          {showDiamond && (
            <group position={[0, 0.95, -6.9]} onClick={clickPart('rotor')}>
              <mesh ref={diamondRef} geometry={geoms.diamond}>
                <meshPhysicalMaterial
                  color="#F8FAFC"
                  metalness={0.1}
                  roughness={0.04}
                  clearcoat={1}
                  clearcoatRoughness={0.03}
                  transparent
                  opacity={0.92}
                  flatShading
                />
              </mesh>
              <mesh position={[0, -1.62, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.8, 1.35, 24]} />
                <meshStandardMaterial color="#DDA08E" metalness={0.86} roughness={0.24} />
              </mesh>
            </group>
          )}
        </group>
      )}
    </group>
  )
}
