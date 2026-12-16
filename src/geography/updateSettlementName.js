import { cityName } from './cityName.js'

export const updateSettlementName = (region, addedCity) => {
  const { cityNames, residents, incoming, defaultName } = region
  const previousSize = cityNames.size

  if (addedCity) {
    cityNames.add(cityName(addedCity))
  } else {
    cityNames.clear()
    for (const { city } of residents) {
      if (city) {
        cityNames.add(cityName(city))
      }
    }
    for (const city of incoming?.values() ?? []) {
      cityNames.add(cityName(city))
    }
  }
  if (addedCity === undefined || cityNames.size > previousSize) {
    region.name = [...cityNames].sort((a, b) => a.localeCompare(b, 'ru')).join(', ') || defaultName
  }
}
