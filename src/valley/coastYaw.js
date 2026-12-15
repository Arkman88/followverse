import { Quaternion, Vector3 } from 'three'

import { settlementRadius, size } from '../world/regions.js'
import { elevation, metersAt, relief } from '../world/terrain.js'
import { pier } from './layout.js'

const up = new Vector3(0, 1, 0)
const bearings = 64
const outerRadius = 17

// Aim the pier at the nearest stretch of water that continues to the edge of the local mesh.
export const coastYaw = axis => {
  const rotation = new Quaternion().setFromUnitVectors(up, axis)
  const sample = new Vector3()
  const radius = settlementRadius({ water: false, floor: size + relief(elevation(axis)) })
  const heading = Math.atan2(-Math.sqrt(outerRadius ** 2 - pier.z ** 2), pier.z)
  let nearest = outerRadius + 1
  let deepest = 0
  let yaw

  for (let i = 0; i < bearings; i++) {
    const angle = i * 2 * Math.PI / bearings
    const x = Math.sin(angle)
    const z = Math.cos(angle)
    const height = distance => metersAt(sample.set(distance * x, radius, distance * z)
      .normalize().applyQuaternion(rotation))
    const depth = height(outerRadius)

    if (depth < 0) {
      let distance = outerRadius

      while (distance > 1 && height(distance - 1) < 0) {
        distance--
      }
      if (distance < nearest || (distance === nearest && depth < deepest)) {
        nearest = distance
        deepest = depth
        yaw = angle - heading
      }
    }
  }
  return yaw
}
