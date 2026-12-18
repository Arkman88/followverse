import { visibleSettlement } from '../world/visibleSettlement.js'
import { ConeGeometry, Group, MathUtils, Mesh, MeshBasicMaterial, SphereGeometry, Vector3 } from 'three'

import { housing } from '../valley/housing.js'
import { crowd } from '../valley/crowd.js'
import { ground } from '../valley/ground.js'
import { scenery } from '../valley/scenery.js'
import { landscape } from '../valley/landscape.js'
import { workplaces } from '../valley/workplaces.js'
import { globeScale, settlementRadius } from '../world/regions.js'

const up = new Vector3(0, 1, 0)
const beacon = new SphereGeometry(4, 16, 10)
const gold = new MeshBasicMaterial({ color: 0xffe477 })
const cone = new ConeGeometry(3, 8, 12)

export const createValley = (region, progress = 1) => {
  const { axis, residents, water, floor, growth } = region
  const root = new Group()
  const details = new Group()
  const marker = new Mesh(beacon, gold)
  const pin = new Mesh(cone, gold)
  const terrain = landscape(axis, region.coastAngle)
  const villagers = crowd(details, terrain, growth.accent)
  const projects = workplaces(details, { growth, residents, water: region.maritime })
  const homes = housing(details, region, progress, terrain.coastal)
  const wind = scenery(details, terrain, region)
  let land
  let present = residents
  let lastTraveler
  let lastCount = 0
  let nextConstruction = 0
  let lastVersion
  const update = (cameraPosition, time, traveler, stock, fraction = progress) => {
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
      if (lastTraveler !== traveler || lastCount !== residents.length || lastVersion !== region.membershipVersion) {
        lastVersion = region.membershipVersion
        lastTraveler = traveler
        lastCount = residents.length
        present = traveler?.region === region ? residents.filter(person => person !== traveler) : residents
      }
      villagers.draw(present, time, stock, fraction)
      wind(time, residents[0]?.minutes)
    }
  }

  root.position.copy(axis).multiplyScalar(settlementRadius({ water, floor }))
  root.quaternion.setFromUnitVectors(up, axis)
  pin.position.y = -6
  pin.rotation.z = Math.PI
  marker.add(pin)
  root.add(marker, details)
  root.rotateY(terrain.yaw ?? 0)
  land = ground(details, root, terrain)
  return {
    root, details, marker, villagers, update, region, axis, land, terrain,
    get residents() {
      return present
    },
    get name() {
      return region.name
    }
  }
}
