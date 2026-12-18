import { Quaternion, Vector3 } from 'three'

import { nearby } from '../world/biomes.js'
import { settlementRadius } from '../world/regions.js'
import { metersAt } from '../world/terrain.js'

const CELL_SIZE = 4
const STRIDE = 64

// Index the rendered triangles once in the settlement's tangent frame.
export const terrainFrame = (region, yaw) => {
  const { axis } = region
  const up = new Vector3(0, 1, 0)
  const rotation = new Quaternion().setFromUnitVectors(up, axis).multiply(new Quaternion().setFromAxisAngle(up, yaw ?? 0))
  const inverse = rotation.clone().invert()
  const center = axis.clone().multiplyScalar(settlementRadius(region))
  const point = new Vector3()
  const cells = new Map()
  const key = (x, z) => Math.floor(x / CELL_SIZE) + STRIDE * Math.floor(z / CELL_SIZE)
  const local = vertex => vertex.clone().sub(center).applyQuaternion(inverse)
  const index = (_, a, b, c) => {
    const origin = local(a)
    const second = local(b)
    const third = local(c)
    const left = Math.floor(Math.min(origin.x, second.x, third.x) / CELL_SIZE)
    const right = Math.floor(Math.max(origin.x, second.x, third.x) / CELL_SIZE)
    const back = Math.floor(Math.min(origin.z, second.z, third.z) / CELL_SIZE)
    const front = Math.floor(Math.max(origin.z, second.z, third.z) / CELL_SIZE)
    const u = second.sub(origin)
    const v = third.sub(origin)
    const determinant = u.x * v.z - u.z * v.x
    const face = { origin, u, v, determinant }

    for (let x = left; x <= right; x++) {
      for (let z = back; z <= front; z++) {
        const id = x + z * STRIDE
        const list = cells.get(id) ?? []

        list.push(face)
        cells.set(id, list)
      }
    }
  }
  const height = (x, z) => {
    const faces = cells.get(key(x, z))

    if (faces) {
      for (const { origin, u, v, determinant } of faces) {
        const dx = x - origin.x
        const dz = z - origin.z
        const s = (dx * v.z - dz * v.x) / determinant
        const t = (dz * u.x - dx * u.z) / determinant

        if (s >= -1e-8 && t >= -1e-8 && s + t <= 1.00000001) {
          return origin.y + s * u.y + t * v.y
        }
      }
    }
    return 0
  }
  const elevation = (x, z) => metersAt(point.set(x, height(x, z), z).applyQuaternion(rotation).add(center).normalize())

  nearby(axis, 2, index)
  return { height, elevation, center, rotation }
}
