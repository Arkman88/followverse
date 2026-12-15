import { fire, pier, sites } from './layout.js'

export const walkTo = (person, map, step, night, place) => {
  const { destination, phase, id, path } = person
  let remaining = step

  if (person.target !== destination) {
    const nearCenter = destination === fire || destination === sites[2]
    const spread = night ? 1.97 : nearCenter ? 1.6 + id % 7 * .24 : .45 + id % 5 * .27
    const fishing = destination === sites[0] && person.water === false
    const goalX = fishing ? pier.bank + .35 * Math.cos(phase) : destination.x + Math.cos(phase) * spread
    const goalZ = destination.z + Math.sin(phase) * (fishing ? pier.length / 4 : spread)
    const { trail } = map
    const fromFire = fishing && (person.x - fire.x) ** 2 + (person.z - fire.z) ** 2 <= 3.2 ** 2

    if (fromFire && trail.length > 1) {
      const [entry] = trail
      const exit = trail.at(-1)

      map.route(person.x, person.z, entry.x, entry.z, path, place)
      path.pop()
      path.push(...trail)
      path.pop()
      map.route(exit.x, exit.z, goalX, goalZ, path, place, true)
    } else {
      map.route(person.x, person.z, goalX, goalZ, path, place)
    }
    person.target = destination
    person.waypoint = 0
  }
  while (person.waypoint < path.length) {
    const { x, z } = path[person.waypoint]
    const dx = x - person.x
    const dz = z - person.z
    const distance = Math.hypot(dx, dz)

    if (place || distance <= remaining) {
      person.x = x
      person.z = z
      person.waypoint++
      remaining -= distance
    } else {
      person.angle = Math.atan2(dx, dz)
      person.x += dx * remaining / distance
      person.z += dz * remaining / distance
      return false
    }
  }
  person.target = null
  return true
}
