const normalize = value => value.toLowerCase().replaceAll('ё', 'е').trim()

export const citySearch = rows => {
  const catalogue = rows.map(([id, name, country, lat, lon, ancient, aliases]) => ({
    id, name, country, lat, lon, ancient,
    variants: [...new Set([name, ...aliases.split('|')])].map(text => ({ text, key: normalize(text) }))
  }))

  return value => {
    const query = normalize(value)
    const matches = []
    const prefixes = []

    if (query.length >= 2) {
      for (const { id, name, country, lat, lon, ancient, variants } of catalogue) {
        const exact = variants.find(({ key }) => key === query)
        const variant = exact ?? variants.find(({ key }) => key.startsWith(query))

        if (variant) {
          const label = variant.text + ', ' + country
          const option = label + ' · ' + lat.toFixed(2) + '°, ' + lon.toFixed(2) + '°'
          const city = { id, name, label, lat, lon, ancient, option }

          if (exact) {
            matches.push(city)
          } else if (prefixes.length < 10) {
            prefixes.push(city)
          }
        }
      }
    }
    return { exact: matches.length === 1 ? matches[0] : null, options: [...matches, ...prefixes].slice(0, 20) }
  }
}
