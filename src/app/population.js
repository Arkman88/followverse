import { advanceConstructionEpoch } from '../valley/advanceConstructionEpoch.js'
import { growthSnapshot } from '../valley/growthSnapshot.js'
import { placement } from '../geography/placement.js'
import { arrivalRecord } from '../geography/arrivalRecord.js'
import { assignProfession } from '../valley/assignProfession.js'
import { sites } from '../valley/layout.js'
import { socialSnapshot } from '../valley/socialSnapshot.js'
import { regions } from '../world/regions.js'
import { planMove } from '../relocation/planMove.js'
import { createPopulation } from './createPopulation.js'
import { shared, snapshot } from './sharedWorld.js'

const socialKey = 'newearth.social.v1'
// Shared history is applied after replay, on both initial load and subsequent polls.
const savedSocial = shared ? undefined : JSON.parse(localStorage.getItem(socialKey) ?? '{}')
const peopleKey = 'newearth.people.v2'
const progressKey = 'newearth.development.v2'
const { constructionEpochMs, ...savedGrowth } = shared ? {} : JSON.parse(localStorage.getItem(progressKey) ?? '{}')
const localConstruction = { growth: savedGrowth, constructionEpochMs }
const records = snapshot?.records ?? JSON.parse(localStorage.getItem(peopleKey) ?? '[]')
const movesKey = 'newearth.moves.v1'
const events = shared ? snapshot.moves : JSON.parse(localStorage.getItem(movesKey) ?? '[]')

const professionsKey = 'newearth.professions.v1'
const professions = shared ? snapshot.professions : JSON.parse(localStorage.getItem(professionsKey) ?? '{}')

export const { people, place, moves, replay } = createPopulation(records, snapshot?.growth ?? savedGrowth, savedSocial, events, professions)

export const editLocalProfession = ({ id, name, profession, revision }) => {
  const person = people[id]
  const current = JSON.parse(localStorage.getItem(professionsKey) ?? '{}')

  if (person && person.name === name && person.professionRevision === revision &&
      (current[id]?.revision ?? 0) === revision && sites.some(site => site.profession === profession) &&
      localStorage.getItem(peopleKey) === JSON.stringify(records)) {
    const choice = { profession, revision: revision + 1 }

    current[id] = choice
    localStorage.setItem(professionsKey, JSON.stringify(current))
    assignProfession(person, choice)
  } else {
    throw new Error('Мир изменился. Обновите страницу.')
  }
}

export const settle = (name, city) => {
  const record = arrivalRecord(name, city, records.length)

  localStorage.setItem(peopleKey, JSON.stringify([...records, record]))
  records.push(record)
  return place(record)
}

export const settleMany = (names, showArrival, cities) => {
  // Preview the same placements as the server without changing the world before storage succeeds.
  const preview = regions.map(({ axis, legacyAxis, maritime, residents, destinations, incoming }) => ({
    axis, legacyAxis, maritime, residents: residents.slice(), destinations, incoming
  }))
  const entries = names.map((name, index) => {
    const entry = arrivalRecord(name, cities.get(name), records.length + index, preview)
    const { city, placementRadius } = entry
    const target = placement(preview, city, placementRadius)

    if (preview.includes(target) === false) {
      preview.push(target)
    }
    target.residents.push({ city, placementCityId: city.id })
    return entry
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

const persistConstruction = changed => {
  for (const { key, growth } of changed) {
    savedGrowth[key] = growthSnapshot(growth)
  }
  localStorage.setItem(progressKey, JSON.stringify({ ...savedGrowth, constructionEpochMs: localConstruction.constructionEpochMs }))
  for (const { growth } of changed) {
    growth.dirty = false
  }
}

export const updateLocalConstruction = nowMs => {
  if (advanceConstructionEpoch(localConstruction, regions, nowMs)) {
    persistConstruction(regions.filter(region => region.key))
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
    persistConstruction(changed)
  }
}
