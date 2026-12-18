// A level stone footing spans the height difference only under this building.
export const foundation = ({ put }, level, { x, z }, radius) => {
  let low = Infinity
  let high = -Infinity

  for (let i = -2; i <= 2; i++) {
    for (let j = -2; j <= 2; j++) {
      const y = level(x + i * radius / 2, z + j * radius / 2)

      low = Math.min(low, y)
      high = Math.max(high, y)
    }
  }
  put(x, (high + low) / 2, z, radius * 2, high - low + .12, radius * 2, 0xb89c79)
  return high + .06
}
