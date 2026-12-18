import { Vector3 } from 'three'

import { coastalSite } from './coastalSite.js'
import { development } from '../valley/development.js'
import { elevation, legacyWater, relief } from './terrain.js'

export const settlementSpacing = 38
export const originalRadius = 180
export const globeScale = 2
export const size = originalRadius * globeScale
export const plateau = size + 5
export const settlementRadius = ({ water, floor }) => floor + (water ? .44 : .9)

export const directionOf = ([longitude, latitude]) =>
  new Vector3().setFromSphericalCoords(1, (90 - latitude) * Math.PI / 180, longitude * Math.PI / 180)

const initial = [
  ['Долина рассвета', [40.3897, 49.6964], [37.61781, 55.75204]],
  ['Янтарный берег', [123.76, 33.5578], [121.45806, 31.22222]],
  ['Туманные холмы', [-11.981, -20.417], [-46.63611, -23.5475]],
  ['Джакарта', [123.4101, -.0572], [106.84513, -6.21462], 1642911],
  ['Солнечная бухта', [41.4453, -32.6479], [77.23149, 28.65195]]
]
export const createRegion = (name, axis, legacyAxis = axis, coastAngle) => {
  const height = elevation(axis)
  const water = height < 0
  const maritime = legacyWater(legacyAxis)
  const floor = size + relief(height)

  return {
    axis, legacyAxis, maritime, coastAngle, name, defaultName: name, cityNames: new Set(), water, floor, residents: [],
    fictional: false, growth: development(maritime, undefined, legacyAxis.toArray().join(','))
  }
}

// Legacy coordinates preserve membership and trade identity. The modern map determines the building site.
export const projectRegion = (name, legacyAxis, target, neighbors) => {
  const available = point => neighbors.every(({ axis }) => axis.distanceToSquared(point) >= (settlementSpacing / size) ** 2)
  const east = new Vector3(target.z, 0, -target.x).normalize()
  const north = new Vector3().crossVectors(target, east)
  const candidate = new Vector3()

  for (let step = 0; step < 40000; step++) {
    const angle = step * 2.39996
    const offset = Math.sqrt(step) * .009

    candidate.copy(target).multiplyScalar(Math.cos(offset))
      .addScaledVector(east, Math.sin(offset) * Math.cos(angle))
      .addScaledVector(north, Math.sin(offset) * Math.sin(angle))
    if (elevation(candidate) >= 0 && available(candidate)) {
      const { axis, yaw } = coastalSite(candidate, size, available)

      return createRegion(name, axis, legacyAxis, yaw)
    }
  }
  throw new Error('Нет места для поселения ' + name)
}

export const regions = []

for (const [name, coordinates, modern, cityId] of initial) {
  const region = projectRegion(name, directionOf(coordinates), directionOf(modern), regions)

  region.defaultCityId = cityId
  region.fictional = cityId === undefined
  regions.push(region)
}

export const surface = direction => {
  const natural = size + relief(elevation(direction))
  let weightedHeight = 0
  let weight = 0

  for (const region of regions) {
    const gap = direction.distanceToSquared(region.axis) * size * size

    if (gap < 23 ** 2) {
      const t = Math.min(1, (23 - Math.sqrt(gap)) / 8)
      const influence = t * t * (3 - 2 * t)

      weightedHeight += region.floor * influence
      weight += influence
    }
  }
  return (weightedHeight + natural * Math.max(0, 1 - weight)) / Math.max(1, weight)
}
