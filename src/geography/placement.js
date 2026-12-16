import { Vector3 } from 'three'

import { createRegion, directionOf, size } from '../world/regions.js'
import { elevation } from '../world/terrain.js'

export const placement = (regions, city, placementRadius = size) => {
  if (city) {
    const spacing = 38 / placementRadius
    const existing = regions.find(region => region.destinations?.has(city.id) || region.residents.some(person => person.placementCityId === city.id))
    const axis = directionOf(city.ancient)
    const water = elevation(axis) < 0
    const nearest = regions.filter(region => region.water === water)
      .sort((a, b) => a.axis.distanceToSquared(axis) - b.axis.distanceToSquared(axis))[0]
    const available = point => regions.every(region => region.axis.distanceTo(point) >= spacing)

    if (existing) {
      return existing
    }
    if (nearest && nearest.axis.distanceTo(axis) < spacing) {
      return nearest
    }
    if (available(axis)) {
      return createRegion(city.label, axis)
    }
    // Nearby land and sea settlements must remain distinct at the toy globe scale.
    const candidate = new Vector3()
    const east = new Vector3(axis.z, 0, -axis.x).normalize()
    const north = new Vector3().crossVectors(axis, east)

    for (let step = 1; step <= 2500; step++) {
      const angle = step * 2.39996
      const offset = Math.sqrt(step) * .008

      candidate.copy(axis).addScaledVector(east, offset * Math.cos(angle))
        .addScaledVector(north, offset * Math.sin(angle)).normalize()
      if (available(candidate) && (elevation(candidate) < 0) === water) {
        return createRegion(city.label, candidate)
      }
    }
    return nearest
  }
  return regions.find(({ residents }) => residents.length === 1) ??
    regions.reduce((a, b) => a.residents.length <= b.residents.length ? a : b)
}
