const timber = 0x77452c
const straw = 0xdcb16f
const chalk = 0xffe2ae
const stone = 0x918373

export const drawStoneDistrict = ({ boards, posts, goods, shelters, accent, material, water }, { x, z, model, upgraded }) => {
  if (model === 'baskets') {
    for (let i = -1; i <= 1; i++) {
      const px = x + i * .63
      const height = .47 + .15 * (i + 1)

      posts.put(px, height / 2, z, .31, height, .31, timber, 0, Math.PI)
      for (let j = 0; j < 7; j++) {
        const width = .28 + .009 * j

        posts.put(px, height * (j + 1) / 7, z, width, .061, width, j === 4 ? accent : straw)
      }
      posts.put(px, height + .035, z, .241, .023, .241, 0x38211a)
      for (let j = -1; j <= 1; j++) {
        posts.put(px + j * .093, height + .14, z, .025, .41, .025, material, .28, -j * .36)
      }
    }
  } else if (model === 'fish') {
    for (const side of [-1, 1]) {
      const px = x + side * (upgraded ? .88 : .45)

      for (let i = 0; i < 9; i++) {
        const radius = .17 + .18 * Math.sin(i * .35)

        posts.put(px, .36, z - .56 + i * .14, radius, .09, radius, i % 2 ? straw : timber, 0, 0, Math.PI / 2)
      }
      for (const edge of [-1, 1]) {
        posts.put(px + edge * .18, .47, z, .026, 1.21, .026, straw, 0, 0, Math.PI / 2)
      }
      posts.put(px, .36, z + .61, .16, .025, .16, 0x39271c, 0, 0, Math.PI / 2)
    }
  } else if (model === 'cache') {
    posts.put(x, .09, z, .87, .18, .75, water ? timber : 0x462f21)
    for (let i = 0; i < 13; i++) {
      const angle = i * Math.PI * 2 / 13

      goods.put(x + .83 * Math.sin(angle), .16, z + .73 * Math.cos(angle), .217, .19, .16, stone, angle)
      goods.put(x + .43 * Math.sin(angle), .21, z + .41 * Math.cos(angle), .14, .13, .19, water ? 0x809f9a : straw, angle)
    }
    for (let i = 0; i < 5; i++) {
      posts.put(x, .38, z - .66 + i * .139, .077, 1.58, .077, timber, 0, Math.PI / 2)
    }
  } else if (model === 'beads') {
    for (const side of [-1, 1]) {
      posts.put(x + side * .82, .71, z, .066, 1.42, .066, timber)
    }
    posts.put(x, 1.26, z, .06, 1.91, .06, timber, 0, Math.PI / 2)
    for (let i = -8; i <= 8; i++) {
      const y = .61 + i * i * .01

      goods.put(x + i * .098, y, z, .066, .091, .067, i % 3 ? material : chalk, 0, i * .12)
    }
    goods.put(x, .49, z, .11, .14, .062, accent)
  } else if (model === 'lodge') {
    shelters.put(x, 1.18, z, 1.24, 2.36, 1.16, 0xf3ddbd)
    for (const side of [-1, 1]) {
      posts.put(x + side * .31, 1.18, z + .5, .058, 2.72, .058, timber, side * .52, 0, -.46)
    }
    posts.put(x, 2.38, z, .101, .14, .101, straw)
  } else if (model === 'totem') {
    posts.put(x, 1.22, z, .25, 2.44, .25, timber)
    for (const y of [.35, .51, 1.47, 2.25]) {
      posts.put(x, y, z, .267, .09, .267, y === .51 ? chalk : accent)
    }
    for (const side of [-1, 1]) {
      boards.put(x + side * .53, 1.54, z, .83, .21, .13, timber, 0, side * .3)
      goods.put(x + side * .11, 1.98, z + .213, .089, .085, .042, chalk)
      goods.put(x + side * .11, 1.98, z + .25, .042, .049, .017, 0x30221b)
      goods.put(x + side * .136, 2.53, z, .092, .29, .061, material, 0, -side * .42)
    }
    goods.put(x, 1.79, z + .228, .095, .159, .126, straw)
  } else if (model === 'hearth') {
    for (let i = 0; i < 10; i++) {
      const angle = i * Math.PI / 5

      goods.put(x + .53 * Math.sin(angle), .138, z + .53 * Math.cos(angle), .17, .18, .15, stone, angle)
    }
    for (let i = 0; i < 4; i++) {
      posts.put(x, .17 + i * .064, z, .082, .96, .082, timber, i * .78, 0, Math.PI / 2)
    }
  } else if (model === 'art') {
    goods.put(x, .69, z, .99, .88, .38, stone)
    goods.put(x, 1.08, z + .354, .108, .104, .048, 0x993c23)
    boards.put(x, .81, z + .381, .076, .4, .034, 0x993c23)
    for (const side of [-1, 1]) {
      boards.put(x + side * .14, .95, z + .372, .37, .061, .042, 0x993c23, 0, side * .55)
      boards.put(x + side * .1, .49, z + .361, .057, .337, .06, 0x993c23, 0, side * .66)
      goods.put(x + side * .65, .12, z + .39, .2, .129, .17, side > 0 ? chalk : 0x993c23)
    }
  } else if (model === 'barter') {
    goods.put(x, .071, z, 1.09, .071, .77, 0xbd8656)
    for (let i = -2; i <= 2; i++) {
      goods.put(x + i * .29, .2, z + .28, .13, .1, .17, i % 2 ? material : straw, i * .28)
      posts.put(x + i * .28, .22, z - .23, .072, .61, .072, timber, 0, 0, 1.37)
      posts.put(x + i * .28, .22, z - .23, .084, .065, .084, chalk, 0, 0, 1.37)
    }
  } else if (model === 'council') {
    posts.put(x, .099, z, .49, .198, .49, stone)
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3

      posts.put(x + .79 * Math.sin(angle), .2, z + .79 * Math.cos(angle), .192, .54, .192, timber, angle, Math.PI / 2)
    }
  }
}
