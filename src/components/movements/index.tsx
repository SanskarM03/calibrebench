/**
 * Unified caliber-to-component dispatcher routing all 9 learnable/buildable
 * calibers to their own dedicated physical architecture under `src/components/movements/`.
 */

import type { LearnableCaliberId } from '../../data/calibers'
import { FPJourne1300Movement } from './FPJourne1300'
import { GrandSeiko9R65Movement } from './GrandSeiko9R65'
import { JacobAstronomiaMovement } from './JacobAstronomia'
import { JLC899Movement } from './JLC899'
import { Omega8900Movement } from './Omega8900'
import { Rolex3235Movement } from './Rolex3235'
import { SeikoMecaQuartzVK63Movement } from './SeikoMecaQuartzVK63'
import { SeikoNH35Movement } from './SeikoNH35'
import { SeikoQuartz7N42Movement } from './SeikoQuartz7N42'
import type { MovementComponentProps } from './sharedParts'

export type { MovementComponentProps }

export function DedicatedMovement3D({
  caliberId,
  ...props
}: MovementComponentProps & { caliberId: LearnableCaliberId }) {
  switch (caliberId) {
    case 'omega_8900':
      return <Omega8900Movement {...props} />
    case 'rolex_3235':
      return <Rolex3235Movement {...props} />
    case 'jlc_899':
      return <JLC899Movement {...props} />
    case 'fpj_1300_3':
      return <FPJourne1300Movement {...props} />
    case 'jacob_jcam11':
      return <JacobAstronomiaMovement {...props} />
    case 'seiko_7n42':
      return <SeikoQuartz7N42Movement {...props} />
    case 'seiko_vk63':
      return <SeikoMecaQuartzVK63Movement {...props} />
    case 'gs_9r65':
      return <GrandSeiko9R65Movement {...props} />
    case 'seiko_nh35':
    default:
      return <SeikoNH35Movement {...props} />
  }
}
