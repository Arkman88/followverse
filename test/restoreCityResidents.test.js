import { strict as assert } from 'node:assert'
import { test } from 'node:test'

import { restoreCityResidents } from '../server/restoreCityResidents.js'
import { regions } from '../src/world/regions.js'

test('The December correction checks the source, exact batch and revision before returning someone', () => {
  const city = { id: 1642911, label: 'Jakarta, ID', ancient: [123.4101, -.0572] }
  const records = Array.from({ length: 88 }, () => ({}))
  const people = records.map((_, id) => ({ id, cityRevision: 1, previousRegions: new Set([regions[3]]) }))
  const events = [17, 18, 23, 30, 39, 48].map(id => ({ id, start: 1797587662857, offset: 88, revision: 1 }))
  const now = 1797588400000

  people[18].cityRevision = 2
  records[23].city = city
  people[30].previousRegions.clear()
  events[4].start++
  records[48].cityEdit = { city, revision: 1 }
  const restore = restoreCityResidents(people, records, events, () => city)

  assert.deepEqual(restore({ host: 17 }, now), [])
  people[17].move = {}
  assert.deepEqual(restore(null, now), [])
  people[17].move = undefined
  const changes = restore(null, now)

  assert.deepEqual(changes.map(event => event.id), [17, 17])
  assert.equal(changes[0].city.id, 1642911)
  assert.equal(changes[1].arrived, true)
  people[17].cityRevision = 2
  assert.deepEqual(restore(null, now), [])
})
