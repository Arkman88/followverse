import { Color, CylinderGeometry, Float32BufferAttribute, IcosahedronGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const treeGeometry = evergreen => {
  const pieces = []
  const tint = new Color()
  const add = (shape, color, x, y, z, width, height, depth, tilt = 0) => {
    const { attributes: { position } } = shape
    const shades = new Float32Array(position.count * 3)

    tint.setHex(color)
    for (let i = 0; i < position.count; i++) {
      tint.toArray(shades, i * 3)
    }
    shape.setAttribute('color', new Float32BufferAttribute(shades, 3))
    shape.scale(width, height, depth).rotateZ(tilt).translate(x, y, z)
    pieces.push(shape)
  }
  const crown = (x, y, z, radius, color) => {
    const shape = new IcosahedronGeometry(1)
    const { attributes: { normal, position } } = shape

    normal.copy(position)
    add(shape, color, x, y, z, radius, radius * 1.13, radius * .93)
  }

  add(new CylinderGeometry(.11, .23, 1, 6).toNonIndexed(), 0x895033, 0, .65, 0, 1, 1.75, 1)
  if (evergreen) {
    for (let i = 0; i < 3; i++) {
      const radius = .98 - i * .19

      add(new CylinderGeometry(.11, 1, 1, 9).toNonIndexed(), [0x165c4c, 0x21815a, 0x59a763][i],
        0, 1.34 + i * .6, 0, radius, 1.44, radius)
    }
  } else {
    for (const side of [-1, 1]) {
      add(new CylinderGeometry(.07, .12, 1, 5).toNonIndexed(), 0x875035,
        side * .3, 1.12, 0, 1, .98, 1, -.78 * side)
    }
    crown(-.52, 1.65, 0, .78, 0x40904a)
    crown(.56, 1.8, .06, .72, 0x64a63e)
    crown(.06, 1.7, -.52, .7, 0x367e44)
    crown(.04, 1.69, .55, .68, 0x589f37)
    crown(-.08, 2.28, .02, .82, 0x8cc947)
  }
  const geometry = mergeGeometries(pieces)

  pieces.forEach(piece => piece.dispose())
  return geometry
}
