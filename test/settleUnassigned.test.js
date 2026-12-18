import { strict as assert } from 'node:assert'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import { world } from '../server/world.js'
import majorCities from '../src/geography/majorCities.json' with { type: 'json' }
import { settleUnassigned } from '../src/relocation/settleUnassigned.js'
import { regions } from '../src/world/regions.js'

test('Only unassigned residents move, with balanced destinations and no duplicate moves on restart', async t => {
  const path = join(mkdtempSync(join(tmpdir(), 'city-moves-')), 'world.json')
  const [moscow, , , , shanghai] = majorCities
  const records = Array.from({ length: 10 }, (_, id) => ({ name: 'person' + id }))
  const progress = { level: 3, progress: 0, experience: 152, trades: { fisher: 4 } }
  const key = regions[0].legacyAxis.toArray().join(',')
  const growth = Object.fromEntries(regions.map(region => [region.legacyAxis.toArray().join(','), progress]))
  const initial = regions.map(region => ({ ...region }))
  const restart = () => {
    regions.splice(0, regions.length, ...initial.map(region => ({ ...region, residents: [], cityNames: new Set() })))
    return world(path)
  }
  const read = () => JSON.parse(readFileSync(path))
  let now = Date.UTC(2026, 11, 18, 7)

  t.mock.method(Date, 'now', () => now)
  records[0].city = moscow
  records[1].city = shanghai
  records[2].cityEdit = { city: moscow, revision: 1 }
  writeFileSync(path, JSON.stringify({ records, growth, trade: { next: now + 86400000 } }))
  const first = restart()
  const protectedResidents = new Map(regions.filter(region => region.cityNames.size || region.defaultName === 'Джакарта')
    .flatMap(region => region.residents.map(person => [person.id, region.defaultName])))

  await first.tick()
  const { moves } = read()

  assert.ok(moves.length > 0)
  assert.equal(moves.length, records.length - protectedResidents.size)
  assert.ok(moves.every(({ id }) => protectedResidents.has(id) === false))
  await restart().tick()
  assert.deepEqual(read().moves, moves)
  now = Math.max(...moves.map(event => event.end ?? now)) + 1
  await restart().tick()
  const saved = read()

  await restart().tick()
  assert.deepEqual(read().moves, saved.moves)
  assert.deepEqual(saved.records, records)
  assert.deepEqual(saved.growth[key], progress)
  const residents = regions.flatMap(region => region.residents)

  assert.equal(residents.length, 10)
  for (const person of residents) {
    if (protectedResidents.has(person.id)) {
      assert.equal(person.region.defaultName, protectedResidents.get(person.id))
    } else {
      assert.ok([moscow.id, shanghai.id].includes(person.city.id))
    }
  }
})

test('Travelers and hosts wait for the exchange, existing moves are left alone', () => {
  const city = majorCities[0]
  const people = [0, 1, 2].map(id => ({ id, region: { axis: regions[0].axis, cityNames: new Set() }, cityRevision: 0 }))
  const trip = { id: 0, host: 1 }

  people[2].move = { event: { city } }
  const resettle = settleUnassigned(people)

  assert.deepEqual(resettle(trip, 100), [])
  assert.deepEqual(resettle(null, 200).map(({ id }) => id), [0, 1])
})
