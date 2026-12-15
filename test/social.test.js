import { strict as assert } from 'node:assert'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import { world } from '../server/world.js'
import { director } from '../src/app/director.js'
import { describeSocial } from '../src/app/describeSocial.js'
import { spreadDance } from '../src/valley/fireDance.js'
import { addResident, advance } from '../src/valley/life.js'
import { personalSpace } from '../src/valley/personalSpace.js'
import { socialMemory } from '../src/valley/socialMemory.js'
import { regions } from '../src/world/regions.js'

test('Friendship, walks, gifts and dance survive saving a legacy world twice', async () => {
  const path = join(mkdtempSync(join(tmpdir(), 'fv-social-')), 'world.json')
  const [region] = regions
  const { residents, axis } = region
  const key = axis.toArray().join(',')
  const city = { id: 524901, label: 'Москва', ancient: [40.3897, 49.6964] }
  const records = ['anna', 'leo'].map(name => ({ name, city }))
  const growth = { [key]: { level: 3, progress: 0, experience: 112 } }

  writeFileSync(path, JSON.stringify({ records, growth }))
  const server = world(path)
  const [first, second] = residents
  const { trait } = first

  advance(residents, 0, 1100)
  await spreadDance([region], 0)
  await spreadDance([region], 1)
  for (let visit = 1; visit <= 4; visit++) {
    advance(residents, 0, 1100, true)
    first.x = 3
    first.z = 2
    second.x = 4
    second.z = 2
    await spreadDance([region], visit * 60, true)
    assert.equal(first.encounter.partner, second.id)
    assert.equal(second.encounter.partner, first.id)
    assert.equal(first.contacts.get(second.id).meetings, visit)
    assert.equal(first.contacts.get(second.id), second.contacts.get(first.id))
    if (visit === 3) {
      assert.equal(first.destination, second.destination)
      assert.equal(first.wait, second.wait)
    }
  }
  assert.equal(first.encounter.mood, '🎁')
  assert.equal(first.contacts.get(second.id).gifts, 1)
  advance(residents, 0, 1320, true)
  await spreadDance([region], 400, true)
  assert.equal(first.encounter, null)
  assert.equal(first.mood, '😴')
  server.save()
  const saved = JSON.parse(readFileSync(path))

  assert.deepEqual(saved.records, records)
  assert.deepEqual(saved.growth, growth)
  assert.equal(saved.social[key].dance.learned.length, 2)
  assert.equal(saved.social[key].events.length, 4)
  for (let reload = 0; reload < 2; reload++) {
    residents.length = 0
    const restored = world(path)
    const { profile, memories } = describeSocial(residents[0], residents)

    assert.equal(residents[0].trait, trait)
    assert.match(profile, /Друзья · @leo/)
    assert.match(memories, /теперь друзья/)
    assert.deepEqual(restored.snapshot(2).social, saved.social)
    restored.save()
    assert.deepEqual(JSON.parse(readFileSync(path)), saved)
  }
  residents.length = 0
  saved.social[key].bonds[0].b = 999
  writeFileSync(path, JSON.stringify(saved))
  assert.throws(() => world(path), /relationship/)
  assert.deepEqual(JSON.parse(readFileSync(path)), saved)
})

test('A viewer can show a new gift once without granting it again', async () => {
  const residents = []
  const region = { residents, remote: true }
  const first = addResident(residents, 'anna')
  const second = addResident(residents, 'leo')
  const saved = { bonds: [{ a: 0, b: 1, meetings: 3, gifts: 0 }], events: [] }
  const updated = { bonds: [{ a: 0, b: 1, meetings: 4, gifts: 1 }], events: [] }

  socialMemory(region, saved)
  for (const time of [100, 200]) {
    socialMemory(region, structuredClone(updated))
    advance(residents, 0, 1100, true)
    first.x = 3
    first.z = 2
    second.x = 4
    second.z = 2
    await spreadDance([region], time, true)
    assert.equal(first.encounter.mood, time === 100 ? '🎁' : '💬')
    assert.deepEqual(region.social, updated)
  }
})

test('Separation shifts overlapping bodies without changing navigation or crossing obstacles', () => {
  const residents = []
  const separate = personalSpace()
  const first = addResident(residents, 'a')
  const second = addResident(residents, 'b')

  advance(residents, 0, 1100)
  for (const person of residents) {
    person.x = 3
    person.z = 2.5
  }
  separate(residents, 1)
  assert.ok(Math.hypot(first.shiftX - second.shiftX, first.shiftZ - second.shiftZ) > .5)
  for (const person of residents) {
    assert.equal(person.x, 3)
    assert.ok(person.map.canStand(person.x + person.shiftX, person.z + person.shiftZ))
  }
})

test('Director prefers a gift and yields immediately to manual control', () => {
  const people = []
  const button = { setAttribute() {} }
  const selected = []
  const first = addResident(people, 'anna')
  const second = addResident(people, 'leo')
  const camera = director(button, people, person => selected.push(person.id))

  second.encounter = { mood: '🎁', partner: first.id }
  camera.update(0)
  assert.deepEqual(selected, [])
  button.onclick()
  camera.update(1)
  assert.deepEqual(selected, [second.id])
  second.encounter = null
  camera.update(12)
  camera.stop()
  camera.update(24)
  assert.deepEqual(selected, [second.id, first.id])
})

test('Head-on walkers step to opposite sides and retain their destinations', () => {
  const residents = []
  const separate = personalSpace()
  const first = addResident(residents, 'mira')
  const second = addResident(residents, 'rita')

  advance(residents, 0, 600)
  for (const person of residents) {
    person.wait = 0
    person.x = 3
    person.z = 2.5
  }
  first.angle = 0
  second.angle = Math.PI
  separate(residents, 1)
  assert.ok(first.shiftX > 0 && second.shiftX < 0)
  assert.equal(first.x, second.x)
  assert.equal(first.destination, first.site)
  assert.equal(second.destination, second.site)
})
