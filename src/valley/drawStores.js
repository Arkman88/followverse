const food = [0x863548, 0xd89645, 0x82983d]

export const drawStores = ({ posts, goods, roofs }, { x, z }, water) => {
  for (const side of [-1, 1]) {
    posts.put(x + side * .89, .69, z, .07, 1.38, .07, 0x73442b)
    posts.put(x + side * .89, 1.16, z, .08, .12, .08, 0xd3ab66)
  }
  posts.put(x, 1.25, z, .063, 2.06, .063, 0x633820, 0, Math.PI / 2)
  roofs.put(x, 1.56, z, 1.19, .76, .85, 0xf2e2c9)
  for (const [i, tint] of food.entries()) {
    const px = x + (i - 1) * .59
    const pz = z + (i === 1 ? .32 : -.14)
    const height = i === 1 ? .42 : .57

    posts.put(px, height / 2, pz, .32, height, .32, 0x965e37, 0, Math.PI)
    for (let band = 1; band <= 5; band++) {
      const radius = .29 + band * .01

      posts.put(px, height * band / 5, pz, radius, .047, radius, band % 2 ? 0xe5b770 : 0xc38b4b)
    }
    for (let j = 0; j < 8; j++) {
      const angle = j * Math.PI / 4

      posts.put(px + .302 * Math.sin(angle), height / 2, pz + .302 * Math.cos(angle),
        .021, height, .021, 0x784428, angle, 0, .1)
      goods.put(px + .19 * Math.sin(angle), height + .039, pz + .19 * Math.cos(angle),
        .083, water ? .177 : .094, .08, water ? 0x849e9a : tint, angle, 0, .35)
    }
    goods.put(px, height + .074, pz, .143, .137, .14, water ? 0x637e80 : tint)
  }
}
