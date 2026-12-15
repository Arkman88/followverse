import { MathUtils, Vector3 } from 'three'

const point = (lon, lat) => new Vector3().setFromSphericalCoords(
  1, MathUtils.degToRad(90 - lat), MathUtils.degToRad(lon)
)

const estimate = (references, target) => {
  const nearest = []
  const sum = new Vector3()
  const count = 3

  // Chord distance preserves the ordering of great-circle distances.
  for (const { modern, ancient } of references) {
    const squared = modern.distanceToSquared(target)

    if (nearest.length < count || squared < nearest[count - 1].squared) {
      nearest.push({ squared, ancient })
      nearest.sort((a, b) => a.squared - b.squared)
      if (nearest.length > count) {
        nearest.pop()
      }
    }
  }
  if (nearest.length > 0) {
    for (const { squared, ancient } of nearest) {
      const [lon, lat] = ancient
      const angle = 2 * Math.asin(Math.min(1, Math.sqrt(squared) / 2))

      if (angle === 0) {
        return ancient
      }
      sum.addScaledVector(point(lon, lat), 1 / angle)
    }
    if (sum.lengthSq() > 1e-16) {
      const lon = MathUtils.radToDeg(Math.atan2(sum.x, sum.z))
      const lat = MathUtils.radToDeg(Math.atan2(sum.y, Math.hypot(sum.x, sum.z)))

      return [Number(lon.toFixed(4)), Number(lat.toFixed(4))]
    }
    return nearest[0].ancient
  }
  return null
}

export const cityPosition = rows => {
  const estimates = new Map()
  let references

  return ([id, , , lat, lon, ancient]) => {
    if (ancient) {
      return { ancient }
    }
    if (estimates.has(id) === false) {
      references ??= rows.filter(row => row[5]).map(([, , , latitude, longitude, coordinates]) => ({
        modern: point(longitude, latitude), ancient: coordinates
      }))
      estimates.set(id, estimate(references, point(lon, lat)))
    }
    return { ancient: estimates.get(id), estimated: true }
  }
}
