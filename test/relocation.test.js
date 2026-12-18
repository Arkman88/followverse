import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Group, Scene, Vector3 } from 'three'

import { createPopulation } from '../src/app/createPopulation.js'
import { moveRoutes } from '../src/relocation/moveRoutes.js'
import { planMove } from '../src/relocation/planMove.js'
import { advanceTrade } from '../src/trade/advanceTrade.js'
import { regions, settlementRadius } from '../src/world/regions.js'

test('Two one-way journeys cross paths while other residents trade independently', () => {
  const start = Date.UTC(2026, 11, 16, 7)
  const city = { id: 1642911, label: 'Джакарта', ancient: [123.4101, -.0572] }
  const records = [{ name: 'a' }, { name: 'b' }, { name: 'c', city }, { name: 'd', city }]
  const { people, moves } = createPopulation(records, {})
  const [first, second, third, fourth] = people
  const { region } = first
  const { event } = planMove(first, city, people.length, null, start)
  const commerce = {}
  const settlements = new Map(regions.map(item => {
    const root = new Group()

    root.position.copy(item.axis).multiplyScalar(settlementRadius(item))
    root.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), item.axis)
    return [item, { root }]
  }))
  const journeys = moveRoutes(new Scene(), { position: new Vector3() }, settlements)
  const returnCity = { id: 524901, label: 'Москва', ancient: [40.3897, 49.6964] }

  moves.apply(event)
  assert.equal(first.move.target, third.region)
  assert.equal(advanceTrade(commerce, regions, start), true)
  assert.equal(commerce.trip.id, second.id)
  assert.equal(commerce.trip.host, third.id)
  assert.match(planMove(third, returnCity, people.length, commerce.trip, start).error, /обмене/)
  moves.apply(planMove(fourth, returnCity, people.length, commerce.trip, start).event)
  journeys.sync(first)
  journeys.sync(fourth)
  const route = journeys.routes.get(first)
  const target = settlements.get(third.region).root.position
  const origin = settlements.get(region).root.position
  let boat = false
  let riding = false

  journeys.update(start, 0, 0)
  assert.equal(route.transport.visible, false)
  assert.match(journeys.status(first), /пешком/)

  for (let i = 0; i <= 100; i++) {
    journeys.update(start + (event.end - start) * i / 100, i)
    boat ||= route.boat.visible
    riding ||= route.transport.visible
    if (route.boat.visible) {
      assert.equal(route.transport.visible, false)
    }
    if (i === 0) {
      assert.match(journeys.status(first), /верхом/)
      assert.ok(route.position.distanceTo(origin) < 3)
    }
  }
  assert.ok(boat && riding)
  assert.equal(route.transport.visible, false)
  assert.ok(route.position.distanceTo(target) < 3)
  assert.equal(journeys.routes.size, 2)
  for (const arrival of moves.arrivals(Math.max(event.end, fourth.move.event.end))) {
    moves.apply(arrival)
    journeys.sync(people[arrival.id])
  }
  assert.equal(journeys.routes.size, 0)
  assert.equal(first.region, third.region)
  assert.equal(fourth.region, region)
  assert.equal(advanceTrade(commerce, regions, commerce.trip.end), true)
  assert.equal(commerce.total, 1)
  assert.equal(regions.flatMap(({ residents }) => residents).length, records.length)
})
