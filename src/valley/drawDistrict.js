import { drawEmblem } from './drawEmblem.js'

const marble = 0xffebc6
const limestone = 0xd5b78d
const tile = 0xbc5035
const gold = 0xe9ae42
const pool = 0x4ed0d6

export const drawDistrict = (parts, { x, z, model, upgraded }) => {
  const { boards, posts, goods, accent, material, water } = parts
  const box = (u, y, v, w, h, d, tint, yaw = 0, tilt = 0) =>
    boards.put(x + u, y, z + v, w, h, d, tint, yaw, tilt)
  const column = (u, y, v, r, h, tint) => posts.put(x + u, y, z + v, r, h, r, tint)
  const round = (u, y, v, w, h, d, tint) => goods.put(x + u, y, z + v, w, h, d, tint)
  const sides = [-1, 1]

  box(0, .07, 0, 2.12, .14, 1.86, limestone)
  if (model === 'theatre') {
    for (let row = 0; row < (upgraded ? 5 : 3); row++) {
      const radius = .4 + row * .15
      const height = .22 + row * .22

      for (let i = -5; i <= 5; i++) {
        const angle = i * .34

        box(Math.sin(angle) * radius, .14 + height / 2, .18 - Math.cos(angle) * radius,
          radius * .36, height, .18, row % 2 ? limestone : marble, -angle)
      }
    }
    column(0, .19, .24, .36, .1, tile)
  } else if (model === 'aqueduct') {
    for (let tier = 0; tier < (upgraded ? 2 : 1); tier++) {
      const base = .14 + tier * 1.28

      for (const u of [-.96, 0, .96]) {
        box(u, base + .34, 0, .2, .68, .55, marble)
      }
      for (const side of sides) {
        for (let i = -3; i <= 3; i++) {
          const angle = i * Math.PI / 7

          box(side * .48 + Math.sin(angle) * .48, base + .64 + Math.cos(angle) * .48,
            0, .27, .19, .55, i === 0 ? gold : marble, 0, -angle)
        }
      }
      box(0, base + 1.21, 0, 2.22, .14, .68, limestone)
      box(0, base + 1.29, 0, 2.14, .025, .36, pool)
    }
  } else if (model === 'hearth' || model === 'art' || model === 'stonework') {
    const top = upgraded ? 2.55 : .83
    const flame = model === 'hearth'
    const tint = flame ? 0xff852d : upgraded ? gold : marble

    column(0, .24, 0, .72, .2, limestone)
    column(0, (top + .34) / 2, 0, flame ? .47 : .32, top - .34, marble)
    column(0, top, 0, .55, .16, accent)
    if (upgraded) {
      for (const y of [.8, 1.5, 2.2]) {
        column(0, y, 0, flame ? .5 : .35, .09, tile)
      }
    }
    round(0, top + .33, 0, .37, .28, .23, tint)
    round(0, top + .7, 0, .21, flame ? .4 : .24, .21, flame ? gold : tint)
    if (model === 'stonework') {
      column(.67, .45, .33, .16, .62, marble)
    }
  } else if (model === 'fountain') {
    column(0, .34, 0, .91, .4, marble)
    column(0, .55, 0, .72, .04, pool)
    column(0, .82, 0, .16, .58, limestone)
    column(0, 1.11, 0, .46, .11, marble)
    round(0, 1.22, 0, .11, .24, .11, pool)
    for (const side of sides) {
      column(side * .39, .84, 0, .04, .58, pool)
    }
  } else if (model === 'market' || model === 'fish' || model === 'barter') {
    const fish = model === 'fish' || (water && model === 'market')

    for (const side of sides) {
      column(side * .91, .86, 0, .08, 1.52, limestone)
    }
    for (let i = -3; i <= 3; i++) {
      box(i * .3, 1.6, 0, .3, .12, 1.52, i % 2 ? marble : accent)
      round(i * .3, 1.53, .75, .15, .14, .06, i % 2 ? marble : accent)
    }
    box(0, .48, .22, 1.65, .68, .66, material)
    for (let i = -2; i <= 2; i++) {
      round(i * .31, .91, .22, .13, .12, fish ? .29 : .13, fish ? 0x74bcca : i % 2 ? gold : 0x829646)
    }
    if (upgraded) {
      box(0, 1.97, 0, 1.62, .7, .13, accent)
      drawEmblem(parts, x, 1.97, z + .08, 1, gold)
    }
  } else if (model === 'pottery' || model === 'kiln') {
    if (model === 'kiln') {
      round(0, .58, -.24, .8, .94, .65, tile)
      round(0, .48, .33, .29, .34, .1, 0x51281f)
      column(0, 1.48, -.24, .27, .58, material)
      if (upgraded) {
        column(0, 1.98, -.24, .23, .58, tile)
        column(0, 2.29, -.24, .27, .1, limestone)
      }
    }
    for (const u of model === 'kiln' ? [-.68, .68] : [-.61, 0, .61]) {
      const h = u === 0 ? .56 : .37

      round(u, .14 + h, .51, .28, h, .28, tile)
      column(u, .14 + h, .51, .29, .1, accent)
      column(u, .14 + 2 * h, .51, .13, .28, tile)
      column(u, .3 + 2 * h, .51, .17, .08, gold)
    }
  } else {
    const height = (model === 'temple' ? 2.25 : 1.48) + (upgraded ? .85 : 0)

    box(0, .22, 0, 1.98, .16, 1.67, marble)
    box(0, height / 2 + .13, -.25, 1.56, height - .26, .95, model === 'stores' ? material : limestone)
    box(0, height * .41, .24, .52, height * .62, .06, 0x573e32)
    for (const u of [-.84, -.3, .3, .84]) {
      column(u, height / 2 + .15, .64, .1, height - .3, marble)
      box(u, height - .05, .64, .25, .12, .25, marble)
    }
    box(0, height + .08, 0, 2.08, .16, 1.7, accent)
    for (const side of sides) {
      box(side * .53, height + .37, 0, 1.17, .13, 1.86, tile, 0, -side * .4)
    }
    for (let i = 0; i < 4; i++) {
      box(0, height + .2 + i * .1, 0, 1.62 - i * .42, .1, 1.71, marble)
    }
    if (model === 'library') {
      for (let i = -2; i <= 2; i++) {
        column(i * .22, .55, .84, .08, .52, gold)
      }
    }
    if (upgraded || model === 'temple') {
      drawEmblem(parts, x, height + .31, z + .87, .52, gold)
      for (const side of sides) {
        column(side * .91, height + .37, 0, .09, .42, gold)
      }
    }
  }
}
