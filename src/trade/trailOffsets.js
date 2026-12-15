// Each row crosses the direct route. Prefer a short, centered detour over zigzagging.
export const trailOffsets = (length, trunks) => {
  const spacing = .32
  const center = 16
  const width = center * 2 + 1
  const rows = Math.max(1, Math.ceil(length / spacing))
  const step = length / rows
  const costs = new Float64Array((rows + 1) * width)
  const previous = new Int8Array(costs.length)
  const offsets = new Float32Array(rows + 1)
  let cursor = center

  for (const { along, across, radius } of trunks) {
    const clearance = radius + .78
    const first = Math.max(1, Math.floor((along - clearance) / step))
    const last = Math.min(rows - 1, Math.ceil((along + clearance) / step))

    for (let row = first; row <= last; row++) {
      for (let col = 0; col < width; col++) {
        const gap = (row * step - along) ** 2 + ((col - center) * spacing - across) ** 2

        if (gap < clearance ** 2) {
          costs[row * width + col] += 1e6 * (clearance ** 2 - gap)
        }
      }
    }
  }
  costs.fill(Infinity, 0, width)
  costs[center] = 0
  for (let row = 1; row <= rows; row++) {
    for (let col = 0; col < width; col++) {
      const index = row * width + col
      const prior = index - width
      const left = col > 0 ? costs[prior - 1] + 1 : Infinity
      const right = col + 1 < width ? costs[prior + 1] + 1 : Infinity
      const best = Math.min(costs[prior], left, right)

      previous[index] = best === costs[prior] ? 0 : best === left ? -1 : 1
      costs[index] += best + .015 * (col - center) ** 2
    }
  }
  for (let row = rows; row > 0; row--) {
    offsets[row] = (cursor - center) * spacing
    cursor += previous[row * width + cursor]
  }
  return offsets
}
