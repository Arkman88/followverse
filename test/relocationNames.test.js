import { strict as assert } from 'node:assert'
import { test } from 'node:test'

import { createPopulation } from '../src/app/createPopulation.js'
import { planMove } from '../src/relocation/planMove.js'
import { regions } from '../src/world/regions.js'

test('A shared destination lists each city once from departure through reload and arrival', () => {
  const moscow = { id: 524901, label: 'Москва', ancient: [40.3897, 49.6964] }
  const nearby = { id: 498817, label: 'Санкт-Петербург', ancient: [40.4, 49.7] }
  const coast = { id: 1, label: 'Берег', ancient: [123.76, 33.5578] }
  const records = [{ name: 'a', city: moscow }, { name: 'b', city: coast }, { name: 'c', city: coast }]
  const { people, moves } = createPopulation(records, {})
  const [home, first, second] = people
  const expected = 'Москва, Санкт-Петербург'
  const start = Date.UTC(2026, 11, 16, 7)

  for (const person of [first, second]) {
    const { event } = planMove(person, nearby, people.length, null, start)

    moves.apply(event)
    assert.equal(person.move.target, home.region)
    assert.equal(home.region.name, expected)
    assert.equal(home.region.residents.length, 1)
  }
  for (const region of regions) {
    region.residents.length = 0
    delete region.incoming
    delete region.destinations
    delete region.former
  }
  const restored = createPopulation(records, {}, {}, moves.events)
  const [{ region }] = restored.people

  assert.equal(region.name, expected)
  for (const arrival of restored.moves.arrivals(first.move.event.end)) {
    restored.moves.apply(arrival)
    assert.equal(region.name, expected)
  }
  assert.equal(region.residents.length, 3)
  assert.equal(region.incoming.size, 0)
})
