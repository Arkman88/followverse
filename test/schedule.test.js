import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Scene } from 'three'

import { crowd } from '../src/valley/crowd.js'
import { addResident, advance } from '../src/valley/life.js'
import { regions } from '../src/world/regions.js'
import { localMinutes, clockText } from '../src/world/solarClock.js'

test('Local solar clocks follow Moscow in the first village and differ across the planet', () => {
  const midnight = Date.UTC(2026, 11, 13, 21)
  const minutes = regions.map(({ axis }) => localMinutes(axis, midnight))

  assert.equal(clockText(minutes[0]), '00:00')
  assert.equal(clockText(localMinutes(regions[0].axis, midnight + 6 * 3600000)), '06:00')
  assert.equal(localMinutes(regions[0].axis.clone().negate(), midnight), 720)
  assert.equal(new Set(minutes).size, regions.length)
})

test('Residents sleep on arrival at night, wake, eat and work on local time', () => {
  const people = []
  const resident = addResident(people, 'mira')
  const { draw, mesh } = crowd(new Scene())
  const settleAt = minutes => {
    for (let i = 0; i < 350; i++) {
      advance(people, .1, minutes)
    }
  }

  advance(people, 0, 359)
  assert.equal(resident.mood, '😴')
  draw(people, 0)
  assert.ok(mesh.instanceMatrix.array[2 * 16 + 13] < .35)
  settleAt(360)
  assert.equal(resident.activity, 'Завтракает на площади')
  settleAt(420)
  assert.ok(resident.history.includes(resident.site.activity))
  settleAt(720)
  assert.equal(resident.activity, 'Обедает на площади')
  settleAt(780)
  assert.ok(resident.history.includes(resident.site.activity))
  settleAt(1080)
  assert.equal(resident.activity, 'Общается на площади')
  advance(people, .01, 1320)
  assert.equal(resident.activity, 'Идёт спать')
  settleAt(1320)
  assert.equal(resident.mood, '😴')
  advance(people, .01, 725, true)
  assert.equal(resident.activity, 'Обедает на площади')
})
