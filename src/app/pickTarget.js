import { planet } from '../world/planet.js'

export const pickTarget = (ray, settlements) => {
  let nearest = Infinity
  let target = null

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
      const [hit] = ray.intersectObject(villagers.mesh)

      if (hit && hit.distance < nearest) {
        nearest = hit.distance
        target = { resident: residents[Math.floor(hit.instanceId / villagers.parts)] }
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
