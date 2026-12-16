import { Quaternion, Vector3 } from 'three'

import { settlementRadius, size } from '../world/regions.js'
import { elevation, metersAt, relief } from '../world/terrain.js'
import { groundRadius, pier } from './layout.js'

const up = new Vector3(0, 1, 0)
const bearingCount = 64
const bearings = Array.from({ length: bearingCount }, (_, index) => {
  const angle = index * 2 * Math.PI / bearingCount

  return { angle, x: Math.sin(angle), z: Math.cos(angle) }
})
const blendRadius = 17
const radii = Array.from({ length: groundRadius }, (_, offset) =>
  offset < blendRadius ? blendRadius - offset : offset + 1)

// Prefer open water where the ground fades into the globe. Also detect narrow inlets and the outer shore.
export const coastYaw = axis => {
  const rotation = new Quaternion().setFromUnitVectors(up, axis)
  const sample = new Vector3()
  const radius = settlementRadius({ water: false, floor: size + relief(elevation(axis)) })
  const height = (x, z, distance) =>
    metersAt(sample.set(distance * x, radius, distance * z).normalize().applyQuaternion(rotation))
  let nearest = Infinity
  let deepest = 0
  let yaw

  for (const distance of radii) {
    const reach = Math.max(distance, Math.hypot(pier.start, pier.z))
    const heading = Math.atan2(-Math.sqrt(reach ** 2 - pier.z ** 2), pier.z)

    for (const { angle, x, z } of bearings) {
      const depth = height(x, z, distance)

      if (depth < 0) {
        let shore = distance

        while (shore > 1 && height(x, z, shore - 1) < 0) {
          shore--
        }
        if (shore < nearest || (shore === nearest && depth < deepest)) {
          nearest = shore
          deepest = depth
          yaw = angle - heading
        }
      }
    }
    if (yaw !== undefined) {
      return yaw
    }
  }
}
