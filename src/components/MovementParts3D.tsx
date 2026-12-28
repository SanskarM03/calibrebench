/**
 * Shared procedural 3D horological sub-assemblies used by both MovementLab and AssemblyBench:
 * - MachinedMainplate (recessed train well, beveled outer lip, horizontal shoulder ring, pillar standoffs)
 * - WorkbenchGrounding (horizontal movement holder ring + top-facing matte bench mat)
 * - SapphireExhibitionGlass (horizontal crystal disc with clearcoat reflection & subtle rim)
 * - WatchHandsAssembly (tapered hour/minute hands with lume inlays, boss caps & coral-tipped seconds)
 */

import { useEffect, useMemo, useState, type RefObject } from 'react'
import * as THREE from 'three'
import {
  createHandLumeGeometry,
  createMainplateRimGeometry,
  createSecondsTipGeometry,
  createWatchHandGeometry,
  disposeGeometries,
  getHandStyleColors,
  CB216_LAYOUT,
  type MovementPaletteConfig,
} from './gearGeometry'
import {
  createAtelierMatTexture,
  createPerlageTexture,
} from './horologyTextures'
import type { HandFinishId, ThemeMode } from '../store/watchStore'

const BRIDGE_PILLAR_POSITIONS: Array<[number, number]> = [
  [-2.2, -7.2],
  [6.4, -2.5],
  [4.9, 6.2],
  [1.45, 8.25],
  [-11.3, 7.2],
]

