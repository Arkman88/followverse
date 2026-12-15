const stone = [0x706863, 0x9e917d, 0x605d5a, 0xb09e8c]

export const drawStonework = ({ posts, goods }, { x, z }, water) => {
  for (let i = 0; i < 7; i++) {
    const angle = i * Math.PI * 2 / 7

    goods.put(x + .44 * Math.sin(angle), .19, z + .34 * Math.cos(angle),
      .27, .24, .25, stone[i % stone.length], angle, .21)
  }
  posts.put(x, .45, z, .84, .21, .65, 0x9e9689, .12)
  goods.put(x - .3, .586, z, .27, .075, .19, 0x665c53, .43)
  goods.put(x - .27, .68, z, .148, .109, .126, 0xbda988, -.24)
  for (let i = 0; i < 9; i++) {
    const angle = i * .33 - 1.3
    const px = x + .22 + .22 * Math.sin(angle)
    const pz = z + .22 * Math.cos(angle)

    goods.put(px, .608, pz, .044, .051, .052, water ? 0x67918b : 0xc06a3d, angle)
    posts.put(px, .656, pz, .015, .009, .015, 0x47382b)
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const px = x + side * (.78 + .14 * Math.sin(i * 4))
      const pz = z + .45 * Math.cos(i * 2.4)

      goods.put(px, .11 + .08 * (i % 2), pz, .155, .113, .19, stone[i % stone.length], i, i * .21)
    }
  }
}
