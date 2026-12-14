import { BufferGeometry, Float32BufferAttribute } from 'three'

// Folded, tapered fronds with a raised midrib. Both faces share a single opaque draw.
export const frondGeometry = (count, length, breadth, lift, droop) => {
  const geometry = new BufferGeometry()
  const vertices = []
  const face = (a, b, c) => {
    vertices.push(...a, ...b, ...c, ...c, ...b, ...a)
  }

  for (let i = 0; i < count; i++) {
    const angle = i * Math.PI * 2 / count
    const sin = Math.sin(angle)
    const cos = Math.cos(angle)
    const span = length * (i % 2 ? .82 : 1)
    const peak = lift * (i % 2 ? 1.28 : 1)
    const origin = [0, 0, 0]
    const rib = [span * .48 * cos, peak, span * .48 * sin]
    const tip = [span * cos, peak - droop, span * sin]

    for (const side of [-1, 1]) {
      const edge = [rib[0] - side * breadth * sin, peak - breadth * .65, rib[2] + side * breadth * cos]

      face(origin, rib, edge)
      face(rib, tip, edge)
    }
  }
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.computeVertexNormals()
  return geometry
}
