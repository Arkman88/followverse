import { MathUtils } from 'three'

import { climateAt } from '../geography/climateAt.js'
import { dryness } from './dryness.js'

const climate = {}

export const groundDryness = (longitude, latitude, meters) => {
  if (meters > 0 && meters < 1800) {
    const aridity = dryness(climateAt(longitude, latitude, climate))

    return aridity * MathUtils.smoothstep(meters, 0, 55) * (1 - MathUtils.smoothstep(meters, 900, 1800))
  }
  return 0
}
