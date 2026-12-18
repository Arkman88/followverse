import { Quaternion, Vector3 } from 'three'

import { groundRadius, pier } from '../valley/layout.js'
import { metersAt } from './terrain.js'

const up = new Vector3(0, 1, 0)
const bearings = 48
const shoreSamples = [-10, -5, 0, pier.z, 10]

// The waterfront runs along local Z. Search perpendicular to it, then check both
// sides of the whole street instead of pointing the pier at one offshore pixel.
export const coastalSite = (origin, radius, available) => {
  const rotation = new Quaternion().setFromUnitVectors(up, origin)
  const inland = new Vector3()
  const along = new Vector3()
  const point = new Vector3()
  const candidate = new Vector3()
  const axis = origin.clone()
  const land = (x, z) => metersAt(point.copy(origin).multiplyScalar(radius)
    .addScaledVector(inland, x).addScaledVector(along, z).normalize()) >= 0
  const heading = new Vector3()
  let best = Infinity
  let yaw

  for (let i = 0; i < bearings; i++) {
    const angle = i * 2 * Math.PI / bearings
    let distance = 1

    inland.set(Math.cos(angle), 0, -Math.sin(angle)).applyQuaternion(rotation)
    along.crossVectors(inland, origin)
    while (distance <= groundRadius && land(-distance, 0)) {
      distance++
    }
    if (distance <= groundRadius) {
      const shift = .5 - distance - pier.bank

      for (const slide of [0, -4, 4]) {
        const travel = Math.hypot(shift, slide)

        candidate.copy(origin).multiplyScalar(radius).addScaledVector(inland, shift).addScaledVector(along, slide).normalize()
        if (travel < best && metersAt(candidate) >= 0 && available(candidate)) {
          let score = travel

          for (const z of shoreSamples) {
            const row = z + slide

            score += land(shift - 2, row) ? 0 : 6
            score += land(shift + 6, row) ? 0 : 5
            score += land(shift + 11, row) ? 0 : 4
            score += land(shift - 6, row) ? 3 : 0
            score += land(shift - 13, row) ? 2 : 0
          }
          if (score < best && land(shift + pier.start, slide + pier.z) === false) {
            heading.copy(inland)
            axis.copy(candidate)
            best = score
          }
        }
      }
    }
  }
  if (best < Infinity) {
    heading.applyQuaternion(rotation.setFromUnitVectors(up, axis).invert())
    yaw = Math.atan2(-heading.z, heading.x)
  }
  return { axis, yaw }
}
