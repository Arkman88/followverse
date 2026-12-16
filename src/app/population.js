import { socialSnapshot } from '../valley/socialSnapshot.js'
import { regions, size } from '../world/regions.js'
import { planMove } from '../relocation/planMove.js'
import { createPopulation } from './createPopulation.js'
import { shared, snapshot } from './sharedWorld.js'

const socialKey = 'newearth.social.v1'
const savedSocial = shared ? snapshot?.social : JSON.parse(localStorage.getItem(socialKey) ?? '{}')
const peopleKey = 'newearth.people.v2'
const progressKey = 'newearth.development.v2'
const savedGrowth = snapshot?.growth ?? JSON.parse(localStorage.getItem(progressKey) ?? '{}')
const records = snapshot?.records ?? JSON.parse(localStorage.getItem(peopleKey) ?? '[]')
const movesKey = 'newearth.moves.v1'
const events = shared ? snapshot.moves : JSON.parse(localStorage.getItem(movesKey) ?? '[]')

export const { people, place, moves, replay } = createPopulation(records, savedGrowth, savedSocial, events)

export const settle = (name, city) => {
  const record = city ? { name, city, placementRadius: size } : { name, city }

  localStorage.setItem(peopleKey, JSON.stringify([...records, record]))
  records.push(record)
  return place(record)
}

export const settleMany = (names, showArrival, cities) => {
  const entries = names.map(name => {
    const city = cities.get(name)

    return city ? { name, city, placementRadius: size } : { name }
  })

  localStorage.setItem(peopleKey, JSON.stringify([...records, ...entries]))
  records.push(...entries)
  for (const entry of entries) {
    showArrival(place(entry))
  }
  return entries.length
}

export const saveLocalMoves = changes => {
  const current = localStorage.getItem(peopleKey) ?? '[]'
  const saved = localStorage.getItem(movesKey) ?? '[]'
  const next = JSON.stringify([...moves.events, ...changes])
  const alreadySaved = changes.every(({ arrived }) => arrived) && saved === next

  if ((alreadySaved || saved === JSON.stringify(moves.events)) && current === JSON.stringify(records)) {
    if (alreadySaved === false) {
      localStorage.setItem(movesKey, next)
    }
    for (const change of changes) {
      moves.apply(change)
    }
  } else {
    throw new Error('Мир изменился в другой вкладке. Обновите страницу.')
  }
}

export const editLocalCity = (person, city, revision, trip) => {
  const { event, error } = planMove(person, city, records.length, trip, Date.now())

  if (person.cityRevision === revision && event) {
    saveLocalMoves([event])
  } else {
    throw new Error(error ?? 'Город изменился. Откройте карточку заново.')
  }
}

export const saveDevelopment = () => {
  const changed = shared ? [] : regions.filter(({ growth }) => growth.dirty)

  if (shared === false && regions.some(region => region.socialDirty)) {
    localStorage.setItem(socialKey, JSON.stringify(socialSnapshot(regions)))
    for (const region of regions) {
      region.socialDirty = false
    }
  }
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
