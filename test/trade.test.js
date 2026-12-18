import { strict as assert } from 'node:assert'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { Group, Scene, Vector3 } from 'three'
import { world } from '../server/world.js'
import { advanceTrade } from '../src/trade/advanceTrade.js'
import { relationship } from '../src/trade/relationship.js'
import { tradeRoute } from '../src/trade/tradeRoute.js'
import { directionOf, regions, settlementRadius } from '../src/world/regions.js'

test('A single village waits, two trade both ways and keep cumulative trust and inventory', () => {
  const state = {}
  const villages = ['a', 'b'].map((key, id) => ({
    key, water: false, axis: directionOf([id * 10, 0]), residents: [{ id }], growth: { specialty: 'Садоводы', level: 14, chore: { activity: 'Отбирает семена', mood: '🌱' } }
  }))

  assert.equal(advanceTrade(state, villages.slice(0, 1), 0), false)
  for (let i = 0; i < 42; i++) {
    const now = i * 86_400_000 + 10 * 3_600_000

    assert.ok(advanceTrade(state, villages, now))
    assert.equal(state.trip.id, i % 2)
    assert.equal(state.trip.end - now, 1_200_000)
    assert.equal(advanceTrade(state, villages, now + 120_000), false)
    assert.notEqual(state.trip.offer, state.trip.payment)
    assert.ok(advanceTrade(state, villages, now + 1_200_000))
    assert.equal(advanceTrade(state, villages, now + 1_200_000), false)
  }
  assert.equal(state.bonds['a|b'], 42)
  assert.equal(state.history.length, 40)
  assert.equal(state.history[0].allied, true)
  assert.equal(villages[0].learnedCraft.mood, '🌱')
  assert.equal(Object.values(state.stocks.a).reduce((a, b) => a + b), 84)
  assert.deepEqual([0, 1, 5, 15, 30].map(relationship),
    ['Незнакомцы', 'Знакомые', 'Дружественные племена', 'Торговые партнёры', 'Союзники'])
})

test('Old world survives restart in transit and after arrival without a second credit', async t => {
  const path = join(mkdtempSync(join(tmpdir(), 'trade-')), 'world.json')
  const read = () => JSON.parse(readFileSync(path, 'utf8'))
  const restart = () => {
    for (const { residents } of regions) {
      residents.length = 0
    }
    return world(path)
  }

  writeFileSync(path, JSON.stringify({ records: [], growth: {} }))
  const server = world(path)

  for (let i = 0; i < 55; i++) {
    assert.equal(server.join({ name: 'person' + i, cityId: i % 4 < 2 ? 524901 : 1796236 }), null)
  }
  server.save()
  const before = read()
  const old = restart()
  const now = Date.UTC(2026, 11, 15, 7)

  t.mock.method(Date, 'now', () => now)
  await old.tick()
  const { trade: { trip } } = read()
  const resumed = restart()
  const people = regions.flatMap(({ residents }) => residents)
  const traveler = people.find(({ id }) => id === trip.id)
  const host = people.find(({ id }) => id === trip.host)
  const settlements = new Map(regions.map(region => {
    const root = new Group()

    root.position.copy(region.axis).multiplyScalar(settlementRadius(region))
    root.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), region.axis)
    return [region, { root }]
  }))
  const route = tradeRoute(new Scene(), { position: new Vector3() }, settlements)

  assert.deepEqual(resumed.snapshot(0).trade.trip, trip)
  Date.now.mock.mockImplementation(() => now + 600_000)
  await resumed.tick()
  route.update(trip, traveler, host.region, Date.now(), 60)
  assert.ok(route.position.distanceTo(settlements.get(host.region).root.position) < 2)
  assert.equal(host.mood, '🎁')
  assert.equal(traveler.activity, 'В пути')
  Date.now.mock.mockImplementation(() => trip.end)
  await resumed.tick()
  const after = restart()

  await after.tick()
  after.save()
  const { records, trade } = read()

  assert.deepEqual(records, before.records)
  assert.equal(trade.total, 1)
  assert.equal(trade.stocks[trip.from][trip.payment], 1)
  assert.equal(trade.stocks[trip.to][trip.offer], 1)
  assert.equal(trade.history.length, 1)
})

test('Land trade rotates between direct neighbors without crossing an inhabited town', () => {
  const villages = [0, 24, 8, -12, 4].map((longitude, id) => ({
    key: String(longitude), axis: directionOf([longitude + 15, 20]), water: false,
    residents: id === 4 ? [] : [{ id }], growth: { specialty: 'Лесничие', level: 0 }
  }))

  for (const [round, expected] of ['8', '-12', '8', '-12'].entries()) {
    const state = { total: round * 4 }

    advanceTrade(state, villages, 10 * 3_600_000)
    assert.equal(state.trip.to, expected)
  }
})

test('Land trade prefers a direct overland route to a nearer raft', () => {
  const villages = [0, 6, 14].map((longitude, id) => ({
    key: String(longitude), axis: directionOf([longitude + 15, 20]), water: id === 1,
    residents: [{ id }], growth: { specialty: 'Садоводы', level: 0 }
  }))
  const state = {}

  advanceTrade(state, villages, 10 * 3_600_000)
  assert.equal(state.trip.to, '14')
})
