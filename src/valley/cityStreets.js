import { BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshStandardMaterial } from 'three'

import { avenues, plaza, streets } from './layout.js'

export const cityStreets = (scene, { accent }, coastal, level = () => 0) => {
  const geometry = new BufferGeometry()
  const paving = new Mesh(geometry, new MeshStandardMaterial({ vertexColors: true, roughness: .94 }))
  const positions = []
  const colors = []
  const indices = []
  const color = new Color()
  const pave = (x, y, z, width, depth, tint) => {
    const cols = Math.ceil(width / .4)
    const rows = Math.ceil(depth / .4)

    color.setHex(tint)
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j <= cols; j++) {
        const u = x + width * (j / cols - .5)
        const v = z + depth * (i / rows - .5)
        const a = positions.length / 3
        const b = a + cols + 1

        positions.push(u, level(u, v) + .032 + y, v)
        colors.push(color.r, color.g, color.b)
        if (i < rows && j < cols) {
          indices.push(a, b, a + 1, a + 1, b, b + 1)
        }
      }
    }
  }
  const stone = 0xe8c99b
  const width = coastal ? 14.05 : 13.5
  const center = 11.25 - width / 2
  const { x, z } = plaza

  if (coastal) {
    pave(-2.8, .004, 0, 1.05, 20.5, stone)
    pave(-3.3, .01, 0, .08, 20.5, 0xb68158)
  }
  for (const avenue of avenues) {
    pave(avenue, .004, 0, .93, 19.8, stone)
  }
  for (const street of streets) {
    const main = street === z

    pave(center, .006, street, width, main ? 1.32 : .83, stone)
    for (const side of [-1, 1]) {
      pave(center, .01, street + side * (main ? .6 : .36), width, .07, 0xb68158)
    }
  }

  // A walkable limestone square with a terracotta border and a two-tone mosaic.
  pave(x, .014, z, 4.9, 5.4, 0xb86442)
  for (let row = -4; row <= 4; row++) {
    for (let col = -4; col <= 4; col++) {
      const distance = Math.abs(row) + Math.abs(col)
      const tint = distance === 3 || distance === 0 ? accent : distance === 2 ? 0xd99b4e
        : (row + col) % 2 ? 0xffebc5 : 0xf4dcb2

      pave(x + col * .52, .026, z + row * .57, .512, .562, tint)
    }
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  paving.receiveShadow = true
  scene.add(paving)
}
