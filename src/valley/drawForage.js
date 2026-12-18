export const drawForage = ({ goods, posts }, { x, z }, water) => {
  for (let i = -1; i <= 1; i++) {
    const center = x + i * .64
    const depth = z - .2 + i * i * .13

    goods.put(center, .12, depth, .47, .19, .48, water ? 0x667775 : 0x754832)
    for (let j = 0; j < 7; j++) {
      const yaw = j * 2.4 + i
      const length = (water ? .39 : .26) + .07 * Math.sin(j * 4)
      const spread = water ? .14 : .21
      const px = center + Math.sin(yaw) * spread
      const pz = depth + Math.cos(yaw) * spread

      goods.put(px, .24 + length * .6, pz, .096, length, .062,
        water ? (j % 2 ? 0x297565 : 0x5b994e) : (j % 2 ? 0x578036 : 0x829e40), yaw, 0, water ? .38 : .79)
      if (water === false) {
        goods.put(px, .27 + length * .81, pz, .066, .073, .066, i === 0 ? 0x503865 : 0xc73929)
      }
    }
  }
  for (let i = -3; i <= 3; i++) {
    const center = x + i * .22
    const yaw = .4 * Math.sin(i)

    goods.put(center, .095, z + .55, .086, .085, .2, water ? 0x447865 : 0xcd874b, yaw)
    posts.put(center + .15 * Math.sin(yaw), .12, z + .69, .024, .19, .024, 0x7d9638, yaw, 0, 1.18)
  }
}
