import { strict as assert } from 'node:assert'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { Group, Scene, Vector3 } from 'three'

import { world } from '../server/world.js'
import { advanceTrade } from '../src/trade/advanceTrade.js'
import { planNights } from '../src/trade/planNights.js'
import { tradePhase } from '../src/trade/tradePhase.js'
import { tradeRoute } from '../src/trade/tradeRoute.js'
import { travelClock } from '../src/trade/travelClock.js'
import { directionOf, regions, settlementRadius } from '../src/world/regions.js'

const hour = 3_600_000
const duration = 20 * 60_000

test('Only daytime villages dispatch a traveler, including when the next sender is sleeping', () => {
  const villages = [40.3897, 55.3897].map((longitude, id) => ({
    key: String(id), water: true, axis: directionOf([longitude, 0]),
    residents: [{ id }], growth: { specialty: 'Мореходы', level: 0 }
  }))
  const state = {}

  assert.equal(advanceTrade(state, villages, hour), false)
  assert.equal(advanceTrade(state, villages, 15 * hour), false)
  assert.equal(advanceTrade(state, villages, 2 * hour), true)
  assert.equal(state.trip.id, 1)
})

test('Night freezes the active countdown at 22:00 until 06:00, including during exchange', () => {
  const start = 19 * hour - 600_000
  const trip = { start, ...planNights(regions[0].axis, directionOf([37.61781, 30]), start, duration) }
  const midnight = 21 * hour

  assert.equal(trip.end, start + duration + 8 * hour)
  assert.equal(tradePhase(trip, midnight), 'Ночёвка')
  assert.equal(travelClock(trip, midnight).remaining, 600_000)
  assert.equal(travelClock(trip, 27 * hour).progress, .5)
  assert.equal(tradePhase(trip, 27 * hour), 'Обмен на площади')
  assert.equal(travelClock(trip, trip.end).progress, 1)
})

test('A westbound crossing of sunrise produces a single wait for daylight', () => {
  const start = 14 * hour
  const trip = { start, ...planNights(regions[0].axis, regions[1].axis, start, duration) }
  const [outbound, inbound] = trip.pauses

  assert.equal(trip.pauses.length, 2)
  assert.equal(tradePhase(trip, outbound.stop), 'Ночёвка')
  assert.equal(travelClock(trip, inbound.wake).waiting, true)
  assert.equal(travelClock(trip, inbound.wake).progress, travelClock(trip, inbound.resume).progress)
  assert.equal(travelClock(trip, start).remaining, duration)
})

test('An old active trip acquires a night stop and survives a restart on a world copy', async t => {
  const path = join(mkdtempSync(join(tmpdir(), 'night-')), 'world.json')
  const restart = () => {
    for (const { residents } of regions) {
      residents.length = 0
    }
    return world(path)
  }
  const start = 14 * hour
  const clock = t.mock.method(Date, 'now', () => start)
  const read = () => JSON.parse(readFileSync(path, 'utf8'))

  writeFileSync(path, JSON.stringify({ records: [], growth: {} }))
  const server = restart()

  for (let i = 0; i < 4; i++) {
    assert.equal(server.join({ name: 'test' + i, cityId: i % 4 < 2 ? 524901 : 1796236 }), null)
  }
  await server.tick()
  const saved = read()
  const { trade: { trip } } = saved

  delete trip.pauses
  trip.end = start + duration
  writeFileSync(path, JSON.stringify(saved))
  clock.mock.mockImplementation(() => start + 100_000)
  await restart().tick()
  const planned = read().trade.trip
  const [pause] = planned.pauses

  clock.mock.mockImplementation(() => pause.stop + hour)
  const resumed = restart()

  await resumed.tick()
  assert.deepEqual(resumed.snapshot(0).trade.trip, planned)
  assert.equal(regions[0].residents[0].mood, '😴')
  assert.equal(resumed.snapshot(0).trade.stocks, undefined)
  clock.mock.mockImplementation(() => planned.end)
  await resumed.tick()
  assert.equal(read().trade.total, 1)
  assert.deepEqual(read().records, saved.records)
})

test('The traveler stays in place with a fire on land and without fire aboard the boat', () => {
  const settlements = new Map(regions.map(region => {
    const root = new Group()

    root.position.copy(region.axis).multiplyScalar(settlementRadius(region))
    root.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), region.axis)
    return [region, { root }]
  }))

  for (const region of [regions[0], regions[3]]) {
    const camera = { position: new Vector3() }
    const route = tradeRoute(new Scene(), camera, settlements)
    const atSea = region === regions[3]
    const stop = atSea ? 180_000 : 1000
    const wake = stop + 8 * hour
    const trip = { start: 0, end: duration + 8 * hour, pauses: [{ stop, wake, resume: wake }] }
    const point = new Vector3()
    const boatScale = new Vector3()
    const traveler = { name: 'traveler', id: 0, region, water: region.water }

    route.update(trip, traveler, regions[4], hour, 1)
    assert.equal(route.transport.visible, false)
    point.copy(route.position)
    camera.position.copy(point).multiplyScalar(2)
    route.update(trip, traveler, regions[4], hour, 1)
    assert.equal(route.bivouac.visible, false)
    assert.equal(route.boat.visible, atSea)
    route.boat.getWorldScale(boatScale)

    camera.position.copy(point).addScaledVector(region.axis, 10)
    route.update(trip, traveler, regions[4], hour, 1)

    assert.ok(route.boat.getWorldScale(new Vector3()).distanceTo(boatScale) < 1e-6)
    assert.equal(route.bivouac.visible, atSea === false)
    assert.equal(route.boat.visible, atSea)
    route.update(trip, traveler, regions[4], hour * 7, 2)
    assert.ok(route.position.distanceTo(point) < .00001)
    route.update(trip, traveler, regions[4], wake + 1000, 3)
    assert.equal(route.bivouac.visible, false)
    assert.ok(route.position.distanceTo(point) > .01)
    assert.equal(route.transport.visible, route.boat.visible === false)
    if (route.transport.visible) {
      const wheels = []

      route.transport.traverse(part => {
        if (part.geometry?.type === 'TorusGeometry') {
          wheels.push(part)
        }
        if (part.isInstancedMesh) {
          assert.ok(part.count <= part.instanceMatrix.count)
          assert.ok(part.instanceMatrix.array.every(Number.isFinite))
        }
      })
      assert.equal(wheels.length, 2)
      const { parent } = wheels[0]
      const { x } = parent.rotation

      route.update(trip, traveler, regions[4], wake + 1100, 3.1)
      assert.notEqual(parent.rotation.x, x)
      route.update(trip, traveler, regions[4], 8 * hour + duration / 2, 4)
      assert.equal(route.transport.visible, false)
    }
  }
})
