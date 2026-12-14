import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'

import { createPopulation } from '../src/app/createPopulation.js'
import { planArrivals } from '../src/app/planArrivals.js'
import { advance } from '../src/valley/life.js'
import { regions } from '../src/world/regions.js'
import { localMinutes } from '../src/world/solarClock.js'

export const world = path => {
  const data = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : { records: [], growth: {} }
  const { records, growth } = data
  const { place } = createPopulation(records, growth)
  const rows = JSON.parse(readFileSync(new URL('../public/cities.json', import.meta.url), 'utf8'))
  const cities = new Map(rows.map(([id, name, country, , , ancient]) =>
    [id, { id, label: name + ', ' + country, ancient }]))
  const save = () => {
    for (const { key, growth: { level, progress, experience } } of regions) {
      if (key) {
        growth[key] = { level, progress, experience }
      }
    }
    writeFileSync(path + '.tmp', JSON.stringify(data), { mode: 0o600, flush: true })
    renameSync(path + '.tmp', path)
  }
  const tick = () => {
    const now = Date.now()

    for (const { residents, axis } of regions) {
      advance(residents, 1, localMinutes(axis, now))
    }
  }
  const snapshot = offset => ({
    records: records.slice(offset),
    total: records.length,
    growth: regions.map(({ growth: { level, progress, experience } }) => ({ level, progress, experience }))
  })
  const importResidents = (tokens, cityId) => {
    const city = cities.get(cityId)

    if (Array.isArray(tokens) && tokens.length > 0 && tokens.every(token => typeof token === 'string') &&
        (cityId === undefined || city?.ancient)) {
      const { names, invalid, available } = planArrivals(tokens, records)

      if (invalid.length > 0) {
        return { error: 'Проверьте ники' }
      }
      if (names.length > available) {
        return { error: 'Свободных мест — ' + available }
      }
      if (names.length > 0) {
        for (const name of names) {
          const entry = { name, city }

          records.push(entry)
          place(entry)
        }
        save()
      }
      return { added: names.length }
    }
    return { error: 'Проверьте ник и город' }
  }
  const join = ({ name, cityId }) => {
    const { added, error } = importResidents([name], cityId)

    return added === 0 ? 'Этот ник уже заселён' : error ?? null
  }

  save()
  return { join, importResidents, save, snapshot, tick }
}
