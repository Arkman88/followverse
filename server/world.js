import { assignProfession } from '../src/valley/assignProfession.js'
import { sites } from '../src/valley/layout.js'
import { learnCrafts } from '../src/trade/learnCrafts.js'
import { advanceTrade } from '../src/trade/advanceTrade.js'
import { readFileSync, renameSync, writeFileSync } from 'node:fs'
import { isDeepStrictEqual } from 'node:util'

import { planMove } from '../src/relocation/planMove.js'
import { createPopulation } from '../src/app/createPopulation.js'
import { planArrivals } from '../src/app/planArrivals.js'
import { cityPosition } from '../src/geography/cityPosition.js'
import { spreadDance } from '../src/valley/fireDance.js'
import { socialSnapshot } from '../src/valley/socialSnapshot.js'
import { advance } from '../src/valley/life.js'
import { regions, size } from '../src/world/regions.js'
import { localMinutes } from '../src/world/solarClock.js'
import { migrateWorld } from './migrateWorld.js'

export const world = path => {
  const data = migrateWorld(JSON.parse(readFileSync(path, 'utf8')))
  const { records, growth, trade = {} } = data
  const { place, people, moves } = createPopulation(records, growth, data.social, data.moves, data.professions)
  const restored = Object.fromEntries(regions.filter(({ residents, key }) => residents.length > 0 || key && Object.hasOwn(growth, key))
    .map(({ key, growth: { level, progress, experience } }) => [key, { level, progress, experience }]))
  const rows = JSON.parse(readFileSync(new URL('../public/cities.json', import.meta.url), 'utf8'))
  const position = cityPosition(rows)
  const cities = new Map(rows.map(row => [row[0], row]))
  const resolveCity = cityId => {
    const row = cities.get(cityId)

    return row && { id: cityId, label: row[1] + ', ' + row[2], ...position(row) }
  }
  const socialFields = () => {
    const social = socialSnapshot(regions)

    return Object.keys(social).length > 0 ? { social } : {}
  }
  const save = (changes = []) => {
    const next = changes.length ? { ...data, moves: [...moves.events, ...changes] } : data
    const targets = new Set(changes.filter(({ arrived }) => arrived).map(({ id }) => people[id].move.target.key))

    Object.assign(next, socialFields())
    for (const { key, residents, growth: { level, progress, experience } } of regions) {
      if (residents.length > 0 || targets.has(key)) {
        growth[key] = { level, progress, experience }
      }
    }
    writeFileSync(path + '.tmp', JSON.stringify(next), { mode: 0o600, flush: true })
    renameSync(path + '.tmp', path)
    for (const event of changes) {
      moves.apply(event)
    }
    if (changes.length) {
      data.moves = moves.events
    }
  }
  const tick = () => {
    const now = Date.now()
    const arrivals = moves.arrivals(now)

    if (arrivals.length) {
      save(arrivals)
    }
    if (advanceTrade(trade, regions, now)) {
      data.trade = trade
      save()
    }
    for (const { residents, axis } of regions) {
      advance(residents, 1, localMinutes(axis, now), false, trade.trip, now)
    }
    return spreadDance(regions, now / 1000, true)
  }
  const snapshot = offset => ({
    ...socialFields(),
    ...(data.professions ? { professions: data.professions } : {}),
    ...(data.trade ? { trade } : {}),
    records: records.slice(offset),
    ...(moves.events.length ? { moves: moves.events } : {}),
    total: records.length,
    growth: regions.map(({ growth: { level, progress, experience } }) => ({ level, progress, experience }))
  })
  const importResidents = entries => {
    const tokens = []
    const byName = new Map()
    const invalidEntry = { error: 'Проверьте ник и город' }

    if (Array.isArray(entries) && entries.length > 0) {
      for (const entry of entries) {
        const { name, cityId } = typeof entry === 'string' ? { name: entry } : entry ?? {}
        const city = resolveCity(cityId)

        if (typeof name === 'string' && (cityId === undefined || city?.ancient)) {
          const key = name.trim().replace(/^@/, '').toLowerCase()

          tokens.push(name)
          if (byName.has(key) === false) {
            byName.set(key, city)
          }
        } else {
          return invalidEntry
        }
      }
      const { names, invalid, available } = planArrivals(tokens, records)

      if (invalid.length > 0) {
        return { error: 'Проверьте ники' }
      }
      if (names.length > available) {
        return { error: 'Свободных мест — ' + available }
      }
      if (names.length > 0) {
        for (const name of names) {
          const city = byName.get(name.toLowerCase())
          const entry = city ? { name, city, placementRadius: size } : { name }

          records.push(entry)
          place(entry)
        }
        save()
      }
      return { added: names.length }
    }
    return invalidEntry
  }
  const editProfession = ({ id, name, profession, revision }) => {
    const person = people[id]
    const previous = data.professions
    const choice = { profession, revision: person?.professionRevision + 1 }

    if (Number.isSafeInteger(id) && person && person.name === name && revision === person.professionRevision &&
        sites.some(site => site.profession === profession)) {
      data.professions = { ...previous, [id]: choice }
      try {
        save()
      } catch {
        data.professions = previous
        return 'Не удалось сохранить профессию.'
      }
      assignProfession(person, choice)
      return null
    }
    return 'Проверьте профессию и обновите карточку жителя.'
  }
  const editCity = ({ id, name, cityId, revision }) => {
    const person = people[id]
    const city = resolveCity(cityId)

    if (Number.isSafeInteger(id) && person && person.name === name && city?.ancient) {
      if (person.cityRevision === revision) {
        const { event, error } = planMove(person, city, records.length, trade.trip, Date.now())

        if (error) {
          return error
        }
        try {
          save([event])
        } catch {
          return 'Не удалось сохранить переезд. Повторите попытку.'
        }
        return null
      }
      return 'Город уже изменился. Заново откройте карточку жителя.'
    }
    return 'Проверьте жителя и город'
  }
  const join = ({ name, cityId }) => {
    const { added, error } = importResidents([{ name, cityId }])

    return added === 0 ? 'Этот ник уже заселён' : error ?? null
  }

  if (people.length !== records.length || isDeepStrictEqual(restored, growth) === false) {
    throw new Error('World restoration changed population or settlement progress')
  }
  if (trade.teachers) {
    learnCrafts(regions, trade.teachers)
  }
  return { join, importResidents, editCity, editProfession, save, snapshot, tick }
}
