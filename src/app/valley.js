import { visibleSettlement } from '../world/visibleSettlement.js'
import { ConeGeometry, Group, MathUtils, Mesh, MeshBasicMaterial, SphereGeometry } from 'three'

import { housing } from '../valley/housing.js'
import { crowd } from '../valley/crowd.js'
import { ground } from '../valley/ground.js'
import { scenery } from '../valley/scenery.js'
import { landscape } from '../valley/landscape.js'
import { workplaces } from '../valley/workplaces.js'
import { globeScale } from '../world/regions.js'

const beacon = new SphereGeometry(4, 16, 10)
const gold = new MeshBasicMaterial({ color: 0xffe477 })
const cone = new ConeGeometry(3, 8, 12)

export const createValley = (region, progress = 1) => {
  const { axis, residents, growth } = region
  const root = new Group()
  const details = new Group()
  const marker = new Mesh(beacon, gold)
  const pin = new Mesh(cone, gold)
  const palette = landscape(axis, region.coastAngle)
  const terrain = { ...palette, ...ground(region, palette) }
  const villagers = crowd(details, terrain, growth.accent, terrain.walkHeight)
  const projects = workplaces(details, { growth, residents, water: region.maritime }, terrain.level)
  const homes = housing(details, region, progress, terrain.coastal, terrain.level)
  const wind = scenery(details, terrain, region)
  let present = residents
  let lastAway = false
  let lastTraveler
  let lastCount = 0
  let nextConstruction = 0
  let lastVersion
  const update = (cameraPosition, time, traveler, stock, fraction = progress, away = false) => {
    const distance = root.position.distanceTo(cameraPosition)
    const scale = MathUtils.smoothstep(distance, 110, 340) +
      (globeScale - 1) * MathUtils.smoothstep(distance, 340, 340 * globeScale)

    root.visible = visibleSettlement(region)
    marker.visible = root.visible && scale > 0
    marker.scale.setScalar(scale)
    marker.position.y = 10 * scale
    details.visible = root.visible && distance < 130
    if (details.visible) {
      if (time >= nextConstruction || lastCount !== residents.length) {
        let deliveries = 0

        for (const person of residents) {
          deliveries += person.deliveries
        }
        homes.upgrade(fraction)
        homes.construct(deliveries)
        projects(fraction)
        nextConstruction = time + 1
      }
      if (away !== lastAway || lastTraveler !== traveler || lastCount !== residents.length || lastVersion !== region.membershipVersion) {
        lastVersion = region.membershipVersion
        lastTraveler = traveler
        lastCount = residents.length
        lastAway = away
        present = away ? [] : traveler?.region === region ? residents.filter(person => person !== traveler) : residents
      }
      villagers.draw(present, time, stock, fraction)
      wind(time, residents[0]?.minutes)
    }
  }

  region.hasPier = terrain.coastal
  root.position.copy(terrain.center)
  root.quaternion.copy(terrain.rotation)
  pin.position.y = -6
  pin.rotation.z = Math.PI
  marker.add(pin)
  root.add(marker, details)
  details.scale.setScalar(terrain.scale)
  details.position.set(terrain.offsetX, 0, terrain.offsetZ)
  return {
    root, details, marker, villagers, update, region, axis, terrain,
    get residents() {
      return present
    },
    get name() {
      return region.name
    }
  }
}
