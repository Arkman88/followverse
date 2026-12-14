import { placement } from '../geography/placement.js'
import { development } from '../valley/development.js'
import { huts } from '../valley/layout.js'
import { addResident } from '../valley/life.js'
import { initialCount, regions } from '../world/regions.js'

const progressKey = 'newearth.development.v1'
const savedGrowth = JSON.parse(localStorage.getItem(progressKey) ?? '{}')
const saved = JSON.parse(localStorage.getItem('newearth.people') ?? 'null')
const legacy = JSON.parse(localStorage.getItem('newearth.v1') ?? '[]')
const records = (saved ?? legacy).map(entry => typeof entry === 'string' ? { name: entry } : entry)
const occupied = new Set(records.map(({ name }) => name.toLowerCase()))
const examples = ['mira', 'alex', 'luna', 'ivan']
export const people = []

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

export const settle = (name, city) => {
  const record = { name, city }

  localStorage.setItem('newearth.people', JSON.stringify([...records, record]))
  records.push(record)
  return place(record)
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

export const saveDevelopment = () => {
  const changed = regions.filter(({ growth }) => growth.dirty)

  if (changed.length > 0) {
    for (const { key, growth: { level, progress, experience } } of changed) {
      savedGrowth[key] = { level, progress, experience }
    }
    localStorage.setItem(progressKey, JSON.stringify(savedGrowth))
    for (const { growth } of changed) {
      growth.dirty = false
    }
  }
}
