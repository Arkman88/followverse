import grid from './dem.json' with { type: 'json' }

export const heightAt = (longitude, latitude) => {
  const x = (longitude + 540) % 360
  const y = Math.min(179, Math.max(0, 90 - latitude))
  const col = Math.floor(x)
  const next = (col + 1) % 360
  const row = Math.floor(y)
  const lower = Math.min(179, row + 1)
  const east = x - col
  const south = y - row
  const top = grid[row * 360 + col] * (1 - east) + grid[row * 360 + next] * east
  const bottom = grid[lower * 360 + col] * (1 - east) + grid[lower * 360 + next] * east

  return top * (1 - south) + bottom * south
}
