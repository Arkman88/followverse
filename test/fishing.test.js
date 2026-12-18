import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Vector3 } from 'three'

import { createValley } from '../src/app/valley.js'
import { landscape } from '../src/valley/landscape.js'
import { groundRadius, huts, pier, plots, sites } from '../src/valley/layout.js'
import { addResident, advance } from '../src/valley/life.js'
import { walkMap } from '../src/valley/walkMap.js'
import { createRegion, directionOf, regions } from '../src/world/regions.js'
import { metersAt } from '../src/world/terrain.js'

test('На побережье причал выходит к воде на глобусе, в глубине суши остаётся отдельный водоём', () => {
  const axis = directionOf([9, 40])
  const region = createRegion('Берег', axis)
  const { root } = createValley(region)
  const { coastal, distanceToWater } = landscape(axis)
  const offshore = new Vector3(-16, 0, pier.z).applyQuaternion(root.quaternion).add(root.position).normalize()
  const inland = landscape(regions[0].axis)

  assert.equal(region.water, false)
  assert.equal(coastal, true)
  assert.ok(metersAt(offshore) < 0)
  assert.ok(root.position.clone().normalize().distanceTo(axis) < 1e-10)
  for (let x = pier.start; x >= -16; x -= .25) {
    assert.ok(distanceToWater(x, pier.z) < 0)
  }
  assert.equal(inland.coastal, false)
  assert.ok(inland.distanceToWater(pier.start, pier.z) < 0)
  assert.ok(inland.distanceToWater(-16, pier.z) > 0)
})

test('Узкий залив и море у края площадки исключают отдельное русло', () => {
  for (const coordinates of [[137, -30], [39.5, 34]]) {
    const axis = directionOf(coordinates)
    const region = createRegion('Побережье', axis)
    const { details, land, terrain, root } = createValley(region)
    const offshore = new Vector3()
    const distances = Array.from({ length: groundRadius - pier.z }, (_, i) => pier.z + i + 1)
    const reachesSea = distances.some(distance => {
      const x = -Math.sqrt(distance ** 2 - pier.z ** 2)

      offshore.set(x, 0, pier.z).applyQuaternion(root.quaternion).add(root.position).normalize()
      return metersAt(offshore) < 0
    })

    assert.equal(region.water, false)
    assert.ok(terrain.coastal)
    assert.ok(reachesSea)
    assert.ok(land)
    assert.equal(details.children.some(child => child !== land && child.geometry?.type === 'PlaneGeometry'), false)
    assert.ok(terrain.distanceToWater(-16, pier.z) < 0)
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

test('Прибрежные кварталы стоят вдоль моря, включая узкий берег Джакарты', () => {
  for (const region of [regions[1], regions[2], regions[3]]) {
    const { root, terrain } = createValley(region)
    const height = (x, z) => metersAt(new Vector3(x, 0, z)
      .applyQuaternion(root.quaternion).add(root.position).normalize())

    assert.equal(region.water, false)
    assert.equal(typeof region.coastAngle, 'number')
    assert.equal(terrain.yaw, region.coastAngle)
    assert.ok(height(pier.start, pier.z) < 0)
    for (const z of [-9, -4, 0, 6, 9]) {
      assert.ok(height(-7, z) < 0)
      assert.ok(height(-1, z) >= 0)
      assert.ok(terrain.distanceToWater(-3.33, z) > 0)
    }
    for (const [x, z] of [...plots, ...huts.map(({ x, z }) => [x, z])]) {
      assert.ok(terrain.distanceToWater(x, z) > 1.5)
    }
  }
})
