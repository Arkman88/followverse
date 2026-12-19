import { planet } from '../world/planet.js'

export const pickTarget = (ray, settlements, route, traveler, moves = [], visitor = null) => {
  const distance = traveler ? route.intersect(ray) : undefined
  let nearest = distance ?? Infinity
  let target = distance !== undefined ? { resident: traveler } : null

  if (visitor && visitor.distance < nearest) {
    nearest = visitor.distance
    target = visitor
  }

  for (const [resident, journey] of moves) {
    const hit = journey.intersect(ray)

    if (hit < nearest) {
      nearest = hit
      target = { resident }
    }
  }
  for (const settlement of settlements) {
    const { marker, villagers, residents } = settlement

    if (marker.visible) {
      const [pin] = ray.intersectObject(marker)

      if (pin && pin.distance < nearest) {
        nearest = pin.distance
        target = { settlement }
      }
    }
    if (villagers.mesh.parent.visible) {
      const { targets, ownerIndex } = villagers
      const [hit] = ray.intersectObjects(targets)

      if (hit && hit.distance < nearest) {
        const index = ownerIndex(hit)

        nearest = hit.distance
        target = { resident: residents[index] }
      }
    }
  }
  if (target) {
    const [land] = ray.intersectObject(planet)

    if (land === undefined || nearest < land.distance) {
      return target
    }
  }
  return null
}
