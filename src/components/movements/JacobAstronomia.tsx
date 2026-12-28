/**
 * WatchLab Dedicated Architecture: Jacob & Co. Calibre JCAM11 Astronomia (`jacob_jcam11`).
 *
 * Signature physical features:
 * - Zero flat watch plate layout: deep blued-titanium starfield celestial floor
 * - Twin manual barrels mounted recessed underneath the celestial stage
 * - Raised vertical central planetary column carrying 4 perpendicular articulated arms:
 *   Arm 1: Multi-ring 60s vertical-axis Flying Tourbillon cage housing a spinning balance
 *   Arm 2: Sculpted rotating Earth globe with emerald/gold continental patches
 *   Arm 3: Upright counter-rotating differential mini Roman time sub-dial
 *   Arm 4: Faceted crystal diamond sphere
 */

import { AstronomiaOrbitalAssembly } from '../HauteCaliber3D'
import { createGearGeometry } from '../gearGeometry'
import {
  stepVisible,
  useDisposedGeometries,
  type MovementComponentProps,
} from './sharedParts'

export function JacobAstronomiaMovement({
  mode,
  explodeAmount = 0,
  onSelectPart,
  installedSteps,
  amplitudeOverrideDeg,
}: MovementComponentProps) {
  const geos = useDisposedGeometries(() => ({
    barrel: createGearGeometry(64, 4.1, 3.8, 0.54, 0),
  }))

  return (
    <group>
      <AstronomiaOrbitalAssembly
        scale={1.06}
        yOffset={explodeAmount * 1.4}
        educational={mode === 'educational'}
        interactive
        amplitudeScale={
          amplitudeOverrideDeg !== undefined ? amplitudeOverrideDeg / 270 : 1
        }
        visibleParts={{
          baseplate: stepVisible(installedSteps, 'mainplate'),
          carrier: stepVisible(installedSteps, 'pallet_cock'),
          tourbillon: stepVisible(installedSteps, 'balance_assembly'),
          globe: stepVisible(installedSteps, 'magic_lever'),
          diamond: stepVisible(installedSteps, 'magic_lever'),
          diffDial: stepVisible(installedSteps, 'rotor'),
        }}
        onSelectPart={(pid) => onSelectPart?.(pid)}
      />

      {/* Dual Recessed Manual-Wind Barrels beneath Celestial Baseplate */}
      {stepVisible(installedSteps, 'barrel') && (
        <group
          position={[0, -0.45 - explodeAmount * 1.6, 0]}
          onClick={(e) => {
            e.stopPropagation()
            onSelectPart?.('mainspring_barrel')
          }}
        >
          <mesh position={[-4.5, 0, -4.5]} geometry={geos.barrel}>
            <meshStandardMaterial color="#E3C068" metalness={0.85} roughness={0.28} />
          </mesh>
          <mesh position={[4.5, 0, -4.5]} geometry={geos.barrel}>
            <meshStandardMaterial color="#E3C068" metalness={0.85} roughness={0.28} />
          </mesh>
        </group>
      )}
    </group>
  )
}
