import { regions, size } from '../world/regions.js'
import { createPopulation } from './createPopulation.js'
import { shared, snapshot } from './sharedWorld.js'

const peopleKey = 'newearth.people.v2'
const progressKey = 'newearth.development.v2'
const savedGrowth = snapshot?.growth ?? JSON.parse(localStorage.getItem(progressKey) ?? '{}')
const records = snapshot?.records ?? JSON.parse(localStorage.getItem(peopleKey) ?? '[]')

export const { people, place } = createPopulation(records, savedGrowth)

export const settle = (name, city) => {
  const record = city ? { name, city, placementRadius: size } : { name, city }

  localStorage.setItem(peopleKey, JSON.stringify([...records, record]))
  records.push(record)
  return place(record)
}

export const settleMany = (names, showArrival) => {
  const entries = names.map(name => ({ name }))

  localStorage.setItem(peopleKey, JSON.stringify([...records, ...entries]))
  records.push(...entries)
  for (const entry of entries) {
    showArrival(place(entry))
  }
  return entries.length
}

export const saveDevelopment = () => {
  const changed = shared ? [] : regions.filter(({ growth }) => growth.dirty)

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
