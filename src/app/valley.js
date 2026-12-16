import { ConeGeometry, Group, MathUtils, Mesh, MeshBasicMaterial, SphereGeometry, Vector3 } from 'three'

import { building } from '../valley/building.js'
import { crowd } from '../valley/crowd.js'
import { ground } from '../valley/ground.js'
import { scenery } from '../valley/scenery.js'
import { raft } from '../valley/raft.js'
import { landscape } from '../valley/landscape.js'
import { workplaces } from '../valley/workplaces.js'
import { globeScale, settlementRadius } from '../world/regions.js'

const up = new Vector3(0, 1, 0)
const beacon = new SphereGeometry(4, 16, 10)
const gold = new MeshBasicMaterial({ color: 0xffe477 })
const cone = new ConeGeometry(3, 8, 12)

export const createValley = region => {
  const { axis, residents, water, floor, growth } = region
  const root = new Group()
  const details = new Group()
  const marker = new Mesh(beacon, gold)
  const pin = new Mesh(cone, gold)
  const terrain = landscape(axis)
  const villagers = crowd(details, terrain, growth.accent)
  const projects = workplaces(details, { growth, residents, water })
  const build = water ? null : building(details)
  const wind = water ? raft(details, residents, growth) : scenery(details, terrain, region)
  const hearth = growth.plan.findIndex(({ model }) => model === 'hearth')
  let land
  let present = residents
  let lastTraveler
  let lastCount = 0
  let lastVersion
  const update = (cameraPosition, time, traveler, stock) => {
    const distance = root.position.distanceTo(cameraPosition)
    const scale = MathUtils.smoothstep(distance, 110, 340) +
      (globeScale - 1) * MathUtils.smoothstep(distance, 340, 340 * globeScale)
    let deliveries = 0

    marker.visible = scale > 0
    marker.scale.setScalar(scale)
    marker.position.y = 10 * scale
    details.visible = distance < 130
    if (details.visible) {
      for (const person of residents) {
        deliveries += person.deliveries
      }
      build?.(deliveries)
      projects()
      if (lastTraveler !== traveler || lastCount !== residents.length || lastVersion !== region.membershipVersion) {
        lastVersion = region.membershipVersion
        lastTraveler = traveler
        lastCount = residents.length
        present = traveler?.region === region ? residents.filter(person => person !== traveler) : residents
      }
      villagers.draw(present, time, stock)
      wind(time, hearth >= 0 && growth.level > hearth ? growth.plan[hearth] : undefined, residents[0]?.minutes)
    }
  }

  root.position.copy(axis).multiplyScalar(settlementRadius({ water, floor }))
  root.quaternion.setFromUnitVectors(up, axis)
  pin.position.y = -6
  pin.rotation.z = Math.PI
  marker.add(pin)
  root.add(marker, details)
  if (water === false) {
    root.rotateY(terrain.yaw ?? 0)
    land = ground(details, root, terrain)
  }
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
