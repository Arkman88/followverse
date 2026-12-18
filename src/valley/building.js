import { sites } from './layout.js'
import { shelter, SHELTER_STAGES } from './shelter.js'

export const building = (scene, dwelling = shelter) => {
  const build = dwelling(scene, 1, 16)
  let stage = 0

  return deliveries => {
    const next = Math.min(SHELTER_STAGES, Math.floor(deliveries / 8))

    if (next > stage) {
      build(sites[2], 1.21, 2.36, 1, stage, next)
      stage = next
    }
  }
}
