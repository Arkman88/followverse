import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'

const [, , early, late] = process.argv
const width = 128
const cells = width * width
const samples = new Uint8Array(cells)
const rain = new Float64Array(cells)
const soil = new Float64Array(cells)
const accumulate = (path, digest) => {
  const csv = readFileSync(path, 'utf8')
  const checksum = createHash('md5').update(csv).digest('hex')

  if (checksum === digest) {
    for (const line of csv.trimEnd().split('\n').slice(1)) {
      const [latitude, longitude, , , , , precip, temperature] = line.split(',')

      if (precip && temperature) {
        const x = Math.floor(Number(longitude) * width / 360)
        const y = Math.floor((Number(latitude) + 90) * width / 180)
        const i = y * width + x

        samples[i]++
        rain[i] += Number(precip)
        soil[i] += Number(temperature)
      }
    }
  } else {
    throw new Error('Expected the original Pohl et al. CSV from Zenodo 6620441')
  }
}
const extend = field => {
  let current = field

  // The two land masks differ from the 150 Ma coastline. Extend one grid cell per pass.
  while (current.includes(null)) {
    current = current.map((value, i) => {
      const x = i % width
      const row = i - x
      const neighbors = [i - width, i + width, row + (x + 1) % width, row + (x + width - 1) % width]
      const values = neighbors.map(index => current[index]).filter(Number.isFinite)

      if (value === null && values.length > 0) {
        return values.reduce((sum, item) => sum + item, 0) / values.length
      }
      return value
    })
  }
  return current.map(Math.round)
}

accumulate(early, 'ab390d845300dbfb070ae776db5ffa5a')
accumulate(late, 'b67a50025999b71288407d6c085a97d2')

writeFileSync(new URL('../src/geography/climate.json', import.meta.url), JSON.stringify({
  width,
  rainMm: extend(Array.from(samples, (n, i) => n ? rain[i] * 365 / n : null)),
  soilC: extend(Array.from(samples, (n, i) => n ? soil[i] / n : null))
}) + '\n')
