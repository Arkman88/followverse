import { Vector3 } from 'three'

import { development } from '../valley/development.js'
import { elevation, relief } from './terrain.js'

export const originalRadius = 180
export const globeScale = 2
export const size = originalRadius * globeScale
export const plateau = size + 5
export const settlementRadius = ({ water, floor }) => floor + (water ? .44 : .9)

export const directionOf = ([longitude, latitude]) =>
  new Vector3().setFromSphericalCoords(1, (90 - latitude) * Math.PI / 180, longitude * Math.PI / 180)

const initial = [
  ['Долина рассвета', [40.3897, 49.6964]],
  ['Янтарный берег', [123.76, 33.5578]],
  ['Туманные холмы', [-11.981, -20.417]],
  ['Плавучая Джакарта', [123.4101, -.0572]],
  ['Солнечная бухта', [41.4453, -32.6479]]
]
export const createRegion = (name, axis) => {
  const height = elevation(axis)
  const water = height < 0
  const floor = size + relief(height)

  return {
    axis, name, defaultName: name, cityNames: new Set(), water, floor, residents: [],
    growth: development(water, undefined, axis.toArray().join(','))
  }
}

export const regions = initial.map(([name, coordinates]) => {
  const axis = directionOf(coordinates)

  return createRegion(name, axis)
})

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
