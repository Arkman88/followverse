import { Color, CylinderGeometry, Float32BufferAttribute, IcosahedronGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

import { frondGeometry } from './frondGeometry.js'

const buildTree = species => {
  const pieces = []
  const tint = new Color()
  const add = (shape, color, x, y, z, width, height, depth, tilt = 0) => {
    const { attributes: { position } } = shape
    const shades = new Float32Array(position.count * 3)

    tint.setHex(color)
    for (let i = 0; i < position.count; i++) {
      tint.toArray(shades, i * 3)
    }
    shape.deleteAttribute('uv')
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

  const trunk = (height, radius) => {
    add(new CylinderGeometry(radius * .7, radius, 1, 6).toNonIndexed(), 0x865336,
      0, height * .5 - .07, 0, 1, height + .16, 1)
  }

  if (species === 'treeFern' || species === 'cycad' || species === 'bennettite') {
    const tall = species === 'treeFern'
    const compact = species === 'bennettite'
    const height = tall ? 1.8 : compact ? .36 : .74
    const spread = tall ? 1.21 : compact ? .58 : .88

    trunk(height, tall ? .12 : .24)
    add(frondGeometry(9, spread, .19, .27, tall ? .62 : .32), tall ? 0x328255 : 0x477d41,
      0, height, 0, 1, 1, 1)
    add(frondGeometry(7, spread * .68, .14, .48, .21).rotateY(.46), compact ? 0x9ba947 : 0x78be49,
      0, height, 0, 1, 1, 1)
    if (compact) {
      crown(0, height + .34, 0, .14, 0xb87636)
    }
  } else if (species === 'araucaria') {
    trunk(2.68, .19)
    for (let i = 0; i < 3; i++) {
      const spread = 1.2 - i * .23

      add(frondGeometry(8, spread, .32, .12, -.12).rotateY(i * .38),
        [0x19594b, 0x29795a, 0x52994f][i], 0, 1.6 + i * .48, 0, 1, 1, 1)
    }
    crown(0, 2.87, 0, .39, 0x73ad59)
  } else if (species === 'conifer') {
    trunk(1.6, .22)
    for (let i = 0; i < 3; i++) {
      const radius = .98 - i * .19

      add(new CylinderGeometry(.11, 1, 1, 9).toNonIndexed(), [0x165c4c, 0x21815a, 0x59a763][i],
        0, 1.34 + i * .6, 0, radius, 1.44, radius)
    }
  } else {
    trunk(1.8, .2)
    for (const side of [-1, 1]) {
      add(new CylinderGeometry(.07, .12, 1, 5).toNonIndexed(), 0x875035,
        side * .35, 1.31, 0, 1, 1.16, 1, -.74 * side)
      crown(side * .63, 1.91, 0, .59, side > 0 ? 0x92b944 : 0x75ac43)
    }
    crown(0, 1.84, -.43, .6, 0x569542)
    crown(0, 1.94, .46, .64, 0x7fb541)
    crown(0, 2.46, 0, .68, 0xb1cb50)
  }
  return mergeGeometries(pieces)
}

const models = new Map()

export const treeGeometry = species => {
  if (models.has(species) === false) {
    models.set(species, buildTree(species))
  }
  return models.get(species)
}
