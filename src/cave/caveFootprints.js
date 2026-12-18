import { BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, Vector3 } from 'three'

import { groundRadius } from '../world/biomes.js'

export const caveFootprints = root => {
  const geometry = new BufferGeometry()
  const material = new MeshBasicMaterial({ color: 0x412b20, side: DoubleSide })
  const vertices = []
  const indices = []
  const point = new Vector3()
  const segments = 12

  root.updateWorldMatrix(true, false)
  for (let step = 0; step < 10; step++) {
    const side = step % 2 ? 1 : -1
    const z = 4.6 + step * 1.18
    const x = side * .37 + 1.35 * Math.sin(step * .38)
    const angle = side * .12 - Math.atan(.43 * Math.cos(step * .38))
    const sine = Math.sin(angle)
    const cosine = Math.cos(angle)
    const vertex = (across, along) => {
      const localX = x + across * cosine + along * sine
      const localZ = z + across * sine - along * cosine

      point.set(localX, 0, localZ).applyMatrix4(root.matrixWorld).normalize()
      point.multiplyScalar(groundRadius(point) + .026)
      vertices.push(point.x, point.y, point.z)
    }
    const oval = (across, along, width, length) => {
      const center = vertices.length / 3

      vertex(across, along)
      for (let i = 0; i < segments; i++) {
        const theta = i * 2 * Math.PI / segments

        vertex(across + width * Math.cos(theta), along + length * Math.sin(theta))
        indices.push(center, center + 1 + i, center + 1 + (i + 1) % segments)
      }
    }

    oval(0, -.27, .16, .21)
    oval(side * .055, -.06, .13, .22)
    oval(0, .14, .235, .19)
    for (let toe = 0; toe < 5; toe++) {
      const radius = .066 - toe * .007

      oval(side * (toe * .107 - .205), .43 - toe * toe * .007, radius, radius * 1.22)
    }
  }
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.setIndex(indices)
  return new Mesh(geometry, material)
}
