import { CylinderGeometry } from 'three'

import { batch } from './batch.js'
import { hutFacade } from './hutFacade.js'
import { sites } from './layout.js'
import { thatchBatch } from './thatchBatch.js'

export const building = scene => {
  const { x, z } = sites[2]
  const wall = batch(scene, new CylinderGeometry(1, 1, 1, 12), 12)
  const roof = thatchBatch(scene, 16, 1)
  const facade = hutFacade(scene, 1)
  let stage = 0

  return deliveries => {
    const next = Math.min(13, Math.floor(deliveries / 8))

    while (stage < next) {
      if (stage < 12) {
        wall.put(x, .06 + .11 * stage, z, 1.06, .12, 1.06, 0xe2a569)
        wall.mesh.instanceMatrix.needsUpdate = true
        wall.mesh.instanceColor.needsUpdate = true
        wall.mesh.boundingSphere = null
      } else {
        facade(x, z, 1.06, 1.33)
        roof.put(x, 1.93, z, 1.65, 1.45, 1.65, 0xffffff)
        roof.finish()
      }
      stage++
    }
  }
}
