import { originalSites, sites } from '../valley/layout.js'
import { size } from '../world/regions.js'
import majorCities from './majorCities.json' with { type: 'json' }

// Draw only for a new arrival. Replaying a saved world must never choose a city.
export const arrivalRecord = (name, city, id) => {
  const slot = id % sites.length
  const record = {
    name,
    city: city ?? majorCities[Math.floor(Math.random() * majorCities.length)],
    placementRadius: size
  }

  if (slot >= originalSites.length) {
    record.initialProfession = sites[slot].profession
  }
  return record
}
