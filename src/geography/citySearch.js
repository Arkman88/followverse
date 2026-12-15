import { cityPosition } from './cityPosition.js'

const normalize = value => value.toLowerCase().replaceAll('ё', 'е').trim()

export const citySearch = rows => {
  const position = cityPosition(rows)
  const catalogue = rows.map(row => {
    const [, name, , , , , aliases] = row
    const variants = [...new Set([name, ...aliases.split('|')])].map(text => ({ text, key: normalize(text) }))

    return { row, variants }
  })

  return value => {
    const query = normalize(value)
    const matches = []
    const prefixes = []

    if (query.length >= 2) {
      for (const { row, variants } of catalogue) {
        const exact = variants.find(({ key }) => key === query)
        const variant = exact ?? variants.find(({ key }) => key.startsWith(query))

        if (variant && (exact || prefixes.length < 10)) {
          const [id, name, country, lat, lon] = row
          const label = variant.text + ', ' + country
          const option = label + ' · ' + lat.toFixed(2) + '°, ' + lon.toFixed(2) + '°'
          const city = { id, name, label, lat, lon, ...position(row), option }

          if (exact) {
            matches.push(city)
          } else {
            prefixes.push(city)
          }
        }
      }
    }
    return { exact: matches.length === 1 ? matches[0] : null, options: [...matches, ...prefixes].slice(0, 20) }
  }
}
