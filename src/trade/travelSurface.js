import { Quaternion, Vector3 } from 'three'

import { groundRadius } from '../world/biomes.js'
import { size } from '../world/regions.js'
import { metersAt } from '../world/terrain.js'

export const travelSurface = settlements => {
  const local = new Vector3()
  const inverse = new Quaternion()
  const sample = { radius: 0, water: false }

  return direction => {
    sample.radius = groundRadius(direction)
    sample.water = metersAt(direction) < 0
    for (const [region, { root, terrain }] of settlements) {
      if (terrain?.coastal && root.visible && region.axis.distanceToSquared(direction) * size * size < 30 ** 2) {
        const { scale, offsetX, offsetZ, deck, onPier } = terrain
        const heading = local.copy(direction).applyQuaternion(inverse.copy(root.quaternion).invert())
        const distance = (root.position.length() + deck * scale) / heading.y
        const x = (distance * heading.x - offsetX) / scale
        const z = (distance * heading.z - offsetZ) / scale

        if (onPier(x, z)) {
          sample.radius = Math.max(sample.radius, distance)
          sample.water = false
        }
      }
    }
    return sample
  }
}
