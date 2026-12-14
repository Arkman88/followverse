import { regions } from '../world/regions.js'
import { createPopulation } from './createPopulation.js'
import { shared, snapshot } from './sharedWorld.js'

const progressKey = 'newearth.development.v1'
const savedGrowth = snapshot?.growth ?? JSON.parse(localStorage.getItem(progressKey) ?? '{}')
const saved = snapshot?.records ?? JSON.parse(localStorage.getItem('newearth.people') ?? 'null')
const legacy = shared ? [] : JSON.parse(localStorage.getItem('newearth.v1') ?? '[]')
const records = (saved ?? legacy).map(entry => typeof entry === 'string' ? { name: entry } : entry)
export const { people, place } = createPopulation(records, savedGrowth)

export const settle = (name, city) => {
  const record = { name, city }

  localStorage.setItem('newearth.people', JSON.stringify([...records, record]))
  records.push(record)
  return place(record)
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
