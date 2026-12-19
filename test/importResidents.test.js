import { strict as assert } from 'node:assert'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import { world } from '../server/world.js'
import { planArrivals } from '../src/app/planArrivals.js'
import { capacity } from '../src/valley/crowd.js'

test('Preview normalizes handles, keeps the first spelling and identifies invalid entries', () => {
  const plan = planArrivals(['@A', 'a', ' @Боб ', 'bad!', '@БОб', 'first.last_2'], [{ name: 'a' }])

  assert.deepEqual(plan.names, ['Боб', 'first.last_2'])
  assert.deepEqual(plan.invalid, ['bad!'])
  assert.equal(plan.duplicates, 3)
})

test('Import saves unique names once and rejects invalid or oversized batches without partial writes', () => {
  const path = join(mkdtempSync(join(tmpdir(), 'followverse-')), 'world.json')
  writeFileSync(path, JSON.stringify({ records: [], growth: {} }))
  const server = world(path)
  const oversized = Array.from({ length: capacity }, (_, i) => 'person' + i)
  const handles = ['@Alpha', 'alpha', 'BETA', '@beta']

  assert.deepEqual(server.importResidents(handles), { added: 2 })
  assert.deepEqual(server.importResidents(handles), { added: 0 })
  assert.ok(server.importResidents(['valid', null]).error)
  assert.ok(server.importResidents(['valid', '<bad>']).error)
  assert.ok(server.importResidents(oversized).error)
  assert.equal(server.snapshot(0).total, 2)
  const { records } = JSON.parse(readFileSync(path))

  assert.deepEqual(records.map(({ name }) => name), ['Alpha', 'BETA'])
  assert.ok(records.every(({ city }) => city.ancient.length === 2))
  assert.equal(records[0].city.id, records[1].city.id)
  assert.deepEqual(server.importResidents(['third', 'fourth', 'fifth']), { added: 3 })
  const cities = server.snapshot(0).records.map(({ city }) => city.id)

  assert.equal(new Set(cities.slice(0, 4)).size, 1)
  assert.notEqual(cities[4], cities[0])
  assert.equal(server.join({ name: 'sixth' }), null)
  assert.equal(server.snapshot(5).records[0].city.id, cities[4])
})
