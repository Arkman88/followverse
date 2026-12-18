import { DoubleSide, Mesh, MeshStandardMaterial } from 'three'

import { cavernShell } from './cavernShell.js'
import { stoneGeometry } from './stoneGeometry.js'

export const engravedStone = (layout, { texture, relief }) => {
  const { wall, distance, angle, y, tilt, roll } = layout
  const material = new MeshStandardMaterial({
    map: texture, bumpMap: texture, bumpScale: 1.8, vertexColors: true, side: DoubleSide, roughness: .94
  })
  const geometry = wall ? cavernShell(relief) : stoneGeometry(layout, relief)
  const mesh = new Mesh(geometry, material)

  if (wall === false) {
    mesh.position.set(-Math.sin(angle) * distance, y, -Math.cos(angle) * distance)
    mesh.rotation.set(-tilt, angle, roll, 'YXZ')
  }
  return mesh
}
