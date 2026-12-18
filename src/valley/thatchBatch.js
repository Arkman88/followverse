import { BufferGeometry, Color, DoubleSide, FrontSide, Float32BufferAttribute, MeshStandardMaterial } from 'three'

import { batch } from './batch.js'

// Each pair of rings forms either a slope or the exposed ends of a layer.
const PROFILE = [
  [0, -.5, .32], [.99, -.5, .55], [1, -.43, 1],
  [.64, -.16, .66], [.73, -.17, .84], [.72, -.11, 1.04],
  [.36, .15, .7], [.44, .14, .87], [.43, .2, 1.08], [0, .5, .94]
]

export const thatchBatch = (scene, sides, limit, entrance = 0) => {
  const geometry = new BufferGeometry()
  const positions = []
  const colors = []
  const segments = Math.ceil(80 / sides)
  const count = sides * segments
  const step = Math.PI * 2 / sides
  const straw = new Color(0xd9b875)
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 1, side: entrance > 0 ? DoubleSide : FrontSide })
  const direction = index => {
    const angle = (index % count) * step / segments
    const offset = (index % segments / segments - .5) * step
    const radius = Math.cos(step / 2) / Math.cos(offset) + .012 * Math.sin(index % count * 17)

    return [Math.sin(angle) * radius, Math.cos(angle) * radius]
  }
  const vertex = ([x, z], [radius, height, light], shade) => {
    const brightness = light * shade
    const fringe = .024 * radius * Math.sin(39 * x + 27 * z + height)

    positions.push(x * radius, height + fringe, z * radius)
    colors.push(straw.r * brightness, straw.g * brightness, straw.b * brightness)
  }

  for (let i = 0; i < count; i++) {
    const left = direction(i)
    const right = direction(i + 1)
    // The bottom two layers stop at the entrance. The upper cap spans the opening.
    const angle = (i + .5) * step / segments
    const doorway = Math.min(angle, Math.PI * 2 - angle) < entrance
    const first = doorway ? 7 : entrance > 0 ? 2 : 1

    for (let j = first; j < PROFILE.length; j++) {
      const lower = PROFILE[j - 1]
      const upper = PROFILE[j]
      const shade = 1 + .14 * Math.sin(i * 37 + j) + .08 * Math.cos(i * 9)

      if (lower[0] > 0) {
        vertex(left, lower, shade)
        vertex(right, lower, shade)
        vertex(left, upper, shade)
      }
      if (upper[0] > 0) {
        vertex(left, upper, shade)
        vertex(right, lower, shade)
        vertex(right, upper, shade)
      }
    }
  }
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return batch(scene, geometry, limit, material)
}
