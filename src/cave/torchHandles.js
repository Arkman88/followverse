import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshStandardMaterial } from 'three'

const bark = [0x482616, 0x65381e, 0x462416, 0x805032, 0x57301d]
const linen = [0x815134, 0xc79760, 0xe1b47c, 0xb58659, 0x71452d]
const folds = [-.5, -.4, .17, .43, .5]

export const torchHandles = positions => {
  const vertices = []
  const colors = []
  const indices = []
  const color = new Color()
  const char = new Color(0x25120e)
  const geometry = new BufferGeometry()
  const material = new MeshStandardMaterial({ vertexColors: true, flatShading: true, side: DoubleSide })
  const join = stride => {
    const i = vertices.length / 3 - 1

    indices.push(i - stride - 1, i - 1, i, i - stride - 1, i, i - stride)
  }

  for (const x of positions) {
    const side = Math.sign(x)
    const bends = side < 0 ? [-.07, -.02, -.044, 0, .017, -.041, 0, 0] : [.025, .067, .05, 0, -.026, .024, 0, 0]

    const base = vertices.length / 3

    for (const [row, bend] of bends.entries()) {
      const y = .76 + row * .12
      const z = .21 + (row - 3) * .032 + .012 * Math.sin((row - 3) * x)

      for (let j = 0; j <= 10; j++) {
        const theta = j * Math.PI / 5
        const radius = .052 + .006 * Math.sin(theta * 3 + x) + .005 * Math.cos(row * 2 + theta)

        vertices.push(x + bend + radius * Math.cos(theta), y + .009 * Math.sin(theta + row), z + radius * Math.sin(theta))
        color.setHex(bark[j % bark.length]).toArray(colors, colors.length)
        if (row > 0 && j > 0) {
          join(11)
        }
      }
    }
    for (let j = 1; j < 9; j++) {
      indices.push(base, base + j, base + j + 1)
    }
    // Overlapping turns with raised hems and a scorched upper edge.
    for (let step = 0; step <= 96; step++) {
      const t = step / 96
      const theta = t * Math.PI * 12 * side + x
      const bulge = .077 + .034 * Math.sin(Math.PI * t) + .006 * Math.cos(theta * 3 + t)

      for (const [j, fold] of folds.entries()) {
        const radius = bulge + .013 * Math.cos(fold * Math.PI) + .005 * Math.sin(theta + j)
        const y = 1.39 + t * .28 + fold * .075 + .012 * Math.sin(theta * 2 + t * 6)
        const scorch = Math.min(1, Math.max(0, (y - 1.51) * 7 + .12 * Math.sin(theta * 3)))

        vertices.push(x + radius * Math.cos(theta), y, .29 + .05 * t + radius * Math.sin(theta))
        color.setHex(linen[j]).lerp(char, scorch).toArray(colors, colors.length)
        if (step > 0 && j > 0) {
          join(folds.length)
        }
      }
    }
  }
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return new Mesh(geometry, material)
}
