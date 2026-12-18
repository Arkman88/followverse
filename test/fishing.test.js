import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Vector3 } from 'three'

import { createValley } from '../src/app/valley.js'
import { huts, pier, plots, sites } from '../src/valley/layout.js'
import { addResident, advance } from '../src/valley/life.js'
import { walkMap } from '../src/valley/walkMap.js'
import { createRegion, directionOf, regions } from '../src/world/regions.js'
import { metersAt } from '../src/world/terrain.js'

test('На суше рыбак обслуживает сети без искусственной реки и продолжает доставки', () => {
  const region = createRegion('Суша', regions[0].axis)
  const { details, terrain } = createValley(region)
  const person = addResident(region.residents, 'Олег')

  person.region = region
  assert.equal(terrain.coastal, false)
  assert.equal(terrain.dockStart, undefined)
  assert.equal(details.children.some(child => child.geometry?.type === 'PlaneGeometry'), false)
  advance(region.residents, 100, 600)
  assert.equal(person.activity, 'Чинит рыболовные сети')
  for (let i = 0; i < 30; i++) {
    advance(region.residents, 100, 600)
  }
  assert.ok(region.growth.trades.fisher > 0)
})

test('Причал доходит до реальной воды у острова, узкого залива и дальнего берега', () => {
  for (const coordinates of [[9, 40], [137, -30], [39.5, 34]]) {
    const region = createRegion('Побережье', directionOf(coordinates))
    const { details, terrain, root } = createValley(region)
    const { dockStart, level } = terrain
    const offshore = details.localToWorld(new Vector3(dockStart, level(dockStart, pier.z), pier.z))

    assert.ok(terrain.coastal)
    assert.ok(metersAt(offshore.normalize()) < 0)
    assert.ok(root.position.clone().normalize().distanceTo(region.axis) < 1e-10)
    assert.equal(terrain.walkHeight(pier.bank, pier.z), terrain.deck)
    assert.equal(details.children.some(child => child.geometry?.type === 'PlaneGeometry'), false)
  }
})

test('После застройки рыбак проходит все повороты новой тропы и смотрит на воду', () => {
  const region = createRegion('Берег', directionOf([9, 40]))
  const { residents, growth } = region
  const person = addResident(residents, 'Олег')
  const before = walkMap(residents, region, false)

  growth.level = growth.plan.length
  person.region = region
  person.x = 1.5
  person.z = 1
  advance(residents, .1, 600)
  assert.notDeepEqual(person.map.trail, before.trail)
  for (const point of person.map.trail) {
    assert.ok(person.path.includes(point))
    assert.ok(person.map.canStand(point.x, point.z))
  }
  for (let i = 0; i < 500 && person.wait === 0; i++) {
    advance(residents, .1, 600)
  }
  assert.equal(person.activity, sites[0].activity)
  assert.ok(Math.abs(person.x - pier.bank) <= .5)
  assert.equal(person.angle, -Math.PI / 2)
})

test('Прибрежные кварталы помещаются на суше, включая узкий берег Джакарты', () => {
  for (const region of [regions[1], regions[2], regions[3]]) {
    const { details, terrain } = createValley(region)
    const { level } = terrain

    assert.equal(terrain.yaw, region.coastAngle)
    assert.ok(terrain.coastal)
    for (const [x, z] of [...plots, ...huts.map(({ x, z }) => [x, z])]) {
      for (const dx of [-1.5, 0, 1.5]) {
        for (const dz of [-1.5, 0, 1.5]) {
          const point = new Vector3(x + dx, level(x + dx, z + dz), z + dz)

          assert.ok(metersAt(details.localToWorld(point).normalize()) >= 0)
        }
      }
    }
  }
})
