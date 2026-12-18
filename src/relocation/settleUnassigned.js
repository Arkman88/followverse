import majorCities from '../geography/majorCities.json' with { type: 'json' }
import { planMove } from './planMove.js'

// Work from the replayed population. Original records never change, even after arrival.
export const settleUnassigned = people => {
  const pending = new Set(people.filter(({ city, move, region }) =>
    city == null && move === undefined && region.cityNames.size === 0 && region.defaultCityId === undefined))
  let waitingFor

  return (trip, now) => {
    const changes = []

    if (pending.size && (waitingFor === undefined || waitingFor !== trip)) {
      const cities = new Map()
      const counts = new Map()
      let destinations

      for (const person of people) {
        const city = person.move?.event.city ?? person.city

        if (city?.ancient) {
          cities.set(city.id, city)
          counts.set(city.id, (counts.get(city.id) ?? 0) + 1)
        }
      }
      destinations = cities.size ? [...cities.values()] : majorCities

      for (const person of pending) {
        if (person.city || person.move || person.region.cityNames.size > 0) {
          pending.delete(person)
        } else if (trip?.id === person.id || trip?.host === person.id) {
          waitingFor = trip
        } else {
          const city = destinations.reduce((a, b) => (counts.get(a.id) ?? 0) <= (counts.get(b.id) ?? 0) ? a : b)
          const { event } = planMove(person, city, people.length, trip, now)

          changes.push(event)
          counts.set(city.id, (counts.get(city.id) ?? 0) + 1)
          pending.delete(person)
        }
      }
    }
    return changes
  }
}
