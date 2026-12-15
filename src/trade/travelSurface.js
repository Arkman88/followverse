import { Quaternion, Vector3 } from 'three'

import { sampleVillage } from './sampleVillage.js'
import { groundRadius } from '../world/biomes.js'
import { size } from '../world/regions.js'
import { metersAt } from '../world/terrain.js'

// Sample the same triangles as the globe and the settlement beneath the traveler.
export const travelSurface = settlements => {
  const local = new Vector3()
  const inverse = new Quaternion()
  const sample = { radius: 0, water: false }

  return direction => {
    sample.radius = groundRadius(direction)
    sample.water = metersAt(direction) < 0
    for (const [region, { root, land, terrain }] of settlements) {
      if (region.axis.distanceToSquared(direction) * size * size < 21 ** 2) {
        const radius = root.position.length()

        local.copy(direction).applyQuaternion(inverse.copy(root.quaternion).invert())
        if (region.water) {
          const distance = radius / local.y
          const x = distance * local.x
          const z = distance * local.z

          if (x >= -6 && x <= 14 && Math.abs(z) <= 12) {
            sample.radius = Math.max(sample.radius, distance)
            sample.water = false
          }
        } else if (land) {
          sampleVillage(sample, local, radius, land.geometry, terrain)
        }
      }
    }
    return sample
  }
}
