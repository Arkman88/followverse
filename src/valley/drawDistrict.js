const timber = 0x88472b
const stone = 0xaaa39a
const plaster = 0xffdfa8
const gold = 0xffbc38

export const drawDistrict = ({ boards, posts, goods, roofs }, { x, z, model, upgraded }, accent) => {
  const height = upgraded ? 1.95 : 1.12

  if (model === 'orchard') {
    for (const side of [-1, 1]) {
      const trunk = x + side * .55

      posts.put(trunk, .56, z, .12, 1.12, .12, timber)
      goods.put(trunk, 1.22, z, .55, .72, .57, side > 0 ? 0x699d32 : 0x468344)
      goods.put(trunk, 1.31, z + .52, .11, .11, .11, gold)
      goods.put(trunk + .25, 1.1, z + .46, .1, .1, .1, 0xda4932)
    }
  } else if (model === 'pool') {
    posts.put(x, .24, z, 1, .48, 1, stone)
    posts.put(x, .49, z, .78, .05, .78, 0x36cbe4)
    if (upgraded) {
      posts.put(x, .94, z, .13, .9, .13, plaster)
      posts.put(x, 1.33, z, .54, .18, .54, plaster)
      goods.put(x, 1.54, z, .21, .22, .21, 0x72ecff)
    }
  } else if (model === 'ship') {
    boards.put(x, .16, z, 1.8, .32, 1.2, timber)
    goods.put(x, .48, z, 1.16, .35, .54, accent)
    goods.put(x, .68, z, .99, .18, .41, plaster)
    if (upgraded) {
      posts.put(x, 1.51, z, .06, 1.7, .06, timber)
      boards.put(x + .38, 1.71, z, .74, 1.08, .06, plaster, 0, .12)
      boards.put(x - .23, 2.31, z, .48, .24, .06, accent)
    }
  } else if (model === 'yard') {
    for (let i = 0; i < 3; i++) {
      boards.put(x + (i - 1) * .62, .29, z, .56, .58, 1.16, timber)
      boards.put(x + (i - 1) * .62, .61, z, .61, .11, 1.2, i % 2 ? accent : gold)
    }
  } else if (model === 'stage') {
    boards.put(x, .2, z, 2.25, .4, 1.7, timber)
    boards.put(x, 1, z - .69, 2.2, 1.4, .13, plaster)
    for (const side of [-1, 1]) {
      boards.put(x + side * .84, 1.1, z - .5, .53, 1.62, .2, accent)
    }
  } else if (model === 'kiln') {
    goods.put(x, .43, z, .88, .84, .84, 0xbc5939)
    posts.put(x, 1.3, z, .32, height, .32, timber)
    goods.put(x, .36, z + .8, .36, .43, .1, gold)
    posts.put(x, 1.3 + height / 2, z, .36, .16, .36, accent)
  } else if (model === 'hall') {
    boards.put(x, height / 2, z, 1.74, height, 1.35, plaster)
    boards.put(x, .42, z + .68, .46, .84, .09, timber)
    for (const side of [-1, 1]) {
      boards.put(x + side * .46, height + .23, z, 1.23, .16, 1.74, accent, 0, -side * .52)
      boards.put(x + side * .56, height - .39, z + .68, .32, .42, .08, 0x456778)
    }
  } else {
    const rise = height + .8

    posts.put(x, rise / 2, z, .7, rise, .7, plaster)
    posts.put(x, rise - .3, z, .72, .32, .72, timber)
    roofs.put(x, rise + .43, z, .98, 1, .98, accent)
    if (model === 'mill') {
      for (const tilt of [.65, .65 + Math.PI / 2]) {
        boards.put(x, 1.53, z + .84, .18, 2.36, .09, plaster, 0, tilt)
      }
      goods.put(x, 1.53, z + .93, .16, .16, .16, timber)
    } else {
      goods.put(x, rise + .97, z, .15, .19, .15, gold)
    }
  }
  if (upgraded && ['orchard', 'stage', 'yard'].includes(model)) {
    for (const side of [-1, 1]) {
      posts.put(x + side, 1, z + .58, .065, 2, .065, timber)
    }
    boards.put(x, 2, z + .46, 2.25, .15, .97, accent, 0, 0, .15)
    boards.put(x, 1.86, z + .94, 2.25, .16, .08, gold)
  }
}
