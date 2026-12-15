import { strict as assert } from 'node:assert'
import { test } from 'node:test'

import { describeDance, spreadDance } from '../src/valley/fireDance.js'
import { DANCE_MOOD, addResident, advance } from '../src/valley/life.js'

test('An evening dance spreads in waves and stops at bedtime without changing the schedule', async () => {
  const residents = []
  const region = { residents }
  const dancers = () => residents.filter(({ mood }) => mood === DANCE_MOOD)

  for (const name of ['mira', 'anna', 'leo', 'max']) {
    addResident(residents, name)
  }
  advance(residents, 0, 1100)
  await spreadDance([region], 0)
  assert.equal(dancers().length, 1)
  const [author] = dancers()

  await spreadDance([region], 1)
  assert.equal(dancers().length, 2)
  await spreadDance([region], 2)
  assert.equal(dancers().length, 4)
  assert.ok(describeDance(region).includes('@' + author.name))
  assert.ok(describeDance(region).endsWith('Освоили 4'))
  assert.deepEqual(residents.map(({ wait }) => wait), [40, 41, 42, 43])
  advance(residents, 0, 1320, true)
  await spreadDance([region], 60)
  assert.ok(residents.every(({ mood }) => mood === '😴'))
  advance(residents, 0, 1100, true)
  await spreadDance([region], 61)
  assert.equal(dancers().length, 1)
  assert.ok(describeDance(region).endsWith('Освоили 4'))
})

test('Separate camps, meals and work cannot supply an audience', async () => {
  const regions = [{ residents: [] }, { residents: [] }]

  for (const { residents } of regions) {
    addResident(residents, 'solo')
    advance(residents, 0, 1100)
  }
  await spreadDance(regions, 0)
  for (const { residents } of regions) {
    addResident(residents, 'second')
    advance(residents, 0, 720, true)
  }
  await spreadDance(regions, 1)
  for (const region of regions) {
    assert.equal(describeDance(region), '')
    advance(region.residents, 0, 800)
  }
  await spreadDance(regions, 2)
  assert.ok(regions.every(region => describeDance(region) === ''))
})
