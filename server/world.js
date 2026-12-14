import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'

import { createPopulation } from '../src/app/createPopulation.js'
import { capacity } from '../src/valley/crowd.js'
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
      growth[key] = { level, progress, experience }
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
  const join = ({ name, cityId }) => {
    const city = cities.get(cityId)
    const record = { name, city }

    if (typeof name === 'string' && /^[A-Za-zА-Яа-яЁё0-9_.]{1,25}$/.test(name) &&
        (cityId === undefined || city?.ancient)) {
      if (records.some(record => record.name.toLowerCase() === name.toLowerCase())) {
        return 'Этот ник уже заселён'
      }
      if (records.length >= capacity) {
        return 'Достигнут лимит жителей'
      }

      records.push(record)
      place(record)
      save()
      return null
    }
    return 'Проверьте ник и город'
  }

  save()
  return { join, save, snapshot, tick }
}
