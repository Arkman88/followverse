import { originalSites, sites } from '../valley/layout.js'
import { regions, size } from '../world/regions.js'
import { arrivalCity } from './arrivalCity.js'

// Draw only for a new arrival. Replaying a saved world must never choose a city.
export const arrivalRecord = (name, city, id, settlements = regions) => {
  const slot = id % sites.length
  const record = {
    name,
    city: city ?? arrivalCity(settlements),
    placementRadius: size
  }

  if (slot >= originalSites.length) {
    record.initialProfession = sites[slot].profession
  }
  return record
}
