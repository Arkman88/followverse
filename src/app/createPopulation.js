import { placement } from '../geography/placement.js'
import { development } from '../valley/development.js'
import { huts } from '../valley/layout.js'
import { addResident } from '../valley/life.js'
import { initialCount, regions } from '../world/regions.js'

export const createPopulation = (records, savedGrowth) => {
  const occupied = new Set(records.map(({ name }) => name.toLowerCase()))
  const examples = ['mira', 'alex', 'luna', 'ivan']
  const people = []

  const place = ({ name, city }) => {
    const region = people.length < 100 && city === undefined ? regions[people.length % initialCount] : placement(regions, city)
    const person = addResident(people, name, region.water)

    if (regions.includes(region) === false) {
      regions.push(region)
    }
    if (region.residents.length === 0) {
      region.key = region.axis.toArray().join(',')
      region.growth = development(region.water, savedGrowth[region.key])
    }
    if (region.water) {
      person.home = huts[Math.floor(region.residents.length / 4) % huts.length]
    }
    person.region = region
    person.city = city
    region.residents.push(person)
    return person
  }

  for (let i = 0; records.length < 100; i++) {
    const name = examples[i] ?? 'terra_' + (i + 1)

    if (occupied.has(name) === false) {
      records.push({ name })
    }
  }
  for (const record of records) {
    place(record)
  }

  return { people, place }
}
