import { strict as assert } from 'node:assert'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import { world } from '../server/world.js'
import { migrateWorld } from '../server/migrateWorld.js'
import { travelClock } from '../src/trade/travelClock.js'
import { describeSocial } from '../src/app/describeSocial.js'
import { describeDance } from '../src/valley/fireDance.js'
import { regions } from '../src/world/regions.js'

test('A legacy city label stays put until a move. The trip and arrival survive separate restarts', async t => {
  const path = join(mkdtempSync(join(tmpdir(), 'followverse-edit-')), 'world.json')
  const initialCount = regions.length
  const [region] = regions
  const key = region.legacyAxis.toArray().join(',')
  const progress = { level: 3, progress: 0, experience: 152 }
  const city = { id: 524901, label: 'Москва', ancient: [40.3897, 49.6964] }
  const cityEdit = { city: { id: 499099, label: 'Самара', ancient: [58, 49] }, revision: 1 }
  const records = [{ name: 'anna', city, cityEdit }, { name: 'bob', city }]
  const memory = {
    bonds: [{ a: 0, b: 1, meetings: 3, gifts: 1 }],
    events: [{ ids: [0, 1], at: 100, text: 'Встреча' }],
    dance: { author: 0, learned: [0, 1] }
  }
  const initial = JSON.stringify({ records, growth: { [key]: progress }, social: { [key]: memory } })
  const edit = { id: 0, name: 'anna', cityId: 1642911, revision: 1 }
  const restart = () => {
    for (const item of regions) {
      item.residents.length = 0
      delete item.former
      delete item.destinations
    }
    regions.length = initialCount
    return world(path)
  }
  let now = Date.UTC(2026, 11, 16, 21)
  let server

  t.mock.method(Date, 'now', () => now)
  writeFileSync(path, initial)
  server = world(path)
  assert.equal(region.name, 'Москва, Самара')
  assert.ok(server.editCity({ ...edit, revision: 0 }))
  assert.ok(server.editCity({ ...edit, cityId: -1 }))
  assert.ok(server.editCity({ ...edit, name: 'bob' }))
  assert.ok(server.editCity({ ...edit, id: 99 }))
  assert.equal(readFileSync(path, 'utf8'), initial)
  assert.equal(server.editCity(edit), null)
  assert.ok(server.editCity({ ...edit, revision: 2 }))
  assert.deepEqual(region.residents.map(({ name }) => name), ['bob'])
  assert.match(describeDance(region), /anna/)
  const delta = server.snapshot(2)
  const [trip] = delta.moves

  assert.deepEqual(delta.records, [])
  assert.equal(delta.total, 2)
  assert.equal(travelClock(trip, now).remaining, 9 * 60_000)
  assert.equal(travelClock(trip, now).asleep, true)
  assert.equal(server.join({ name: 'new', cityId: city.id }), null)
  const before = server.snapshot(0)

  server = restart()
  assert.deepEqual(server.snapshot(0), before)
  assert.deepEqual(region.residents.map(({ name }) => name), ['bob', 'new'])
  now = trip.end
  await server.tick()
  const target = regions.find(item => item.residents.some(({ id }) => id === 0))
  const [anna] = target.residents
  const saved = JSON.parse(readFileSync(path))

  assert.notEqual(target, region)
  assert.equal(anna.city.id, edit.cityId)
  assert.equal(anna.water, target.water)
  assert.equal(anna.move, undefined)
  const profile = describeSocial(anna, records)

  assert.match(profile.profile, /Друзья · @bob/)
  assert.match(profile.memories, /Встреча/)
  assert.deepEqual(saved.records.slice(0, 2), records)
  assert.deepEqual(saved.growth[key], progress)
  assert.deepEqual(saved.social[key], memory)
  assert.equal(saved.moves.length, 2)
  server = restart()
  server.save()
  assert.equal(regions.find(item => item.residents.some(({ id }) => id === 0)).key, target.key)
  assert.equal(server.snapshot(0).moves.length, 2)
  assert.deepEqual(JSON.parse(readFileSync(path)).growth, saved.growth)
  assert.throws(() => migrateWorld({ ...saved, moves: [{ ...trip, offset: 0 }] }))
  assert.throws(() => migrateWorld({ ...saved, moves: [{ ...trip, end: trip.start }] }))
})
