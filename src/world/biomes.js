import { Ray, Vector3 } from 'three'

import { planet } from './planet.js'
import { size, surface } from './regions.js'
import { elevation } from './terrain.js'

const { geometry: { attributes: { position } } } = planet
const cells = new Map()
const a = new Vector3()
const b = new Vector3()
const c = new Vector3()
const point = new Vector3()
const ray = new Ray()
const cellSize = 12
const cellKey = (x, y, z) => (x * 64 + y) * 64 + z
const triangle = index => {
  a.fromBufferAttribute(position, index)
  b.fromBufferAttribute(position, index + 1)
  c.fromBufferAttribute(position, index + 2)
}

export const biomeName = direction => {
  const h = elevation(direction)

  if (h > .65) {
    return 'Высокогорье'
  }
  if (h > .32) {
    return 'Древний лес'
  }
  if (h > .06) {
    return 'Зелёная равнина'
  }
  return h > -.12 ? 'Побережье' : 'Океан'
}

// Index triangles on the reference sphere so steep slopes share the same lookup as the camera.
for (let i = 0; i < position.count; i += 3) {
  triangle(i)
  point.copy(a).add(b).add(c).setLength(size / cellSize)
  const key = cellKey(Math.floor(point.x), Math.floor(point.y), Math.floor(point.z))

  if (cells.has(key) === false) {
    cells.set(key, [])
  }
  cells.get(key).push(i)
}

export const nearby = (direction, range, visit) => {
  const x = Math.floor(direction.x * size / cellSize)
  const y = Math.floor(direction.y * size / cellSize)
  const z = Math.floor(direction.z * size / cellSize)

  for (let i = x - range; i <= x + range; i++) {
    for (let j = y - range; j <= y + range; j++) {
      for (let k = z - range; k <= z + range; k++) {
        const entries = cells.get(cellKey(i, j, k))

        if (entries) {
          for (const index of entries) {
            triangle(index)
            visit(index, a, b, c)
          }
        }
      }
    }
  }
}

const intersect = () => {
  if (ray.intersectTriangle(a, b, c, false, point)) {
    hit = point.length()
  }
}
let hit = 0

export const groundRadius = direction => {
  hit = 0
  ray.direction.copy(direction)
  nearby(direction, 1, intersect)
  return hit || surface(direction)
}
