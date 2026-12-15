import { Quaternion, Vector3 } from 'three'
import { nearby } from '../world/biomes.js'
import { size } from '../world/regions.js'
import { scatterPlants } from '../world/scatterPlants.js'
import { trailOffsets } from './trailOffsets.js'

export const forestTrail = (space, origin, goal) => {
  const rotation = new Quaternion().setFromUnitVectors(origin, goal)
  const turn = new Quaternion()
  const side = new Vector3(rotation.x, rotation.y, rotation.z).normalize()
  const tangent = new Vector3().crossVectors(side, origin)
  const point = new Vector3()
  const length = origin.angleTo(goal) * size
  const trunks = []
  const visited = new Set()
  const add = (position, radius) => {
    const across = position.dot(side) * size

    if (Math.abs(across) < 7) {
      const along = Math.atan2(position.dot(tangent), position.dot(origin)) * size

      if (along > 0 && along < length) {
        trunks.push({ along, across, radius })
      }
    }
  }
  const scatter = scatterPlants((base, normal, species, scale) => add(normal, .24 * scale))
  const visit = (index, a, b, c) => {
    if (visited.has(index) === false) {
      visited.add(index)
      scatter(index, a, b, c)
    }
  }
  const direct = (out, fraction) => out.copy(origin).applyQuaternion(turn.identity().slerp(rotation, fraction))
  const segments = Math.max(1, Math.ceil(length / 12))
  let offsets

  space.traverse(mesh => {
    if (mesh.userData.trunks) {
      const { count, instanceMatrix: { array } } = mesh

      mesh.updateWorldMatrix(true, false)
      for (let i = 0; i < count; i++) {
        const offset = i * 16

        point.fromArray(array, offset + 12)
        if (point.lengthSq() > 0) {
          add(point.applyMatrix4(mesh.matrixWorld).normalize(), .34)
        }
      }
    }
  })
  for (let i = 0; i <= segments; i++) {
    nearby(direct(point, i / segments), 2, visit)
  }
  offsets = trailOffsets(length, trunks)
  return (out, fraction) => {
    const cursor = fraction * (offsets.length - 1)
    const index = Math.min(Math.floor(cursor), offsets.length - 2)
    const t = cursor - index
    const a = offsets[Math.max(0, index - 1)]
    const b = offsets[index]
    const c = offsets[index + 1]
    const d = offsets[Math.min(offsets.length - 1, index + 2)]
    // Cubic B-spline keeps heading continuous as the traveler passes each turn.
    const shift = (a * (1 - t) ** 3 + b * (4 - 6 * t * t + 3 * t ** 3) +
      c * (1 + 3 * t + 3 * t * t - 3 * t ** 3) + d * t ** 3) / 6

    return direct(out, fraction).addScaledVector(side, shift / size).normalize()
  }
}
