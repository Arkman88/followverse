import { BufferGeometry, Float32BufferAttribute, Uint32BufferAttribute } from 'three'

import { grooveDepth } from './grooveDepth.js'
import { EYE_HEIGHT, EXIT_ANGLE, WALL_ARC, WALL_BOTTOM } from './stoneLayout.js'

export const cavernShell = relief => {
  const geometry = new BufferGeometry()
  const columns = 768
  const rows = 224
  const count = (columns + 1) * (rows + 1)
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const uv = new Float32Array(count * 2)
  const indices = new Uint32Array(columns * rows * 6)
  let cursor = 0
  const noise = (x, y) => Math.sin((x % 48) * 137.17 + y * 73.29 + Math.cos(y * 9 + x % 48) * 28)

  for (let j = 0; j <= rows; j++) {
    const v = j / rows
    const elevation = WALL_BOTTOM + v * WALL_ARC
    const vertical = Math.sin(elevation)
    const horizontal = Math.cos(elevation)
    const vault = 1 / ((horizontal / 5.69) ** 4 + (vertical / 3.59) ** 4) ** .25
    const y = Math.floor(j / 14)
    const fy = j / 14 - y

    for (let i = 0; i <= columns; i++) {
      const u = i / columns
      const angle = u * Math.PI * 2 - EXIT_ANGLE
      const x = Math.floor(i / 16)
      const fx = i / 16 - x
      const edge = fx + fy
      const ridge = edge <= 1
        ? noise(x, y) * (1 - edge) + noise(x + 1, y) * fx + noise(x, y + 1) * fy
        : noise(x + 1, y + 1) * (edge - 1) + noise(x, y + 1) * (1 - fx) + noise(x + 1, y) * (1 - fy)
      const variation = .25 * Math.sin(angle * 3 + v * 8) + .13 * Math.cos(angle * 7)
      const depth = grooveDepth(relief, u, v)
      const distance = vault + horizontal * (variation + .25 * ridge + depth)
      const r = distance * horizontal
      const shade = (.77 - .16 * ridge) * Math.min(1, .23 + v * 3.4)
      const id = j * (columns + 1) + i
      const bearing = Math.min(i + .5, columns - i - .5) * 2 * Math.PI / columns
      const doorway = bearing < .206 && elevation < .22 - 2.7 * bearing * bearing

      positions[id * 3] = r * Math.sin(angle)
      positions[id * 3 + 1] = EYE_HEIGHT + vertical * distance
      positions[id * 3 + 2] = -r * Math.cos(angle)
      colors[id * 3] = shade
      colors[id * 3 + 1] = shade * .81
      colors[id * 3 + 2] = shade * .62
      uv[id * 2] = u
      uv[id * 2 + 1] = v
      if (i < columns && j < rows && doorway === false) {
        indices[cursor] = id
        indices[cursor + 1] = id + 1
        indices[cursor + 2] = id + columns + 1
        indices[cursor + 3] = id + 1
        indices[cursor + 4] = id + columns + 2
        indices[cursor + 5] = id + columns + 1
        cursor += 6
      }
    }
  }
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setIndex(new Uint32BufferAttribute(indices.subarray(0, cursor), 1))
  geometry.computeVertexNormals()
  return geometry
}
