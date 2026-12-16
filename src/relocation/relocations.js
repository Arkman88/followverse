import { placement } from '../geography/placement.js'
import { updateSettlementName } from '../geography/updateSettlementName.js'
import { regions } from '../world/regions.js'
import { moveResident } from './moveResident.js'
import { refreshSettlement } from './refreshSettlement.js'

export const relocations = (people, prepare) => {
  const active = new Map()
  const events = []
  const apply = event => {
    const { id, offset, city, revision, placementRadius, start } = event
    const person = people[id]
    const { region, move } = person
    const { residents } = region

    if (offset !== people.length) {
      throw new Error('Invalid relocation order')
    }
    if (city && revision === person.cityRevision + 1 && move === undefined) {
      const target = placement(regions, city, placementRadius)

      if (target === region && start === undefined) {
        person.city = city
        person.placementCityId = city.id
        refreshSettlement(region)
      } else if (target !== region && Number.isSafeInteger(start) && residents.includes(person)) {
        const former = region.former ??= new Map()
        const destinations = target.destinations ??= new Set()
        const incoming = target.incoming ??= new Map()
        const previous = person.previousRegions ??= new Set()

        prepare(target)
        destinations.add(city.id)
        incoming.set(id, city)
        updateSettlementName(target, city)
        former.set(id, person)
        previous.add(region)
        residents.splice(residents.indexOf(person), 1)
        if (person.encounter) {
          const partner = people[person.encounter.partner]

          if (partner?.encounter?.partner === id) {
            partner.encounter = null
          }
          person.encounter = null
        }
        person.contacts.clear()
        person.pendingGifts.clear()
        person.move = { event, target }
        active.set(id, person)
        refreshSettlement(region)
      } else {
        throw new Error('Invalid relocation destination')
      }
      person.cityRevision = revision
    } else if (move && event.arrived === true && move.event.revision === revision) {
      move.target.incoming.delete(id)
      moveResident(person, move.target, move.event.city)
      active.delete(id)
    } else {
      throw new Error('Invalid relocation revision')
    }
    events.push(event)
  }
  const arrivals = now => {
    const due = []

    for (const { id, move: { event: { end, revision } } } of active.values()) {
      if (now >= end) {
        due.push({ id, revision, offset: people.length, arrived: true })
      }
    }
    return due
  }

  return { events, active, apply, arrivals }
}
