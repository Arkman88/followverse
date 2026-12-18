import { strict as assert } from 'node:assert'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import { migrateWorld } from '../server/migrateWorld.js'
import { world } from '../server/world.js'
import { moveResident } from '../src/relocation/moveResident.js'
import { contribute, development } from '../src/valley/development.js'
import { sites } from '../src/valley/layout.js'
import { advance } from '../src/valley/life.js'
import { regions } from '../src/world/regions.js'

test('A profession survives partial sync, a legacy world restart and a move onto a port', () => {
  const path = join(mkdtempSync(join(tmpdir(), 'polis-')), 'world.json')
  const records = [{ name: 'anna' }]
  const request = { id: 0, name: 'anna', profession: 'potter', revision: 0 }
  const [region] = regions
  const key = region.legacyAxis.toArray().join(',')
  const growth = { [key]: { level: 1, progress: 4, experience: 0 } }

  writeFileSync(path, JSON.stringify({ records, growth }))
  const server = world(path)

  assert.ok(server.editProfession({ ...request, profession: 'unknown' }))
  assert.ok(server.editProfession({ ...request, name: 'someone' }))
  assert.equal(server.editProfession(request), null)
  assert.ok(server.editProfession(request))
  assert.deepEqual(server.snapshot(1).records, [])
  assert.deepEqual(server.snapshot(1).professions[0], { profession: 'potter', revision: 1 })
  assert.deepEqual(JSON.parse(readFileSync(path)).growth, growth)
  region.residents.length = 0
  const restored = world(path)
  const [person] = region.residents
  const port = regions.find(({ maritime }) => maritime)

  assert.equal(person.site.profession, 'potter')
  assert.equal(person.destination, person.site)
  assert.deepEqual(restored.snapshot(0).records, records)
  assert.throws(() => migrateWorld({ records, growth, professions: { 1: request } }))
  region.residents.length = 0
  moveResident(person, port, { id: 1642911, label: 'Джакарта' })
  assert.equal(person.site.profession, 'potter')
  assert.equal(person.destination, person.site)
  port.residents.length = 0
})

test('Every project has a specialist and double contributions stop exactly at completion', () => {
  const growth = development(false)
  const residents = []
  const region = { growth, residents }

  for (const project of growth.plan) {
    const site = sites.find(({ models }) => models.includes(project.model))
    const { level } = growth

    assert.ok(site)
    contribute(region, site)
    assert.equal(growth.progress, 2)
    growth.progress = project.cost - 1
    contribute(region, site)
    assert.equal(growth.level, level + 1)
    assert.equal(growth.progress, 0)
  }
})

test('Profession levels belong to the city and only increase their own deliveries', () => {
  const region = { growth: development(false, { level: 4 }) }
  const other = { growth: development(true, { level: 4 }) }
  const philosopher = sites.find(site => site.profession === 'philosopher')
  const potter = sites.find(site => site.profession === 'potter')

  for (let i = 0; i < 10; i++) {
    contribute(region, philosopher)
  }
  assert.equal(region.growth.progress, 11)
  contribute(region, potter)
  assert.equal(region.growth.progress, 12)
  contribute(other, philosopher)
  assert.equal(other.growth.progress, 1)
  assert.deepEqual(region.growth.trades, { philosopher: 10, potter: 1 })
  assert.deepEqual(other.growth.trades, { philosopher: 1 })
})

test('Local selection changes actual work and survives a browser storage reload', async () => {
  const values = new Map()
  const localStorage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value)
  }
  const request = { id: 0, name: 'leo', profession: 'scribe', revision: 0 }

  Object.defineProperty(globalThis, 'localStorage', { value: localStorage, configurable: true })
  const { settle, editLocalProfession } = await import('../src/app/population.js')
  const person = settle('leo')

  editLocalProfession(request)
  assert.throws(() => editLocalProfession(request))
  advance([person], 100, 600)
  assert.equal(person.activity, 'Переписывает свиток')
  person.region.residents.length = 0
  const { people } = await import('../src/app/population.js?profession')

  assert.equal(people[0].site.profession, 'scribe')
  assert.equal(people[0].professionRevision, 1)
  people[0].region.residents.length = 0
})

test('Old assignments survive alongside new professions and independently saved city ranks', () => {
  const path = join(mkdtempSync(join(tmpdir(), 'polis-')), 'world.json')
  const [region] = regions
  const key = region.legacyAxis.toArray().join(',')
  const city = { id: 524901, label: 'Moscow, RU', ancient: [40.3897, 49.6964] }
  const records = Array.from({ length: 9 }, (_, index) => ({ name: 'old' + index, city }))
  const growth = { [key]: { level: 4, progress: 3, experience: 8 } }

  writeFileSync(path, JSON.stringify({ records, growth }))
  const server = world(path)

  assert.equal(region.residents[8].site.profession, 'fisher')
  assert.equal(server.join({ name: 'new', cityId: city.id }), null)
  assert.equal(region.residents[9].site.profession, 'astronomer')
  assert.equal(server.editProfession({ id: 1, name: 'old1', profession: 'philosopher', revision: 0 }), null)
  for (let i = 0; i < 12; i++) {
    contribute(region, region.residents[1].site)
  }
  contribute(region, region.residents[9].site)
  server.save()
  const before = server.snapshot(10)

  assert.deepEqual(before.growth[0].trades, { philosopher: 12, astronomer: 1 })
  region.residents.length = 0
  const restored = world(path)

  assert.deepEqual(restored.snapshot(10), before)
  assert.equal(region.residents[1].site.profession, 'philosopher')
  assert.equal(region.residents[8].site.profession, 'fisher')
  assert.equal(region.residents[9].site.profession, 'astronomer')
  assert.deepEqual(restored.snapshot(0).records.slice(0, 9), records)
  assert.throws(() => migrateWorld({ records, growth: { [key]: { trades: { philosopher: -1 } } } }))
  assert.throws(() => migrateWorld({ records, growth: { [key]: { trades: { unknown: 1 } } } }))
  region.residents.length = 0
})
