const crops = [0xe87929, 0x94bd46, 0xc34254]

export const drawGarden = ({ boards, posts, goods }, { x, z }) => {
  for (const side of [-1, 1]) {
    boards.put(x + side * 1.09, .105, z, .09, .21, 1.56, 0xa16b41)
    boards.put(x, .105, z + side * .74, 2.14, .21, .08, 0xbd8650)
    for (const end of [-1, 1]) {
      posts.put(x + side * 1.08, .15, z + end * .72, .075, .3, .075, 0x78462b)
    }
  }
  for (const [row, crop] of crops.entries()) {
    const bed = z + (row - 1) * .47

    boards.put(x, .08, bed, 2.12, .16, .44, 0x633722)
    for (let i = -2; i <= 2; i++) {
      const center = x + i * .41
      const y = .22 + .022 * Math.sin(i * 7 + row)
      const cabbage = row === 1

      goods.put(center, .15, bed, .23, .07, .2, 0x895133)
      goods.put(center, y, bed, cabbage ? .145 : .092, .14, cabbage ? .14 : .092, crop)
      for (let leaf = 0; leaf < 3; leaf++) {
        const yaw = leaf * 2.094 + i
        const spread = cabbage ? .11 : .065

        goods.put(center + spread * Math.sin(yaw), y + (cabbage ? .05 : .18), bed + spread * Math.cos(yaw),
          .074, .126, .039, leaf % 2 ? 0x548537 : 0x78ac39, yaw, 0, cabbage ? .94 : .56)
      }
    }
  }
}
