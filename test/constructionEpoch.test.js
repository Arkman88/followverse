import { deepEqual, equal, throws } from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import { migrateWorld } from '../server/migrateWorld.js'
import { world } from '../server/world.js'
import { contribute } from '../src/valley/development.js'
import { advanceConstructionEpoch } from '../src/valley/advanceConstructionEpoch.js'
import { ANTIQUITY_START_MS, TRANSITION_MS } from '../src/valley/antiquityProgress.js'
import { regions } from '../src/world/regions.js'

const end = ANTIQUITY_START_MS + TRANSITION_MS

test('the transition resets active and vacant construction only once, including after downtime', () => {
  const growth = { level: 25, progress: 0, experience: 195, trades: { fisher: 44 } }
  const state = { growth: { vacant: structuredClone(growth) } }
  const active = [{ growth }]

  equal(advanceConstructionEpoch(state, active, end - 1), false)
  equal(growth.level, 25)
  equal(advanceConstructionEpoch(state, active, end + 9000), true)
  deepEqual(growth, { level: 0, progress: 0, experience: 0, trades: { fisher: 44 } })
  deepEqual(state.growth.vacant, growth)
  growth.progress = 2
  equal(advanceConstructionEpoch(state, active, end - 1), false)
  equal(advanceConstructionEpoch(state, active, end + 10000), false)
  equal(growth.progress, 2)
})

test('old world retains residents, professions, history and new construction across restart', async t => {
  const path = join(mkdtempSync(join(tmpdir(), 'construction-')), 'world.json')
  const [first] = regions
  const key = first.legacyAxis.toArray().join(',')
  const records = [{ name: 'resident', city: { id: 524901, label: 'Moscow, RU', ancient: [40.3897, 49.6964] } }]
  const social = { [key]: { bonds: [], events: [{ ids: [0], text: 'Встреча', at: 10 }] } }
  const professions = { 0: { profession: 'fisher', revision: 1 } }
  const trades = { fisher: 7 }
  const growth = { [key]: { level: 4, progress: 1, experience: 3, trades } }
  const data = { records, social, professions, growth, trade: { next: end + 86400000 } }
  const read = () => JSON.parse(readFileSync(path))
  const start = () => {
    for (const region of regions) {
      region.residents.length = 0
    }
    return world(path)
  }

  let server

  throws(() => migrateWorld({ ...data, constructionEpochMs: -1 }), /epoch/)
  t.mock.method(Date, 'now', () => end)
  writeFileSync(path, JSON.stringify(data))
  server = start()
  await server.tick()
  deepEqual(read(), { ...data, version: 1, constructionEpochMs: end,
    growth: { [key]: { level: 0, progress: 0, experience: 0, trades } } })
  equal(first.growth.colosseum, 0)
  contribute(first, first.residents[0].site)
  server.save()
  await start().tick()
  equal(first.growth.progress, 2)
  equal(first.growth.colosseum, 1)
  equal(first.growth.trades.fisher, 8)
  equal(first.residents[0].name, 'resident')
})
