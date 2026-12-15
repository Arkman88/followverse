// The same branch pattern appears on the totem, rock painting and exchange marker.
export const drawEmblem = ({ boards, symbol }, x, y, z, scale, color) => {
  boards.put(x, y, z, .043 * scale, .56 * scale, .025, color)
  for (let i = 0; i < 3; i++) {
    const tilt = symbol & (1 << i) ? .62 : -.62
    const height = y + (i - 1) * .17 * scale

    for (const side of [-1, 1]) {
      boards.put(x + side * .081 * scale, height, z, .214 * scale, .036 * scale, .026, color, 0, side * tilt)
    }
  }
}
