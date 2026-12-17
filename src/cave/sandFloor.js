import { Float32BufferAttribute, Mesh, MeshStandardMaterial, RingGeometry } from 'three'

import { boulders } from './stoneLayout.js'

export const sandFloor = grain => {
  const geometry = new RingGeometry(0, 6.6, 128, 56)
  const { attributes: { position, uv } } = geometry
  const colors = []
  const material = new MeshStandardMaterial({
    map: grain, bumpMap: grain, vertexColors: true, bumpScale: .34, roughness: 1
  })
  const floor = new Mesh(geometry, material)

  geometry.rotateX(-Math.PI / 2)
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const z = position.getZ(i)
    let shade = Math.max(.11, .74 - .018 * (x * x + z * z))

    for (const { distance, angle, width, height } of boulders) {
      const across = (x * Math.cos(angle) - z * Math.sin(angle)) / width
      const along = (x * Math.sin(angle) + z * Math.cos(angle) + distance) / height + .36

      shade *= 1 - .93 * Math.exp(-3 * (across * across + along * along))
    }
    uv.setXY(i, x * .72, z * .72)
    colors.push(shade, shade * .8, shade * .56)
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return floor
}
