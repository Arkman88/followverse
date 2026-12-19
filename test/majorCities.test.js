import { strict as assert } from 'node:assert'
import { test } from 'node:test'

import rows from '../public/cities.json' with { type: 'json' }
import { arrivalCity } from '../src/geography/arrivalCity.js'
import { arrivalRecord } from '../src/geography/arrivalRecord.js'
import majorCities from '../src/geography/majorCities.json' with { type: 'json' }
import { placement } from '../src/geography/placement.js'
import { regions, size } from '../src/world/regions.js'

test('Automatic arrivals reach distinct major cities from the catalogue on dry land', t => {
  const catalogue = new Map(rows.map(row => [row[0], row]))
  const neighbors = regions.slice()
  const selected = new Set()
  const random = t.mock.method(Math, 'random')

  for (const [index, expected] of majorCities.entries()) {
    const [, name, country, , , ancient] = catalogue.get(expected.id)

    random.mock.mockImplementation(() => (index + .5) / majorCities.length)
    const { city, placementRadius } = arrivalRecord('guest', null, index)
    const region = placement(neighbors, city, placementRadius)

    assert.deepEqual(city, { id: expected.id, label: name + ', ' + country, ancient })
    assert.equal(placementRadius, size)
    assert.equal(region.water, false)
    selected.add(region)
    if (neighbors.includes(region) === false) {
      neighbors.push(region)
    }
  }
  assert.equal(selected.size, majorCities.length)
})

test('Local single and bulk arrivals retain their cities alongside legacy residents', async t => {
  const key = 'newearth.people.v2'
  const storage = new Map([[key, JSON.stringify([{ name: 'legacy' }])]])
  const count = regions.length
  const chosen = { id: 1642911, label: 'Jakarta, ID', ancient: [123.4101, -.0572] }

  globalThis.localStorage = {
    getItem: name => storage.get(name) ?? null,
    setItem: (name, value) => storage.set(name, value)
  }
  const { people, settle, settleMany } = await import('../src/app/population.js')
  const random = t.mock.method(Math, 'random', () => 0)

  settle('single', null)
  random.mock.mockImplementation(() => .99999)
  settleMany(['bulk', 'fourth', 'next', 'manual', 'neighbor'], () => {}, new Map([['manual', chosen]]))
  const keys = people.map(({ region }) => region.key)

  assert.deepEqual(people.map(({ city }) => city?.id), [
    undefined, majorCities[0].id, majorCities[0].id, majorCities[0].id, majorCities.at(-1).id, chosen.id, chosen.id
  ])
  assert.deepEqual(JSON.parse(storage.get(key))[0], { name: 'legacy' })
  for (const region of regions) {
    region.residents.length = 0
  }
  regions.length = count
  random.mock.mockImplementation(() => .5)
  const restored = await import('../src/app/population.js?majorCityReload')

  assert.deepEqual(restored.people.map(({ region }) => region.key), keys)
  assert.deepEqual(restored.people.map(({ city }) => city), people.map(({ city }) => city))
})

test('Automatic arrivals count incoming residents and combined settlements before opening another city', () => {
  const [first, second, third] = majorCities
  const mixed = {
    residents: [first, first, second].map(city => ({ city, placementCityId: city.id })),
    incoming: new Map([[9, second]])
  }
  const small = { residents: [], incoming: new Map([[10, third]]) }

  assert.equal(arrivalCity([mixed, small]), third)
  assert.ok([first, second].includes(arrivalCity([mixed])) === false)
  mixed.incoming.clear()
  assert.equal(arrivalCity([mixed]), first)
})
