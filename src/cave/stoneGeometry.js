import { BufferGeometry, Float32BufferAttribute } from 'three'

import { grooveDepth } from './grooveDepth.js'

// A chipped polygon around an inclined facet, widening at the shoulder and buried at the back.
export const stoneGeometry = ({ width, height, seed }, relief) => {
  const geometry = new BufferGeometry()
  const vertices = []
  const colors = []
  const uv = []
  const indices = []
  const edges = 8 + Math.floor(seed) % 5
  const steps = 16
  const segments = edges * steps
  const rings = 48
  const corners = Array.from({ length: edges }, (_, i) => {
    const theta = (i + .19 * Math.sin(i * 8 + seed)) / edges * 2 * Math.PI
    const scale = .92 + .09 * Math.sin(seed * 17 + i * 5)

    return [Math.cos(theta) * scale, Math.sin(theta) * scale]
  })
  const vertex = (x, y, z, u, v, shade) => {
    vertices.push(x, y, z)
    uv.push(u, v)
    colors.push(shade, shade * .86, shade * .67)
  }
  const side = (a, b, c, shade) => {
    const base = vertices.length / 3

    vertex(...a, .008, .1, shade)
    vertex(...b, .105, .42, shade)
    vertex(...c, .03, .96, shade)
    indices.push(base, base + 1, base + 2)
  }
  const shoulders = corners.map(([x, y], i) => {
    const phase = i * 6.78 + seed * 2

    return [x * width * (.53 + .07 * Math.sin(phase)), y * height * (.65 + .13 * Math.cos(phase)),
      -height * (.32 + .16 * Math.sin(phase * 3))]
  })
  const back = [width * .11 * Math.cos(seed), -height * .28, -height * .96]

  vertex(0, 0, -grooveDepth(relief, .5, .5), .5, .5, .9)
  for (let row = 1; row <= rings; row++) {
    const radius = row / rings

    for (let i = 0; i < segments; i++) {
      const edge = Math.floor(i / steps)
      const t = i % steps / steps
      const a = corners[edge]
      const b = corners[(edge + 1) % edges]
      const x = (a[0] + (b[0] - a[0]) * t) * radius
      const y = (a[1] + (b[1] - a[1]) * t) * radius
      const u = .5 + x * .49
      const v = .5 + y * .49
      const z = -.044 * radius ** 3 - grooveDepth(relief, u, v) * Math.min(1, (1 - radius) * 10)
      const id = 1 + (row - 1) * segments + i
      const next = 1 + (row - 1) * segments + (i + 1) % segments

      vertex(x * width * .435, y * height * .48, z, u, v, .9 - .15 * radius ** 3)
      if (row === 1) {
        indices.push(0, id, next)
      } else {
        indices.push(id - segments, id, next, id - segments, next, next - segments)
      }
    }
  }
  for (let i = 0; i < edges; i++) {
    const j = (i + 1) % edges
    const a = [corners[i][0] * width * .435, corners[i][1] * height * .48, -.044]
    const b = [corners[j][0] * width * .435, corners[j][1] * height * .48, -.044]
    const shade = .55 + .24 * corners[i][1]

    side(a, shoulders[i], b, shade)
    side(b, shoulders[i], shoulders[j], shade * .86)
    side(shoulders[j], shoulders[i], back, .3)
  }
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}
