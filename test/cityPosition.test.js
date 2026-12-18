import { strict as assert } from 'node:assert'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import rows from '../public/cities.json' with { type: 'json' }
import { world } from '../server/world.js'
import { cityPosition } from '../src/geography/cityPosition.js'
import { citySearch } from '../src/geography/citySearch.js'
import { regions } from '../src/world/regions.js'

test('Every city resolves, preserving all original PALEOMAP coordinates', () => {
  const position = cityPosition(rows)
  let estimatedCount = 0

  for (const row of rows) {
    const { ancient, estimated } = position(row)
    const [lon, lat] = ancient

    assert.ok(Math.abs(lon) <= 180 && Math.abs(lat) <= 90)
    if (row[5]) {
      assert.equal(ancient, row[5])
      assert.equal(estimated, undefined)
    } else {
      assert.equal(estimated, true)
      estimatedCount++
    }
  }
  assert.equal(estimatedCount, 1971)
})

test('Both modern proximity and weighted ancient positions wrap across the date line', () => {
  const target = [1, '', '', 0, 179.9, null]
  const position = cityPosition([
    target,
    [2, '', '', 0, -180, [-179, 0]],
    [3, '', '', 0, 179, [179, 0]],
    [4, '', '', 0, 178, [178, 0]],
    [5, '', '', 0, 175, [0, 90]]
  ])
  const { ancient: [lon, lat] } = position(target)

  assert.ok(lon < -179 && lon > -180)
  assert.equal(lat, 0)
})

test('Tbilisi keeps its identity, estimated position and settlement after a server restart', () => {
  const path = join(mkdtempSync(join(tmpdir(), 'fv-tbilisi-')), 'world.json')
  const count = regions.length
  const city = citySearch(rows)('Тбилиси').exact
  const key = regions[0].legacyAxis.toArray().join(',')
  const legacy = { name: 'existing' }
  const progress = { level: 3, progress: 0, experience: 219 }

  writeFileSync(path, JSON.stringify({ version: 1, records: [legacy], growth: { [key]: progress } }))
  const server = world(path)

  assert.equal(server.join({ name: 'guest', cityId: city.id }), null)
  assert.equal(server.join({ name: 'neighbor', cityId: city.id }), null)
  const saved = JSON.parse(readFileSync(path))
  const snapshot = server.snapshot(0)
  const origin = saved.records[1].city

  assert.deepEqual(saved.records[0], legacy)
  assert.deepEqual(saved.growth[key], progress)
  assert.equal(origin.id, 611717)
  assert.equal(origin.estimated, true)
  assert.deepEqual(origin.ancient, city.ancient)
  for (const region of regions) {
    region.residents.length = 0
  }
  regions.length = count
  assert.deepEqual(world(path).snapshot(0), snapshot)
  const restored = regions.find(region => region.residents.some(person => person.city?.id === city.id))

  assert.equal(restored.name, 'Тбилиси')
  assert.equal(restored.water, false)
  assert.equal(restored.maritime, true)
  assert.deepEqual(restored.residents.map(person => person.name), ['guest', 'neighbor'])
})
