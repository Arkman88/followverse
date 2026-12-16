import { strict as assert } from 'node:assert'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import rows from '../public/cities.json' with { type: 'json' }
import { world } from '../server/world.js'
import { placement } from '../src/geography/placement.js'
import { regions, size } from '../src/world/regions.js'

test('A city grouped on the original Earth stays grouped while new arrivals use the larger globe', () => {
  const path = join(mkdtempSync(join(tmpdir(), 'followverse-scale-')), 'world.json')
  const [moscow] = regions
  const count = regions.length
  const [id, label, , , , ancient] = rows.find(row => row[0] === 551487)
  const city = { id, label, ancient }
  const records = [{ name: 'legacy', city }]
  const progress = { level: 5, progress: 0, experience: 345 }
  const growth = { [moscow.legacyAxis.toArray().join(',')]: progress }

  assert.notEqual(placement(regions, city), moscow)
  writeFileSync(path, JSON.stringify({ records, growth }))
  const server = world(path)

  assert.equal(moscow.residents[0].name, 'legacy')
  assert.equal(server.join({ name: 'kazan', cityId: id }), null)
  assert.equal(server.join({ name: 'petersburg', cityId: 498817 }), null)
  assert.equal(server.join({ name: 'ufa', cityId: 479561 }), null)
  assert.deepEqual(moscow.residents.map(({ name }) => name), ['legacy', 'kazan', 'petersburg'])
  assert.equal(regions.length, count + 1)
  const snapshot = server.snapshot(0)
  const saved = JSON.parse(readFileSync(path))

  assert.deepEqual(saved.records[0], records[0])
  assert.equal(saved.records.at(-1).placementRadius, size)
  assert.deepEqual(snapshot.growth[0], progress)
  regions.length = count
  for (const region of regions) {
    region.residents.length = 0
  }
  assert.deepEqual(world(path).snapshot(0), snapshot)
  assert.equal(regions.at(-1).residents[0].name, 'ufa')
})
