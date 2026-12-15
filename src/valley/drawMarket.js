const harvest = [0xd75129, 0xe9aa32, 0x87ac3a]
const wood = 0x89502c

export const drawMarket = ({ boards, posts, goods }, { x, z }, accent, water) => {
  for (const side of [-1, 1]) {
    posts.put(x + side, .94, z, .075, 1.88, .075, wood)
    boards.put(x, .32, z + side * .4, 2.2, .09, .09, wood)
    for (const end of [-1, 1]) {
      boards.put(x + side, .29, z + end * .39, .12, .58, .12, wood)
    }
  }
  boards.put(x, 1.86, z, 2.38, .1, .11, wood)
  for (let i = -3; i <= 3; i++) {
    const color = i % 2 ? 0xffebc4 : accent
    const stripe = x + i * .34

    boards.put(stripe, .56, z, .332, .11, 1.03, i % 2 ? 0xbf8247 : 0xad703a)
    for (const side of [-1, 1]) {
      boards.put(stripe, 1.79, z + side * .39, .34, .075, .85, color, 0, 0, side * .32)
      boards.put(stripe, 1.6, z + side * .79, .34, .16, .055, color)
      goods.put(stripe, 1.53, z + side * .79, .17, .085, .031, color)
    }
  }
  for (const [index, tint] of harvest.entries()) {
    const tray = x + (index - 1) * .69

    for (const side of [-1, 1]) {
      boards.put(tray, .69, z + side * .39, .65, .16, .045, 0xdba260)
      boards.put(tray + side * .303, .69, z, .045, .16, .74, wood)
    }
    for (let i = -1; i <= 1; i++) {
      if (water) {
        const fish = tray + i * .17

        goods.put(fish, .74, z, .084, .097, .26, index % 2 ? 0x619499 : 0x8dbbc8)
        goods.put(fish, .75, z - .26, .08, .034, .083, 0x426c80)
        goods.put(fish, .805, z + .16, .024, .023, .023, 0x263336)
      } else {
        for (const side of [-1, 1]) {
          goods.put(tray + side * .126, .74, z + i * .23, .124, .126, .12, tint)
        }
        goods.put(tray, .9, z + i * .2, .115, .11, .11, tint)
      }
    }
  }
}
