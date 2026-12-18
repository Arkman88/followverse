import { placement } from '../src/geography/placement.js'
import { regions, size } from '../src/world/regions.js'

// Verified against the journal immediately before the 18 December assignment.
// Only the first automatic revision may be corrected. Later choices always win.
const homes = [
  [524901, [2, 45, 54]],
  [1642911, [17, 18, 23, 30, 39, 48, 57, 68]],
  [1508291, [32, 41, 50, 59]],
  [611717, [7, 33, 42, 51]],
  [1526384, [14, 34, 52]],
  [1512569, [15, 35, 44, 53]],
  [3204509, [72, 74, 77, 79, 85]],
  [551847, [73, 75, 78, 82, 86]]
]
const batch = 1797587662857

export const restoreCityResidents = (people, records, events, resolveCity) => {
  const pending = new Map()
  const departures = new Set(events.filter(event => event.start === batch && event.offset === 88 &&
    event.revision === 1).map(event => event.id))

  for (const [cityId, ids] of homes) {
    for (const id of ids) {
      const person = people[id]
      const record = records[id]

      if (departures.has(id) && person.cityRevision === 1 && record.city == null && record.cityEdit == null) {
        const city = resolveCity(cityId)
        const home = placement(regions, city, size)

        if (person.previousRegions?.has(home)) {
          pending.set(person, city)
        }
      }
    }
  }

  return (trip, now) => {
    const changes = []
    const offset = people.length

    for (const [person, city] of pending) {
      const { id, cityRevision, move } = person

      if (cityRevision > 1) {
        pending.delete(person)
      } else if (move === undefined && trip?.id !== id && trip?.host !== id) {
        // Commit both sides together so no client has to wait for a second journey.
        const revision = cityRevision + 1

        changes.push({ id, offset, revision, city, placementRadius: size, start: now - 1, end: now, pauses: [] },
          { id, offset, revision, arrived: true })
      }
    }
    return changes
  }
}
