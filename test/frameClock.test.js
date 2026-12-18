import { strict as assert } from 'node:assert'
import { test } from 'node:test'

import { frameClock } from '../src/app/frameClock.js'
import { advanceSettlement } from '../src/app/advanceSettlement.js'
import { addResident } from '../src/valley/life.js'
import { regions } from '../src/world/regions.js'

test('Idle frames preserve elapsed time and input wakes the next frame', () => {
  for (const hz of [60, 120, 144]) {
    const clock = frameClock(0)
    let total = 0
    let frames = 0

    clock.tick(60000)
    for (let i = 1; i <= hz; i++) {
      const elapsed = clock.tick(60000 + i * 1000 / hz)

      total += elapsed
      frames += Number(elapsed > 0)
    }
    assert.equal(frames, 30)
    assert.ok(Math.abs(total - 1) < 1e-8)
    clock.wake(61001)
    assert.equal(clock.tick(61005), .005)
  }
})

test('Near and remote settlements consume the same second at different update rates', () => {
  for (const visible of [true, false]) {
    const residents = []
    const person = addResident(residents, 'anna')
    const region = { residents, axis: regions[0].axis }
    const settlement = { region, details: { visible } }
    const step = dt => advanceSettlement(settlement, dt, false, undefined, 0)
    let updates = 0

    step(0)
    person.wait = 10
    for (let frame = 1; frame <= 60; frame++) {
      const { wait } = person

      step(1 / 60)
      updates += Number(wait !== person.wait)
    }
    assert.equal(updates, visible ? 10 : 2)
    assert.ok(Math.abs(person.wait - 9) < 1e-8)
    step(.05)
    assert.ok(Math.abs(region.blend - (visible ? .5 : 1)) < 1e-8)
    settlement.details.visible = !visible
    step(.05)
    assert.equal(region.blend, 1)
    assert.ok(Math.abs(person.wait - 8.9) < 1e-8)
  }
})
