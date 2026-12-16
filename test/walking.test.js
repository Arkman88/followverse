import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Scene } from 'three'

import { crowd } from '../src/valley/crowd.js'
import { development } from '../src/valley/development.js'
import { plaza, huts, pier, sites, streets } from '../src/valley/layout.js'
import { addResident, advance } from '../src/valley/life.js'
import { walkMap } from '../src/valley/walkMap.js'

test('A resident crosses the open plaza to the opposite side at the same speed across time steps', () => {
  const positions = []

  for (const dt of [.1, 1]) {
    const residents = []
    const person = addResident(residents, 'anna')

    person.x = plaza.x - 3
    person.z = plaza.z
    person.period = null
    person.destination = plaza
    for (let i = 0; i < 4 / dt; i++) {
      advance(residents, dt, 600)
    }
    assert.ok(Math.hypot(person.x - plaza.x, person.z - plaza.z) < 1)
    positions.push([person.x, person.z])
    for (let i = 0; i < 10 / dt; i++) {
      advance(residents, dt, 600)
    }
    assert.ok(person.history.includes('Отдыхает на площади'))
  }
  assert.ok(Math.hypot(positions[0][0] - positions[1][0], positions[0][1] - positions[1][1]) < 1e-8)
})

test('Both housing rows face a shared street and the plaza stays open at full development', () => {
  const [street] = streets

  for (const water of [false, true]) {
    const growth = development(water)
    const residents = Array.from({ length: huts.length * 4 }, () => ({}))
    const region = { growth, water, residents }

    growth.level = growth.plan.length
    const map = walkMap(residents, region, water)

    for (const { x, z, yaw } of huts) {
      assert.ok(Math.abs(z + 2 * Math.cos(yaw) - street) < 1e-6)
      assert.ok(map.canStand(x, street))
    }
    for (let x = -1; x <= 7; x += .5) {
      assert.ok(map.canStand(x, street))
      assert.ok(map.canStand(x, plaza.z))
    }
    for (let z = -2; z <= 2; z += .5) {
      assert.ok(map.canStand(plaza.x, z))
    }
  }
})

test('Fishers enter from the bank and their feet rise only on the land pier', () => {
  const { draw, mesh } = crowd(new Scene())
  const heights = []

  for (const water of [false, true]) {
    const residents = []
    const person = addResident(residents, 'leo', water)

    person.x = -3
    person.z = 2
    for (let i = 0; i < 300 && person.wait === 0; i++) {
      advance(residents, .1, 600)
      if (water === false && person.x < pier.edge && Math.abs(person.z - pier.z) < pier.length / 2) {
        assert.ok(Math.abs(person.z - pier.z) <= 1)
      }
    }
    assert.equal(person.activity, sites[0].activity)
    assert.ok(person.x < pier.edge)
    draw(residents, 0)
    heights.push(mesh.instanceMatrix.array[13])
  }
  assert.ok(Math.abs(heights[0] - heights[1] - pier.radius - pier.y) < 1e-6)
})

test('Construction changes routes and all completed workplaces remain reachable outside the walls', () => {
  const residents = []
  const growth = development(false)
  const region = { water: false, residents, growth }
  const path = []
  const before = walkMap(residents, region, false)

  growth.level = growth.plan.length
  const after = walkMap(residents, region, false)

  assert.notEqual(before, after)
  for (const goal of [...growth.plan, ...huts, ...sites]) {
    after.route(plaza.x, plaza.z - 1.5, goal.x, goal.z, path)
    const end = path.at(-1)

    assert.ok(Math.hypot(end.x - goal.x, end.z - goal.z) < 2)
    for (let i = 1; i < path.length; i++) {
      for (let step = 0; step <= 20; step++) {
        const x = path[i - 1].x + (path[i].x - path[i - 1].x) * step / 20
        const z = path[i - 1].z + (path[i].z - path[i - 1].z) * step / 20

        assert.ok(huts.every(hut => Math.hypot(x - hut.x, z - hut.z) >= 1.65))
        assert.ok(growth.plan.every(plot => Math.abs(x - plot.x) >= 1.2 || Math.abs(z - plot.z) >= 1))
      }
    }
  }
})
