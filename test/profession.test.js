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

test('A profession survives partial sync, a legacy world restart and a move onto a raft', () => {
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
  const raft = regions.find(({ water }) => water)

  assert.equal(person.site.profession, 'potter')
  assert.equal(person.destination, person.site)
  assert.deepEqual(restored.snapshot(0).records, records)
  assert.throws(() => migrateWorld({ records, growth, professions: { 1: request } }))
  region.residents.length = 0
  moveResident(person, raft, { id: 1642911, label: 'Джакарта' })
  assert.equal(person.site.profession, 'potter')
  assert.equal(person.destination, person.site)
  raft.residents.length = 0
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
    assert.equal(growth.experience, 2)
    growth.experience = project.training
    contribute(region, site)
    assert.equal(growth.progress, 2)
    growth.progress = project.cost - 1
    contribute(region, site)
    assert.equal(growth.level, level + 1)
    assert.equal(growth.progress, 0)
  }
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
})
