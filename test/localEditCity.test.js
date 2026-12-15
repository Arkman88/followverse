import { strict as assert } from 'node:assert'
import { test } from 'node:test'

import { regions } from '../src/world/regions.js'

test('Local city edits persist without changing the original placement or overwriting stale data', async () => {
  const storage = new Map()
  const localStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value)
  }
  const city = { id: 499099, label: 'Samara, RU', ancient: [52.0269, 48.557] }

  Object.defineProperty(globalThis, 'localStorage', { value: localStorage, configurable: true })
  const { settle, editLocalCity } = await import('../src/app/population.js')
  const person = settle('guest')
  const { region } = person

  editLocalCity(person, city, 0)
  assert.equal(person.city.id, city.id)
  assert.equal(region.name, 'Самара')
  assert.throws(() => editLocalCity(person, city, 0))
  settle('second')
  for (const item of regions) {
    item.residents.length = 0
  }
  const { people } = await import('../src/app/population.js?reload')

  assert.equal(people[0].region, region)
  assert.equal(people[0].city.id, city.id)
  assert.equal(people[0].placementCityId, undefined)
  assert.deepEqual(people.map(({ name }) => name), ['guest', 'second'])
})
