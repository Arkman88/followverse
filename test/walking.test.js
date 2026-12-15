import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Scene } from 'three'

import { crowd } from '../src/valley/crowd.js'
import { development } from '../src/valley/development.js'
import { fire, huts, pier, sites } from '../src/valley/layout.js'
import { addResident, advance } from '../src/valley/life.js'
import { walkMap } from '../src/valley/walkMap.js'

test('A resident walks around the fire to the opposite side at the same speed across time steps', () => {
  const positions = []

  for (const dt of [.1, 1]) {
    const residents = []
    const person = addResident(residents, 'anna')

    person.x = fire.x - 3
    person.z = fire.z
    person.period = null
    person.destination = fire
    for (let i = 0; i < 4 / dt; i++) {
      advance(residents, dt, 600)
      assert.ok(Math.hypot(person.x - fire.x, person.z - fire.z) >= 1.35)
    }
    positions.push([person.x, person.z])
    for (let i = 0; i < 10 / dt; i++) {
      advance(residents, dt, 600)
      assert.ok(Math.hypot(person.x - fire.x, person.z - fire.z) >= 1.35)
    }
    assert.ok(person.history.includes('Отдыхает у огня'))
  }
  assert.ok(Math.hypot(positions[0][0] - positions[1][0], positions[0][1] - positions[1][1]) < 1e-8)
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
    after.route(fire.x, fire.z - 1.5, goal.x, goal.z, path)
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
