import { BufferGeometry, Color, Float32BufferAttribute, MathUtils, Mesh, MeshBasicMaterial, Vector3 } from 'three'
import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js'

import { radius, waterfallAngle } from './layout.js'

export const cloudBank = () => {
  const noise = new ImprovedNoise()
  const geometry = new BufferGeometry()
  const bank = new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true }))
  const segments = 144
  const positions = []
  const indices = []
  const colors = []
  const shade = new Color()
  const shadow = new Color(0x879ecc)
  const light = new Color(0xfffbf2)
  const normal = new Vector3()
  const rings = 38

  // Sweep one continuous surface from the upper face over the edge and back underneath.
  for (let row = 0; row <= rings; row++) {
    const latitude = Math.PI * row / rings
    const width = Math.sin(latitude)
    const vertical = Math.cos(latitude)

    for (let i = 0; i < segments; i++) {
      const angle = 2 * Math.PI * i / segments - Math.PI
      const dx = Math.sin(angle)
      const dz = Math.cos(angle)
      const swell = noise.noise(dx * 2, dz * 2, .4) * 15 + noise.noise(dx * 6, dz * 6, 2) * 6
      const span = Math.max(radius + 10, 46 + 7 * dx - 4 * dz + swell)
      const stairs = 1 - MathUtils.smoothstep(Math.abs(angle + .49), .51, .91)
      const reach = MathUtils.lerp(span, radius + 3.4 + dx * 1.3, stairs)
      const distance = width * reach
      const x = dx * distance
      const z = dz * distance
      const folds = noise.noise(x / 12, z / 9, vertical) * 5 + noise.noise(x / 4, z / 5, vertical) * 1.8
      const shore = MathUtils.smoothstep(distance + folds * .62, radius - 6, radius - 1)
      const gate = 1 - MathUtils.smoothstep(Math.abs(angle), .18, .36)
      const falls = 1 - MathUtils.smoothstep(Math.abs(Math.abs(angle) - waterfallAngle), .08, .24)
      const crest = Math.max(.9, (1 - stairs) * (3 + folds) + 1.5) - gate * 3 - falls * 7
      const top = MathUtils.lerp(-2, crest, shore) - gate * 7 * MathUtils.smoothstep(distance, radius - 1, radius + 2)
      const y = vertical > 0
        ? MathUtils.lerp(-9 + folds, top, MathUtils.smoothstep(vertical, 0, .33))
        : -9 + vertical * 10 + folds

      positions.push(x, y, z)
      if (row > 0) {
        const a = row * segments + i
        const b = row * segments + (i + 1) % segments

        indices.push(a - segments, a, b, a - segments, b, b - segments)
      }
    }
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.computeVertexNormals()
  for (let i = 0; i < positions.length; i += 3) {
    const { x, y, z } = normal.fromBufferAttribute(geometry.attributes.normal, i / 3)
    const brightness = .54 + .2 * y - .09 * x + .06 * z + positions[i + 1] * .016

    shade.copy(shadow).lerp(light, MathUtils.clamp(brightness, 0, 1)).toArray(colors, i)
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  bank.name = 'Olympus clouds'
  return bank
}
