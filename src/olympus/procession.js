import { MathUtils, Vector3 } from 'three'

import { groundRadius } from '../world/biomes.js'
import { size, surface } from '../world/regions.js'
import { metersAt } from '../world/terrain.js'
import { journeySeconds } from './gameSchedule.js'
import { stairPoint, summit } from './layout.js'
import { seats } from './stands.js'

export const onFoot = 'Идёт к Северному полюсу'
export const sailing = 'Плывёт к Северному полюсу'
export const ascending = 'Поднимается на Олимп'
export const seated = 'На трибуне'
const north = new Vector3(0, 1, 0)
const climb = 82
const seating = 22
const stagger = 94
export const firstArrival = journeySeconds - seating - stagger

export const procession = ({ id, region: { axis } }, count) => {
  const position = new Vector3()
  const up = new Vector3()
  const forward = new Vector3()
  const right = new Vector3()
  const seat = seats[id]
  const angle = axis.angleTo(north)
  const longitude = Math.atan2(axis.x, axis.z)
  const lane = (id % 4 - 1.5) * .72
  const delay = stagger * id / Math.max(1, count - 1)
  const climbAt = firstArrival - climb + delay
  const entrance = stairPoint(1)
  const destination = new Vector3(seat.x + .29 * Math.sin(seat.angle), seat.y, seat.z + .29 * Math.cos(seat.angle))
  const update = (seconds, cameraPosition) => {
    const t = MathUtils.clamp((seconds - climbAt) / climb, 0, 1)
    const walk = MathUtils.clamp((seconds - climbAt - climb) / seating, 0, 1)
    let state = onFoot

    up.copy(north)
    if (seconds < climbAt) {
      const fraction = seconds / climbAt
      const polar = Math.max(0, angle * (1 - fraction))
      const bearing = longitude + lane / Math.max(3, size * Math.sin(polar))

      up.setFromSphericalCoords(1, polar, bearing)
      position.copy(up).multiplyScalar(size)
      position.setLength(cameraPosition.distanceToSquared(position) < 90 ** 2 ? groundRadius(up) : surface(up))
      forward.set(-Math.sin(bearing) * Math.cos(polar), Math.sin(polar), -Math.cos(bearing) * Math.cos(polar))
      if (metersAt(up) < 0 && polar > .19) {
        state = sailing
      }
    } else if (t < 1) {
      stairPoint(t, position)
      stairPoint(t + .001, forward).sub(position).setY(0).normalize()
      right.crossVectors(up, forward)
      position.addScaledVector(right, lane * Math.sin(Math.PI * Math.min(1, t * 9) / 2) * Math.min(1, (1 - t) * 9)).add(summit)
      position.y += .1
      state = ascending
    } else if (walk < 1) {
      const side = Math.sign(seat.x)

      if (walk < .6) {
        position.copy(entrance).lerp(forward.set(side * 1.7, .15, 13.6), walk / .6)
        forward.set(side * 1.7, 0, -14.4)
      } else {
        position.set(side * 1.7, .15, 13.6).lerp(destination, (walk - .6) / .4)
        forward.copy(destination).setX(seat.x - side * 1.7).setZ(seat.z - 13.6).setY(0)
      }
      position.add(summit)
      state = 'Занимает место на трибуне'
    } else {
      position.copy(destination).add(summit)
      forward.set(Math.sin(seat.angle), 0, Math.cos(seat.angle))
      state = seated
    }
    right.crossVectors(up, forward).normalize()
    forward.crossVectors(right, up)
    return state
  }

  return { update, position, up, forward, right }
}
