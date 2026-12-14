import { IcosahedronGeometry, Mesh, MeshStandardMaterial, Vector3 } from 'three'

import { coastMap } from './coastMap.js'
import { size, surface } from './regions.js'

const geometry = new IcosahedronGeometry(1, 72)
const { attributes: { position } } = geometry
const point = new Vector3()

export const planet = new Mesh(geometry, new MeshStandardMaterial({ map: coastMap(), roughness: .88 }))

for (let i = 0; i < position.count; i++) {
  point.fromBufferAttribute(position, i)
  point.multiplyScalar(surface(point))
  position.setXYZ(i, point.x, point.y, point.z)
}

export const prepareSettlement = axis => {
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i).normalize()
    if (point.distanceToSquared(axis) < (32 / size) ** 2) {
      point.multiplyScalar(surface(point))
      position.setXYZ(i, point.x, point.y, point.z)
    }
  }
  position.needsUpdate = true
  geometry.computeBoundingSphere()
}
