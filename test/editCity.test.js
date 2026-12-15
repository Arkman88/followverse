import { strict as assert } from 'node:assert'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import { world } from '../server/world.js'
import { applyCityEdit } from '../src/app/applyCityEdit.js'
import { regions } from '../src/world/regions.js'

test('Assigning and correcting cities preserves legacy settlement membership, progress and placement after reload', () => {
  const path = join(mkdtempSync(join(tmpdir(), 'followverse-edit-')), 'world.json')
  const [region] = regions
  const key = region.axis.toArray().join(',')
  const progress = { level: 3, progress: 0, experience: 152 }
  const city = { id: 524901, label: 'Москва', ancient: [40.3897, 49.6964] }
  const records = [{ name: 'anna', city }, { name: 'leo' }, { name: 'bob', city }]
  const initial = JSON.stringify({ records, growth: { [key]: progress } })
  const edit = { id: 0, name: 'anna', cityId: 611717, revision: 0 }

  writeFileSync(path, initial)
  const server = world(path)
  const [anna, leo] = region.residents

  assert.ok(server.editCity({ ...edit, cityId: -1 }))
  assert.ok(server.editCity({ ...edit, name: 'leo' }))
  assert.ok(server.editCity({ ...edit, id: 99 }))
  assert.equal(readFileSync(path, 'utf8'), initial)
  assert.equal(server.editCity(edit), null)
  assert.equal(anna.city.id, 611717)
  assert.equal(anna.city.estimated, true)
  assert.equal(anna.region, region)
  assert.equal(region.name, 'Москва, Тбилиси')
  assert.equal(server.editCity({ id: 1, name: 'leo', cityId: 499099, revision: 0 }), null)
  assert.equal(leo.city.id, 499099)
  assert.equal(server.editCity({ ...edit, cityId: 499099, revision: 1 }), null)
  assert.equal(region.name, 'Москва, Самара')
  assert.ok(server.editCity(edit))
  assert.equal(applyCityEdit(anna, { revision: 1, city }), false)
  assert.equal(anna.city.id, 499099)
  const delta = server.snapshot(3)
  const saved = JSON.parse(readFileSync(path))

  assert.equal(delta.total, 3)
  assert.deepEqual(delta.records, [])
  assert.equal(delta.cityEdits.length, 2)
  assert.deepEqual(saved.records.map(({ cityEdit, ...original }) => original), records)
  assert.deepEqual(saved.growth, { [key]: progress })
  for (const item of regions) {
    item.residents.length = 0
  }
  const restored = world(path)

  assert.deepEqual(restored.snapshot(3), delta)
  assert.deepEqual(region.residents.map(({ name, city }) => [name, city.id]), [
    ['anna', 499099], ['leo', 499099], ['bob', 524901]
  ])
  assert.equal(region.name, 'Москва, Самара')
  assert.equal(region.key, key)
  assert.equal(restored.join({ name: 'new', cityId: 499099 }), null)
  assert.equal(region.residents.length, 3)
})
