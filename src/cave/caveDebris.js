import { DodecahedronGeometry, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

import { EXIT_ANGLE } from './stoneLayout.js'

const rubble = [
  [.32, 4.12, .43, .28], [.69, 3.93, .29, .17], [.76, 3.65, .14, .09],
  [1.39, 3.18, .52, .29], [1.62, 3.55, .38, .21],
  [2.37, 2.86, .21, .15], [2.61, 2.68, .4, .16],
  [3.52, 4.89, .89, .53], [3.37, 4.43, .31, .25],
  [4.66, 3.55, .56, .46], [5.28, 2.12, .23, .14], [5.44, 2.26, .12, .08],
  [5.89, 4.72, .74, .4], [6.01, 4.15, .32, .15]
]

export const caveDebris = grain => {
  const point = new Vector3()
  const chunks = rubble.map(([bearing, distance, width, height], index) => {
    const shape = new DodecahedronGeometry()
    const { attributes: { position } } = shape
    const angle = bearing - EXIT_ANGLE

    for (let i = 0; i < position.count; i++) {
      const { x, y, z } = point.fromBufferAttribute(position, i)
      const roughness = 1 + .2 * Math.sin(7 * x + 3 * y + 8 * z + index * 31)

      position.setXYZ(i, x * roughness + .2 * y, y * roughness, z * roughness)
    }
    shape.rotateX(index * 2.71)
    shape.scale(width, height, width * .84)
    shape.rotateY(index * 4.2)
    shape.translate(distance * Math.sin(angle), height * .24, -distance * Math.cos(angle))
    return shape
  })
  const geometry = mergeGeometries(chunks)
  const material = new MeshStandardMaterial({ map: grain, color: 0x96704a, flatShading: true })

  for (const chunk of chunks) {
    chunk.dispose()
  }
  return new Mesh(geometry, material)
}
