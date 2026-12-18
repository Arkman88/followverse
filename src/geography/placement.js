import { Vector3 } from 'three'

import { cityCoordinates } from './cityCoordinates.js'
import { directionOf, projectRegion, settlementSpacing, size } from '../world/regions.js'
import { legacyWater } from '../world/terrain.js'

export const placement = (regions, city, placementRadius = size) => {
  if (city) {
    const spacing = settlementSpacing / placementRadius
    const existing = regions.find(region => region.destinations?.has(city.id) || region.residents.some(person => person.placementCityId === city.id))
    const axis = directionOf(city.ancient)
    const target = directionOf(cityCoordinates(city))
    const water = legacyWater(axis)
    const nearest = regions.filter(region => region.maritime === water)
      .sort((a, b) => a.legacyAxis.distanceToSquared(axis) - b.legacyAxis.distanceToSquared(axis))[0]
    const available = point => regions.every(region => region.legacyAxis.distanceTo(point) >= spacing)

    if (existing) {
      return existing
    }
    if (nearest && nearest.legacyAxis.distanceTo(axis) < spacing) {
      return nearest
    }
    if (available(axis)) {
      return projectRegion(city.label, axis, target, regions)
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
      if (available(candidate) && legacyWater(candidate) === water) {
        return projectRegion(city.label, candidate, target, regions)
      }
    }
    return nearest
  }
  return regions.find(({ residents }) => residents.length === 1) ??
    regions.reduce((a, b) => a.residents.length <= b.residents.length ? a : b)
}
