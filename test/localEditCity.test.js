import { strict as assert } from 'node:assert'
import { test } from 'node:test'

import { regions, size } from '../src/world/regions.js'

test('Local moves persist across reloads, protect the original record and reject stale edits', async () => {
  const storage = new Map([['newearth.people.v2', JSON.stringify([{ name: 'guest' }])]])
  const localStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value)
  }
  const city = { id: 499099, label: 'Samara, RU', ancient: [52.0269, 48.557] }
  const nearby = { id: 524901, label: 'Москва', ancient: [40.3897, 49.6964] }
  const initialCount = regions.length

  Object.defineProperty(globalThis, 'localStorage', { value: localStorage, configurable: true })
  const { settle, editLocalCity, moves, saveLocalMoves, people: [person] } = await import('../src/app/population.js')
  const { region } = person

  editLocalCity(person, nearby, 0)
  assert.equal(person.region, region)
  assert.equal(person.move, undefined)
  assert.equal(region.name, 'Москва')
  assert.throws(() => editLocalCity(person, city, 0))
  assert.throws(() => editLocalCity(person, city, 1, { id: 0, host: 1 }), /обмене/)
  editLocalCity(person, city, 1)
  const { target, event } = person.move

  assert.equal(region.residents.length, 0)
  assert.equal(target.residents.length, 0)
  assert.deepEqual(moves.arrivals(event.end - 1), [])
  assert.throws(() => editLocalCity(person, nearby, 2))
  settle('second', nearby)
  saveLocalMoves(moves.arrivals(event.end))
  assert.equal(person.region, target)
  assert.equal(person.city.id, city.id)
  assert.deepEqual(moves.arrivals(event.end), [])
  assert.deepEqual(JSON.parse(storage.get('newearth.people.v2')), [{ name: 'guest' }, { name: 'second', city: nearby, placementRadius: size }])
  for (const item of regions) {
    item.residents.length = 0
    delete item.former
    delete item.destinations
  }
  regions.length = initialCount
  const { people } = await import('../src/app/population.js?reload')

  assert.equal(people[0].region.key, target.key)
  assert.equal(people[0].placementCityId, city.id)
  assert.equal(people[1].region, region)
  const stale = JSON.parse(storage.get('newearth.people.v2'))

  stale[0].name = 'changed'
  storage.set('newearth.people.v2', JSON.stringify(stale))
  assert.throws(() => editLocalCity(person, nearby, 2), /другой вкладке/)
  assert.deepEqual(people.map(({ name }) => name), ['guest', 'second'])
})
