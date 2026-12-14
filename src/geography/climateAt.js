import climate from './climate.json' with { type: 'json' }

const { width, rainMm, soilC } = climate
const sample = (field, row, lower, west, east, u, v) => {
  const a = field[row + west] * (1 - u) + field[row + east] * u
  const b = field[lower + west] * (1 - u) + field[lower + east] * u

  return a * (1 - v) + b * v
}

// FOAM uses cell centers, east longitudes from 0 to 360 and rows starting in the south.
export const climateAt = (longitude, latitude, result) => {
  const x = ((longitude + 360) % 360) * width / 360 - .5
  const y = Math.max(0, Math.min(width - 1, (latitude + 90) * width / 180 - .5))
  const row = Math.floor(y) * width
  const lower = Math.min(row + width, width * (width - 1))
  const west = (Math.floor(x) + width) % width
  const east = (west + 1) % width
  const u = x - Math.floor(x)
  const v = y - Math.floor(y)

  result.rainMm = sample(rainMm, row, lower, west, east, u, v)
  result.soilC = sample(soilC, row, lower, west, east, u, v)
  return result
}
