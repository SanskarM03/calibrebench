/**
 * Unified caliber-to-component dispatcher routing all 9 learnable/buildable
 * CB-Series calibers to their dedicated physical architectures under `src/components/movements/`.
 */

import type { LearnableCaliberId } from '../../data/calibers'
import { CB160RFiveDayMovement } from './CB160RFiveDay'
import { CB216StandardMovement } from './CB216Standard'
import { CB252TwinBarrelMovement } from './CB252TwinBarrel'
import { CB288OvercoilMovement } from './CB288Overcoil'
import { CB33UUltraThinMovement } from './CB33UUltraThin'
import { CBEG72EMGlideMovement } from './CBEG72EMGlide'
import { CBHC5HybridChronoMovement } from './CBHC5HybridChrono'
import { CBOT4OrbitalMovement } from './CBOT4Orbital'
import { CBQ10StepperQuartzMovement } from './CBQ10StepperQuartz'
import type { MovementComponentProps } from './sharedParts'

export type { MovementComponentProps }

export function DedicatedMovement3D({
  caliberId,
  ...props
}: MovementComponentProps & { caliberId: LearnableCaliberId }) {
  switch (caliberId) {
    case 'cb_252':
      return <CB252TwinBarrelMovement {...props} />
    case 'cb_288':
      return <CB288OvercoilMovement {...props} />
    case 'cb_33u':
      return <CB33UUltraThinMovement {...props} />
    case 'cb_160r':
      return <CB160RFiveDayMovement {...props} />
    case 'cb_ot4':
      return <CBOT4OrbitalMovement {...props} />
    case 'cb_q10':
      return <CBQ10StepperQuartzMovement {...props} />
    case 'cb_hc5':
      return <CBHC5HybridChronoMovement {...props} />
    case 'cb_eg72':
      return <CBEG72EMGlideMovement {...props} />
    case 'cb_216':
    default:
      return <CB216StandardMovement {...props} />
  }
}
