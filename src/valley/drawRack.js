const wood = 0x754429
const cord = 0xd3ae70

export const drawRack = ({ posts, goods, skins }, { x, z, model }, water) => {
  const tanning = model === 'tanning'
  const span = tanning ? .78 : .98

  for (const side of [-1, 1]) {
    const px = x + side * span

    for (const end of [-1, 1]) {
      posts.put(px, .84, z + end * .16, .062, 1.77, .062, wood, 0, 0, -end * .22)
      goods.put(px, .08, z + end * .34, .17, .14, .15, 0x827769)
    }
    for (let i = 0; i < 3; i++) {
      posts.put(px, 1.48 + i * .052, z, .096, .047, .096, i === 1 ? 0x986632 : cord)
    }
  }
  posts.put(x, 1.56, z, .07, 2 * span + .32, .07, wood, 0, Math.PI / 2)
  if (tanning) {
    posts.put(x, .18, z, .06, 1.78, .06, wood, 0, Math.PI / 2)
    skins.put(x, .87, z, 1, 1, 1, water ? 0xbfa889 : 0xe5aa67)
    for (const side of [-1, 1]) {
      posts.put(x + side * span, .87, z, .044, 1.55, .044, wood)
      posts.put(x + side * .67, .87, z, .016, .23, .016, cord, 0, Math.PI / 2)
      posts.put(x, .87 + side * .64, z, .016, .11, .016, cord)
      for (const end of [-1, 1]) {
        posts.put(x + side * .67, .87 + end * .64, z, .017, .26, .017, cord, 0, -side * end * 1.14)
      }
    }
  } else {
    for (let i = -3; i <= 3; i++) {
      const px = x + i * .25
      const y = 1.04 + .065 * Math.cos(i * 5)

      posts.put(px, (1.58 + y) / 2, z, .016, 1.6 - y, .016, cord)
      goods.put(px, y, z, .105, .314, .081, water ? 0x78a6a8 : i % 2 ? 0xc87a38 : 0xe3a552, 0, i * .036)
      if (water) {
        goods.put(px, y + .18, z + .065, .023, .024, .02, 0x30272a)
        for (const side of [-1, 1]) {
          goods.put(px + side * .044, y - .315, z, .043, .11, .031, 0x416473, 0, side * .55)
        }
      } else {
        posts.put(px, y + .17, z, .098, .04, .098, cord)
      }
    }
  }
}