export function MachinedMainplate({
  palette,
  theme = 'dark',
  isRealistic = false,
  y = 0,
  onSelectJewel,
  setCursor,
  emissiveForJewel = '#000000',
  emissiveIntensityJewel = 0,
}: {
  palette: MovementPaletteConfig
  theme?: ThemeMode
  isRealistic?: boolean
  y?: number
  onSelectJewel?: () => void
  setCursor?: (pointer: boolean) => void
  emissiveForJewel?: string
  emissiveIntensityJewel?: number
}) {
  const rimGeo = useMemo(() => createMainplateRimGeometry(13.7, 11.95, 0.86), [])
  const [perlageTex, setPerlageTex] = useState<THREE.CanvasTexture | null>(null)

  useEffect(() => {
    const tex = createPerlageTexture(theme, isRealistic)
    setPerlageTex(tex)
    return () => {
      tex.dispose()
    }
  }, [theme, isRealistic])

  useEffect(() => {
    return () => {
      rimGeo.dispose()
    }
  }, [rimGeo])

  return (
    <group position={[0, y, 0]}>
      {/* Recessed gear-train well base with circular perlage graining */}
      <mesh position={[0, -0.22, 0]} receiveShadow>
        <cylinderGeometry args={[12.15, 12.15, 0.42, 64]} />
        <meshStandardMaterial
          key={perlageTex?.uuid ?? 'plain'}
          color={perlageTex ? '#ffffff' : palette.mainplate}
          map={perlageTex ?? undefined}
          metalness={palette.metalnessBridge}
          roughness={palette.roughnessBridge}
        />
      </mesh>

      {/* Raised outer casing rim wall */}
      <mesh geometry={rimGeo} receiveShadow castShadow>
        <meshStandardMaterial
          color={palette.mainplate}
          metalness={palette.metalnessBridge}
          roughness={Math.max(0.24, palette.roughnessBridge - 0.08)}
        />
      </mesh>

      {/* Horizontal beveled casing shoulder ring (strictly in XZ plane) */}
      <mesh position={[0, 0.28, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[13.55, 0.16, 12, 64]} />
        <meshStandardMaterial
          color={palette.bridge}
          metalness={palette.metalnessBridge}
          roughness={0.32}
        />
      </mesh>

      {/* Machined bridge pillar standoffs anchoring bridges to mainplate */}
      {BRIDGE_PILLAR_POSITIONS.map(([px, pz], idx) => (
        <mesh key={idx} position={[px, 1.38, pz]}>
          <cylinderGeometry args={[0.34, 0.4, 2.75, 14]} />
          <meshStandardMaterial
            color={palette.bridge}
            metalness={palette.metalnessBridge}
            roughness={0.36}
          />
        </mesh>
      ))}

      {/* Lower synthetic ruby jewel bearings seated in mainplate */}
      {[
        CB216_LAYOUT.center,
        CB216_LAYOUT.third,
        CB216_LAYOUT.fourth,
        CB216_LAYOUT.escape,
        CB216_LAYOUT.pallet,
        CB216_LAYOUT.balance,
      ].map(([jx, jz], idx) => (
        <mesh
          key={idx}
          position={[jx, 0.04, jz]}
          onClick={
            onSelectJewel
              ? (ev) => {
                  ev.stopPropagation()
                  onSelectJewel()
                }
              : undefined
          }
          onPointerOver={setCursor ? () => setCursor(true) : undefined}
          onPointerOut={setCursor ? () => setCursor(false) : undefined}
        >
          <cylinderGeometry args={[0.42, 0.42, 0.16, 20]} />
          <meshPhysicalMaterial
            color={palette.jewel}
            transparent
            opacity={0.86}
            roughness={0.14}
            metalness={0.05}
            emissive={emissiveForJewel}
            emissiveIntensity={emissiveIntensityJewel}
          />
        </mesh>
      ))}
    </group>
  )
}

export function WorkbenchGrounding({
  theme,
  y = -2.35,
  radius = 36,
  showHolderRing = true,
}: {
  theme: ThemeMode
  y?: number
  radius?: number
  showHolderRing?: boolean
}) {
  const [matTex, setMatTex] = useState<THREE.CanvasTexture | null>(null)

  useEffect(() => {
    const tex = createAtelierMatTexture(theme)
    setMatTex(tex)
    return () => {
      tex.dispose()
    }
  }, [theme])

  return (
    <group>
      {/* Horizontal watchmaker movement holder ring (strictly in XZ plane) */}
      {showHolderRing && (
        <mesh
          position={[0, -0.52, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
        >
          <torusGeometry args={[14.55, 0.46, 16, 64]} />
          <meshStandardMaterial
            color={theme === 'dark' ? '#2A303B' : '#9AA3B0'}
            metalness={0.75}
            roughness={0.36}
          />
        </mesh>
      )}

      {/* Single-sided (+Y normal) Swiss Atelier Bench Mat with 20/30/40mm rings */}
      <mesh
        position={[0, y, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <circleGeometry args={[radius, 64]} />
        <meshStandardMaterial
          key={matTex?.uuid ?? 'mat-plain'}
          color={matTex ? '#ffffff' : theme === 'dark' ? '#171B21' : '#ECEFF4'}
          map={matTex ?? undefined}
          roughness={0.92}
          metalness={0.04}
          side={THREE.FrontSide}
        />
      </mesh>
    </group>
  )
}

export function SapphireExhibitionGlass({
  y = 5.25,
  radius = 14.3,
}: {
  y?: number
  radius?: number
}) {
  return (
    <group position={[0, y, 0]}>
      {/* Horizontal sapphire crystal disc in XZ plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[radius, 64]} />
        <meshPhysicalMaterial
          color="#E6F2FF"
          transparent
          opacity={0.14}
          roughness={0.05}
          metalness={0.05}
          clearcoat={1}
          clearcoatRoughness={0.04}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Subtle bevel rim highlight */}
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[radius - 0.25, radius + 0.03, 64]} />
        <meshStandardMaterial
          color="#CBD5E1"
          transparent
          opacity={0.35}
          roughness={0.2}
          metalness={0.6}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  )
}

export function WatchHandsAssembly({
  handFinish,
  showHourMinute = true,
  showSeconds = true,
  yHour = -0.78,
  yMinute = -0.98,
  ySeconds = -1.18,
  hourRef,
  minuteRef,
  secondsRef,
}: {
  handFinish: HandFinishId
  showHourMinute?: boolean
  showSeconds?: boolean
  yHour?: number
  yMinute?: number
  ySeconds?: number
  hourRef?: RefObject<THREE.Group | null>
  minuteRef?: RefObject<THREE.Group | null>
  secondsRef?: RefObject<THREE.Group | null>
}) {
  const handGeos = useMemo(
    () => ({
      hourBlade: createWatchHandGeometry(6.6, 0.78, 0.26, 1.4, 0.08, false),
      hourLume: createHandLumeGeometry(1.5, 5.6, 0.34, 0.025),
      minuteBlade: createWatchHandGeometry(10.2, 0.58, 0.18, 1.8, 0.075, false),
      minuteLume: createHandLumeGeometry(1.8, 8.9, 0.24, 0.025),
      secondsShaft: createWatchHandGeometry(7.45, 0.26, 0.14, 2.1, 0.05, false),
      secondsTip: createSecondsTipGeometry(7.46, 11.4, 0.14, 0.07, 0.05, false),
    }),
    [],
  )

  useEffect(() => {
    return () => {
      disposeGeometries(Object.values(handGeos))
    }
  }, [handGeos])

  const colors = getHandStyleColors(handFinish)

  return (
    <group>
      {showHourMinute && (
        <>
          {/* Hour Hand */}
          <group ref={hourRef} position={[0, yHour, 0]}>
            <mesh geometry={handGeos.hourBlade}>
              <meshStandardMaterial
                color={colors.hourMinuteBody}
                metalness={0.86}
                roughness={0.2}
              />
            </mesh>
            <mesh geometry={handGeos.hourLume} position={[0, -0.062, 0]}>
              <meshStandardMaterial
                color={colors.lumeInlay}
                emissive={colors.lumeEmissive}
                emissiveIntensity={colors.lumeEmissiveIntensity}
                roughness={0.4}
              />
            </mesh>
            <mesh position={[0, -0.02, 0]}>
              <cylinderGeometry args={[0.68, 0.68, 0.18, 24]} />
              <meshStandardMaterial
                color={colors.hourMinuteBody}
                metalness={0.88}
                roughness={0.18}
              />
            </mesh>
          </group>

          {/* Minute Hand */}
          <group ref={minuteRef} position={[0, yMinute, 0]}>
            <mesh geometry={handGeos.minuteBlade}>
              <meshStandardMaterial
                color={colors.hourMinuteBody}
                metalness={0.86}
                roughness={0.2}
              />
            </mesh>
            <mesh geometry={handGeos.minuteLume} position={[0, -0.058, 0]}>
              <meshStandardMaterial
                color={colors.lumeInlay}
                emissive={colors.lumeEmissive}
                emissiveIntensity={colors.lumeEmissiveIntensity}
                roughness={0.4}
              />
            </mesh>
            <mesh position={[0, -0.02, 0]}>
              <cylinderGeometry args={[0.5, 0.5, 0.18, 24]} />
              <meshStandardMaterial
                color={colors.hourMinuteBody}
                metalness={0.88}
                roughness={0.18}
              />
            </mesh>
          </group>
        </>
      )}

      {showSeconds && (
        <group ref={secondsRef} position={[0, ySeconds, 0]}>
          <mesh geometry={handGeos.secondsShaft}>
            <meshStandardMaterial
              color={colors.secondsShaft}
              metalness={0.82}
              roughness={0.22}
            />
          </mesh>
          <mesh geometry={handGeos.secondsTip}>
            <meshStandardMaterial
              color={colors.secondsTip}
              metalness={0.55}
              roughness={0.28}
            />
          </mesh>
          {/* Circular Counterpoise Tail Ring (strictly in XZ plane) */}
          <mesh position={[0, 0, 2.3]} rotation={[-Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.42, 0.08, 10, 24]} />
            <meshStandardMaterial
              color={colors.secondsShaft}
              metalness={0.82}
              roughness={0.22}
            />
          </mesh>
          {/* Center Seconds Boss Cap */}
          <mesh position={[0, -0.03, 0]}>
            <cylinderGeometry args={[0.28, 0.28, 0.18, 20]} />
            <meshStandardMaterial
              color={colors.capColor}
              metalness={0.85}
              roughness={0.18}
            />
          </mesh>
        </group>
      )}
    </group>
  )
}
