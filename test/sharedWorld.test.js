import { strict as assert } from 'node:assert'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import { world } from '../server/world.js'
import { ANTIQUITY_START_MS, TRANSITION_MS } from '../src/valley/antiquityProgress.js'
import { regions } from '../src/world/regions.js'

test('Shared settlement persists across restarts and rejects duplicate or invalid arrivals', t => {
  const constructionEpochMs = ANTIQUITY_START_MS + TRANSITION_MS

  const path = join(mkdtempSync(join(tmpdir(), 'followverse-')), 'world.json')
  let server

  t.mock.method(Date, 'now', () => constructionEpochMs)
  writeFileSync(path, JSON.stringify({ records: [], growth: {} }))
  server = world(path)

  assert.equal(server.snapshot(0).total, 0)
  server.tick()
  server.save()
  assert.deepEqual(JSON.parse(readFileSync(path)), { version: 1, records: [], growth: {}, constructionEpochMs })
  assert.equal(server.join({ name: 'Тест', cityId: 1796236 }), null)
  assert.ok(server.join({ name: 'тест' }))
  assert.ok(server.join({ name: '<bad>' }))
  assert.ok(server.join({ name: 'unknown', cityId: -1 }))
  regions[1].growth.progress = 3
  server.tick()
  server.save()
  assert.equal(JSON.parse(readFileSync(path)).records.length, 1)
  const before = server.snapshot(0)

  for (const region of regions) {
    region.residents.length = 0
  }
  assert.deepEqual(world(path).snapshot(0), before)
  assert.equal(regions[1].growth.progress, 3)
})

test('Missing, unsupported or incompatible saves never become empty worlds', () => {
  const path = join(mkdtempSync(join(tmpdir(), 'followverse-')), 'world.json')
  const records = [{ name: 'resident' }]
  const [first] = regions
  const key = first.legacyAxis.toArray().join(',')
  const growth = { [key]: { level: 5, progress: 0, experience: 381 } }

  assert.throws(() => world(path), { code: 'ENOENT' })
  for (const data of [
    { version: 99, records, growth },
    { records, growth: {} },
    { records, growth: { [key]: { level: 99, progress: 0, experience: 0 } } },
    { records, growth: { [key]: { level: 2, progress: 50000, experience: 1 } } }
  ]) {
    const original = JSON.stringify(data)

    for (const region of regions) {
      region.residents.length = 0
    }
    writeFileSync(path, original)
    assert.throws(() => world(path))
    assert.equal(readFileSync(path, 'utf8'), original)
  }
  for (const region of regions) {
    region.residents.length = 0
  }
  writeFileSync(path, JSON.stringify({ records, growth }))
  world(path).save()
  assert.deepEqual(JSON.parse(readFileSync(path)), { version: 1, records, growth })
})
