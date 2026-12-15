import { strict as assert } from 'node:assert'
import { test } from 'node:test'

import rows from '../public/cities.json' with { type: 'json' }
import { createPopulation } from '../src/app/createPopulation.js'
import { cityName } from '../src/geography/cityName.js'
import { regions, size } from '../src/world/regions.js'

test('An unnamed arrival keeps the original name until residents identify their cities', () => {
  const records = [{ name: 'auto' }]
  const { place, people } = createPopulation(records, {})
  const [{ region }] = people
  const { key, growth } = region
  const saved = { level: 2, progress: 13, experience: 42 }

  Object.assign(growth, saved)
  assert.equal(region.name, 'Долина рассвета')
  for (const [name, cityId, expected] of [
    ['first', 498817, 'Санкт-Петербург'],
    ['second', 524901, 'Москва, Санкт-Петербург'],
    ['third', 524901, 'Москва, Санкт-Петербург']
  ]) {
    const [id, city, country, , , ancient] = rows.find(row => row[0] === cityId)
    const record = { name, city: { id, label: city + ', ' + country, ancient }, placementRadius: size }

    records.push(record)
    assert.equal(place(record).region, region)
    assert.equal(region.name, expected)
    assert.equal(region.key, key)
    assert.equal(region.growth, growth)
  }
  region.residents.length = 0
  const restored = createPopulation(records, { [key]: saved })

  assert.equal(restored.people[0].region.name, 'Москва, Санкт-Петербург')
  assert.equal(region.residents.length, records.length)
  for (const [field, value] of Object.entries(saved)) {
    assert.equal(region.growth[field], value)
  }
})

test('Local records, legacy labels and homonymous foreign cities use the catalogue identity', () => {
  assert.equal(cityName({ id: 1508291, name: 'Chelyabinsk' }), 'Челябинск')
  assert.equal(cityName({ id: 5601538, label: 'Moscow, US' }), 'Moscow')
  assert.equal(cityName({ label: 'Тестовый город, RU' }), 'Тестовый город')
})
