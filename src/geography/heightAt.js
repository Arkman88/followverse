import legacy from './dem.json' with { type: 'json' }
import earth from './earth.json' with { type: 'json' }

const sample = (grid, width, last, longitude, latitude) => {
  const x = ((longitude + 540) % 360) * (width / 360)
  const y = Math.min(last, Math.max(0, (90 - latitude) * (width / 360)))
  const col = Math.floor(x)
  const next = (col + 1) % width
  const row = Math.floor(y)
  const lower = Math.min(last, row + 1)
  const east = x - col
  const south = y - row
  const top = grid[row * width + col] * (1 - east) + grid[row * width + next] * east
  const bottom = grid[lower * width + col] * (1 - east) + grid[lower * width + next] * east

  return top * (1 - south) + bottom * south
}

export const heightAt = (longitude, latitude) => sample(earth, 540, 270, longitude, latitude)
export const legacyHeightAt = (longitude, latitude) => sample(legacy, 360, 179, longitude, latitude)
