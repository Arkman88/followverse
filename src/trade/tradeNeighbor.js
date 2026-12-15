import { Quaternion, Vector3 } from 'three'
import { elevation } from '../world/terrain.js'

export const tradeNeighbor = (source, active, round) => {
  const { axis } = source
  const nearby = active.filter(region => region !== source)
    .sort((a, b) => axis.distanceToSquared(a.axis) - axis.distanceToSquared(b.axis))
  const neighbors = []
  const rotation = new Quaternion()
  const turn = new Quaternion()
  const point = new Vector3()

  for (const candidate of nearby) {
    if (candidate.water === false) {
      const distance = axis.distanceToSquared(candidate.axis)
      // A town closer to both endpoints makes this a two-leg journey.
      const blocked = nearby.some(other => other !== candidate && other.water === false &&
        axis.distanceToSquared(other.axis) < distance && candidate.axis.distanceToSquared(other.axis) < distance)

      if (blocked === false) {
        const steps = Math.ceil(axis.angleTo(candidate.axis) * 360 / Math.PI)
        let dry = true

        rotation.setFromUnitVectors(axis, candidate.axis)
        for (let i = 1; i < steps && dry; i++) {
          point.copy(axis).applyQuaternion(turn.identity().slerp(rotation, i / steps))
          dry = elevation(point) >= 0
        }
        if (dry) {
          neighbors.push(candidate)
        }
      }
    }
  }
  return neighbors.length > 0 ? neighbors[round % neighbors.length] : nearby[0]
}
