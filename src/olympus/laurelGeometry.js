import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three'

// Two sprigs meet at the nape and curve forward around the hair.
export const laurelGeometry = () => {
  const geometry = new BufferGeometry()
  const positions = []
  const colors = []
  const indices = []
  const center = new Vector3()
  const outward = new Vector3()
  const along = new Vector3()
  const across = new Vector3()
  const point = new Vector3()

  for (const side of [-1, 1]) {
    for (let i = 0; i < 16; i++) {
      const angle = (i + .5) * Math.PI / 16
      const tilt = i % 2 === 0 ? .56 : -.26
      const base = positions.length / 3
      const tint = i % 2 === 0 ? 1 : .73

      outward.set(side * Math.sin(angle), 0, -Math.cos(angle))
      center.copy(outward).multiplyScalar(.225)
      center.y = .018 + .023 * Math.cos(angle)
      along.set(side * Math.cos(angle), tilt, Math.sin(angle)).normalize()
      across.crossVectors(outward, along).normalize()
      for (const [length, width, depth, light] of [
        [-.055, 0, 0, .5], [0, .033, .009, .8], [.069, 0, .031, 1],
        [0, -.033, .009, .63], [0, 0, .027, 1], [0, 0, -.011, .6]
      ]) {
        point.copy(center).addScaledVector(along, length).addScaledVector(across, width).addScaledVector(outward, depth)
        positions.push(point.x, point.y, point.z)
        colors.push(light * tint, light * tint, light * tint)
      }
      for (let j = 0; j < 4; j++) {
        const a = base + j
        const b = base + (j + 1) % 4

        indices.push(base + 4, b, a, base + 5, a, b)
      }
    }
  }
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  return geometry
}
