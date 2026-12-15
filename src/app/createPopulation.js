import { cityName } from '../geography/cityName.js'
import { placement } from '../geography/placement.js'
import { development } from '../valley/development.js'
import { huts } from '../valley/layout.js'
import { socialMemory } from '../valley/socialMemory.js'
import { addResident } from '../valley/life.js'
import { originalRadius, regions } from '../world/regions.js'

export const createPopulation = (records, savedGrowth, social = {}) => {
  const people = []

  // Replay each arrival on the globe that was in use when it was recorded.
  const place = ({ name, city, cityEdit, placementRadius = originalRadius }) => {
    const region = placement(regions, city, placementRadius)
    const person = addResident(people, name, region.water)
    const { cityNames } = region
    const current = cityEdit?.city ?? city
    const origin = current && cityName(current)

    if (regions.includes(region) === false) {
      regions.push(region)
    }
    if (region.residents.length === 0) {
      socialMemory(region)
      cityNames.clear()
      region.name = region.defaultName
      region.key = region.axis.toArray().join(',')
      region.growth = development(region.water, savedGrowth[region.key], region.key)
    }
    if (origin && cityNames.has(origin) === false) {
      cityNames.add(origin)
      region.name = [...cityNames].sort((a, b) => a.localeCompare(b, 'ru')).join(', ')
    }
    if (region.water) {
      person.home = huts[Math.floor(region.residents.length / 4) % huts.length]
    }
    person.region = region
    person.placementCityId = city?.id
    person.city = current
    person.cityRevision = cityEdit?.revision ?? 0
    region.residents.push(person)
    return person
  }

  for (const record of records) {
    place(record)
  }

  for (const [key, memory] of Object.entries(social)) {
    const region = regions.find(item => item.key === key && item.residents.length > 0)

    if (region) {
      socialMemory(region, memory)
    } else {
      throw new Error('Unknown settlement in social history')
    }
  }
  return { people, place }
}
