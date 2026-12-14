import { Color, Float32BufferAttribute, Mesh, MeshStandardMaterial, SphereGeometry, Vector3 } from 'three'
import { SimplexNoise } from 'three/addons/math/SimplexNoise.js'

import { size } from './regions.js'

const radius = size * .273

export const createMoon = () => {
  const geometry = new SphereGeometry(radius, 144, 96)
  const { attributes: { position } } = geometry
  const colors = new Float32Array(position.count * 3)
  const basalt = new Color(0x777b87)
  const dust = new Color(0xe4dfd5)
  const color = new Color()
  const noise = new SimplexNoise()
  const point = new Vector3()
  const craters = Array.from({ length: 90 }, () => ({
    center: new Vector3().randomDirection(),
    width: .024 + Math.random() ** 3 * .16
  }))

  for (let i = 0; i < position.count; i++) {
    const { x, y, z } = point.fromBufferAttribute(position, i).normalize()
    const grain = noise.noise3d(x * 34, y * 34, z * 34)
    const rock = noise.noise3d(x * 3, y * 3, z * 3)
    let relief = .003 * grain
    let shade = .6 + .35 * rock + grain * .12

    for (const { center, width } of craters) {
      const distance = point.distanceToSquared(center) / (width * width)

      if (distance < 1.35) {
        const rim = Math.exp(-18 * (distance - .9) ** 2)
        const basin = Math.max(0, 1 - distance)

        relief += width * (.065 * rim - .14 * basin)
        shade += .34 * rim - .42 * basin
      }
    }
    point.multiplyScalar(radius * (1 + relief))
    position.setXYZ(i, point.x, point.y, point.z)
    color.copy(basalt).lerp(dust, Math.min(1, Math.max(0, shade))).toArray(colors, i * 3)
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return new Mesh(geometry, new MeshStandardMaterial({ vertexColors: true, roughness: 1, fog: false }))
}
