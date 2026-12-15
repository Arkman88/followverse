import { placement } from '../geography/placement.js'
import { development } from '../valley/development.js'
import { huts } from '../valley/layout.js'
import { addResident } from '../valley/life.js'
import { originalRadius, regions } from '../world/regions.js'

export const createPopulation = (records, savedGrowth) => {
  const people = []

  // Replay each arrival on the globe that was in use when it was recorded.
  const place = ({ name, city, placementRadius = originalRadius }) => {
    const region = placement(regions, city, placementRadius)
    const person = addResident(people, name, region.water)

    if (regions.includes(region) === false) {
      regions.push(region)
    }
    if (region.residents.length === 0) {
      region.key = region.axis.toArray().join(',')
      region.growth = development(region.water, savedGrowth[region.key], region.key)
    }
    if (region.water) {
      person.home = huts[Math.floor(region.residents.length / 4) % huts.length]
    }
    person.region = region
    person.city = city
    region.residents.push(person)
    return person
  }

  for (const record of records) {
    place(record)
  }

  return { people, place }
}
