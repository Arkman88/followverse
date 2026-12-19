import majorCities from './majorCities.json' with { type: 'json' }

const targetPopulation = 4

export const arrivalCity = regions => {
  const occupied = new Set()
  let smallest = Infinity
  let selected

  for (const { residents, incoming } of regions) {
    const count = residents.length + (incoming?.size ?? 0)
    let candidate

    for (const { city, placementCityId } of residents) {
      if (city?.ancient && city.id === placementCityId) {
        occupied.add(city.id)
        candidate ??= city
      }
    }
    if (incoming) {
      for (const destination of incoming.values()) {
        occupied.add(destination.id)
        candidate ??= destination
      }
    }
    if (candidate && count < smallest) {
      smallest = count
      selected = candidate
    }
  }
  if (smallest >= targetPopulation) {
    const available = majorCities.filter(({ id }) => occupied.has(id) === false)

    if (available.length > 0) {
      return available[Math.floor(Math.random() * available.length)]
    }
  }
  return selected
}
