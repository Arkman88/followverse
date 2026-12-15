import { sites } from './layout.js'
import { shelter, SHELTER_STAGES } from './shelter.js'

export const building = scene => {
  const { x, z } = sites[2]
  const build = shelter(scene, 1, 16)
  let stage = 0

  return deliveries => {
    const next = Math.min(SHELTER_STAGES, Math.floor(deliveries / 8))

    if (next > stage) {
      build(x, z, 1.21, 2.36, 1, stage, next)
      stage = next
    }
  }
}
