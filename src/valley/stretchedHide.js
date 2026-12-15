import { BufferGeometry, DoubleSide, Float32BufferAttribute, MeshStandardMaterial } from 'three'

import { batch } from './batch.js'

// The perimeter is pulled out at the eight cord attachments.
const edge = [
  [0, .59], [.24, .45], [.56, .59], [.48, .31], [.39, .14],
  [.56, 0], [.4, -.13], [.45, -.32], [.56, -.59], [.22, -.47],
  [0, -.59], [-.21, -.46], [-.56, -.59], [-.46, -.3], [-.38, -.16],
  [-.56, 0], [-.39, .11], [-.5, .31], [-.56, .59], [-.21, .47]
]

export const stretchedHide = scene => {
  const geometry = new BufferGeometry()
  const positions = [0, 0, .076]
  const colors = [1, .84, .65]
  const indices = []
  const count = edge.length

  for (const [i, [x, y]] of edge.entries()) {
    const a = 1 + i * 2
    const b = 1 + (i + 1) % count * 2
    const shade = .78 + .22 * Math.sin(i * 8)

    positions.push(x * .86, y * .86, .035 + .017 * Math.cos(i * 5), x, y, 0)
    colors.push(shade, shade * .86, shade * .71, .42, .29, .2)
    indices.push(0, b, a, a, b, a + 1, b, b + 1, a + 1)
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return batch(scene, geometry, 1, new MeshStandardMaterial({ vertexColors: true, side: DoubleSide }))
}
