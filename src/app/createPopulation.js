import { assignProfession } from '../valley/assignProfession.js'
import { relocations } from '../relocation/relocations.js'
import { updateSettlementName } from '../geography/updateSettlementName.js'
import { placement } from '../geography/placement.js'
import { development } from '../valley/development.js'
import { huts, originalSites, sites } from '../valley/layout.js'
import { socialMemory } from '../valley/socialMemory.js'
import { addResident } from '../valley/life.js'
import { originalRadius, regions } from '../world/regions.js'

export const createPopulation = (records, savedGrowth, social = {}, events = [], professions = {}) => {
  const people = []
  const prepared = new Set()
  const prepare = region => {
    const { cityNames } = region

    if (prepared.has(region) === false) {
      if (regions.includes(region) === false) {
        regions.push(region)
      }
      prepared.add(region)
      socialMemory(region)
      cityNames.clear()
      region.name = region.defaultName
      region.key = region.legacyAxis.toArray().join(',')
      region.growth = development(region.water, savedGrowth[region.key], region.key)
    }
  }
  const moves = relocations(people, prepare)
  // Replay each arrival on the globe that was in use when it was recorded.
  const place = ({ name, city, cityEdit, initialProfession, placementRadius = originalRadius }) => {
    const region = placement(regions, city, placementRadius)
    const site = initialProfession ? sites.find(item => item.profession === initialProfession) : originalSites[people.length % originalSites.length]
    const person = addResident(people, name, region.water, site)
    const current = cityEdit?.city ?? city

    prepare(region)
    if (current) {
      updateSettlementName(region, current)
    }
    if (region.water) {
      person.home = huts[Math.floor(region.residents.length / 4) % huts.length]
    }
    person.region = region
    person.placementCityId = city?.id
    person.city = current
    person.cityRevision = cityEdit?.revision ?? 0
    region.residents.push(person)
    return person
  }

  // Replay moves between the original arrivals, including residents without a city.
  const replay = (entries, changes, onArrival, onMove) => {
    let index = 0

    for (const change of changes) {
      while (people.length < change.offset && index < entries.length) {
        const person = place(entries[index++])

        onArrival?.(person)
      }
      moves.apply(change)
      onMove?.(people[change.id])
    }
    while (index < entries.length) {
      const person = place(entries[index++])

      onArrival?.(person)
    }
  }

  replay(records, events)
  for (const [id, choice] of Object.entries(professions)) {
    assignProfession(people[id], choice)
  }

  for (const [key, memory] of Object.entries(social)) {
    const region = regions.find(item => item.key === key && prepared.has(item))

    if (region) {
      socialMemory(region, memory)
    } else {
      throw new Error('Unknown settlement in social history')
    }
  }
  return { people, place, moves, replay }
}
