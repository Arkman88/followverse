import { strict as assert } from 'node:assert'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import { world } from '../server/world.js'
import { regions, size } from '../src/world/regions.js'

test('Mixed city imports validate the whole batch and preserve the first city across reloads', () => {
  const path = join(mkdtempSync(join(tmpdir(), 'followverse-')), 'world.json')
  const initial = JSON.stringify({ version: 1, records: [], growth: {} })
  const load = () => {
    writeFileSync(path, initial)
    return world(path)
  }
  const server = load()
  const first = { name: '@Alice', cityId: 524901 }
  const duplicate = { name: 'alice', cityId: 1496153 }

  assert.ok(server.importResidents([first, { name: 'Bob', cityId: -1 }]).error)
  assert.equal(readFileSync(path, 'utf8'), initial)
  assert.deepEqual(server.importResidents([first, duplicate, 'Bob']), { added: 2 })
  assert.deepEqual(server.importResidents([duplicate, { name: 'Cat', cityId: 1496153 }]), { added: 1 })
  const assigned = server.snapshot(0).records[1].city

  assert.ok(assigned.ancient)
  for (const region of regions) {
    region.residents.length = 0
  }
  const { records } = world(path).snapshot(0)

  assert.deepEqual(records.map(({ name, city }) => [name, city?.id]), [
    ['Alice', 524901], ['Bob', assigned.id], ['Cat', 1496153]
  ])
  assert.equal(records[0].placementRadius, size)
  assert.ok(records[2].city.ancient)
})
