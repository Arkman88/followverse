import { strict as assert } from 'node:assert'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { Matrix4, PerspectiveCamera, Raycaster, Vector3 } from 'three'

import { migrateWorld } from '../server/migrateWorld.js'
import { world } from '../server/world.js'
import { capacity } from '../src/valley/crowd.js'
import { delegation } from '../src/olympus/delegation.js'
import { javelinX, podiumZ, summit, trackX } from '../src/olympus/layout.js'
import { firstArrival, procession, seated } from '../src/olympus/procession.js'
import { dailyGames } from '../src/olympus/dailyGames.js'
import { gameProgram } from '../src/olympus/gameProgram.js'
import { gameScene } from '../src/olympus/gameScene.js'
import { approachSeconds, dayMs, gameSchedule } from '../src/olympus/gameSchedule.js'
import { medalStandings } from '../src/olympus/medalStandings.js'
import { olympus } from '../src/olympus/olympus.js'
import { regions } from '../src/world/regions.js'

const start = Date.parse('2026-12-19T19:00:00+03:00')
const departure = start - 600000
const towns = Array.from({ length: 11 }, (_, i) => ({
  name: 'City ' + i, residents: [{ id: i * 2 }, { id: i * 2 + 1 }]
}))

test('Daily games use 19:00 Moscow, rotate one delegate per city and freeze the roster', () => {
  const games = dailyGames(towns, start)
  const tomorrow = dailyGames(towns, start + dayMs, games)

  assert.equal(gameSchedule(start - 1), start)
  assert.equal(gameSchedule(Date.parse('2026-12-20T00:00:00+03:00')), start + dayMs)
  assert.equal(dailyGames(towns, departure - 1), undefined)
  assert.equal(dailyGames(towns.slice(0, 1), start), undefined)
  assert.equal(dailyGames(towns, departure).start, start)
  assert.equal(dailyGames(towns, departure + dayMs - 1, games), games)
  assert.equal(games.entrants.length, towns.length)
  assert.equal(dailyGames([], start + dayMs - 1, games), games)
  assert.deepEqual(dailyGames(towns, start + 7200000), games)
  assert.equal(tomorrow.start, start + dayMs)
  assert.ok(tomorrow.entrants.every(({ id }, i) => id !== games.entrants[i].id))
})

test('Medals accumulate once per podium and rank athletes by gold, silver and bronze', () => {
  const podium = [2, 1, 3, 4].map(id => ({ id }))
  const first = medalStandings([], podium)
  const second = medalStandings(first, [{ id: 1 }, { id: 3 }, { id: 2 }])

  assert.deepEqual(second, [
    { id: 1, medals: [1, 1, 0] },
    { id: 2, medals: [1, 0, 1] },
    { id: 3, medals: [0, 1, 1] }
  ])
  assert.deepEqual(medalStandings([], podium), first)
})

test('Qualifiers run once and ties on points favor the faster final sprint', () => {
  const entrants = Array.from({ length: 9 }, (_, id) => ({
    id, heat: 800 - id, sprint: 710 + id, javelin: 930 + id
  }))
  const { stages, standings, duration } = gameProgram({ entrants })
  const heats = stages.filter(({ kind }) => kind === 'heat')

  assert.deepEqual(heats.flatMap(({ athletes }) => athletes), entrants)
  assert.ok(heats.every(({ athletes }) => athletes.length <= 4))
  assert.deepEqual(standings.map(({ id }) => id), [5, 6, 7, 8])
  assert.equal(stages.at(-1).until, duration)
  assert.equal(stages.at(-2).kind, 'awards')
  assert.equal(stages.at(-1).kind, 'festival')
  assert.equal(duration - stages.at(-1).from, 60)
  assert.deepEqual(stages.at(-1).athletes, standings.slice(0, 3))
  assert.ok(stages.every(({ from }, i) => from === (stages[i - 1]?.until ?? 0)))
})

test('Old world keeps residents, progress and official results across a save and reload', async t => {
  const path = join(mkdtempSync(join(tmpdir(), 'olympics-')), 'world.json')
  let now = departure - 1000
  let server

  t.mock.method(Date, 'now', () => now)
  writeFileSync(path, JSON.stringify({ records: [], growth: {} }))
  server = world(path)
  assert.equal(server.join({ name: 'one', cityId: 1796236 }), null)
  assert.equal(server.join({ name: 'two', cityId: 524901 }), null)
  await server.tick()
  assert.equal(server.snapshot(0).olympics, undefined)
  now = departure
  await server.tick()
  server.save()
  const before = server.snapshot(0)
  const data = JSON.parse(readFileSync(path, 'utf8'))

  assert.equal(before.olympics.entrants.length, 2)
  assert.deepEqual(server.snapshot(2).olympics, before.olympics)
  assert.throws(() => migrateWorld({ ...data, olympics: { start, entrants: [null, null] } }), /Olympic/)
  for (const region of regions) {
    region.residents.length = 0
  }
  server = world(path)
  assert.deepEqual(server.snapshot(0), before)
  server.save()
  assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')), data)

  delete data.olympics.previousMedals
  data.olympics.start = Date.parse('2026-12-19T15:00:00+03:00')
  writeFileSync(path, JSON.stringify(data))
  for (const region of regions) {
    region.residents.length = 0
  }
  server = world(path)
  assert.deepEqual(server.snapshot(0).olympics, data.olympics)
  server.save()
  assert.deepEqual(JSON.parse(readFileSync(path, 'utf8')), data)

  now = departure + dayMs
  await server.tick()
  await server.tick()
  server.save()
  const { olympics } = server.snapshot(2)
  const expected = medalStandings([], gameProgram(data.olympics).standings)

  assert.deepEqual(olympics.previousMedals, expected)
  assert.throws(() => migrateWorld({ ...data, olympics: { ...olympics, previousMedals: [null] } }), /Olympic/)
  for (const region of regions) {
    region.residents.length = 0
  }
  server = world(path)
  assert.deepEqual(server.snapshot(0).olympics, olympics)
  now += dayMs
  await server.tick()
  assert.deepEqual(server.snapshot(2).olympics.previousMedals, medalStandings(expected, gameProgram(olympics).standings))
})

test('Game cameras have a clear view and replay poses stay finite without moving real residents', () => {
  const { root } = olympus()
  const scenery = [...root.children]
  const camera = new PerspectiveCamera(43, 1, .08, 14000)
  const people = towns.flatMap(({ residents }) => residents.map(({ id }) => Object.freeze({ id, name: 'runner' + id })))
  const scene = gameScene(root, camera, people)
  const { stages } = gameProgram(dailyGames(towns, start))
  const ray = new Raycaster()
  const target = new Vector3()

  root.updateMatrixWorld(true)
  for (const aspect of [.5, 1.8]) {
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    for (const stage of stages) {
      for (let seconds = 0; seconds < stage.until - stage.from; seconds += .75) {
        scene.draw(stage, seconds, true)
        ray.set(camera.position, camera.getWorldDirection(target))
        ray.far = 3
        assert.equal(ray.intersectObjects(scenery).length, 0, stage.kind + ' ' + aspect + ' ' + seconds)
        if (stage.kind === 'sprint' || stage.kind === 'awards' || stage.kind === 'heat') {
          for (let i = 0; i < stage.athletes.length; i++) {
            const head = scene.athletes.headPosition(new Vector3(), i).add(root.position)
            const direction = target.subVectors(head, camera.position).normalize()
            const projected = head.clone().project(camera)

            ray.set(camera.position, direction)
            ray.far = camera.position.distanceTo(head)
            assert.ok(Math.abs(projected.x) < 1 && Math.abs(projected.y) < 1, [stage.kind, seconds, aspect, projected.x, projected.y].join(' '))
            assert.equal(ray.intersectObjects(scenery).length, 0, stage.kind + ' ' + aspect + ' ' + seconds)
          }
        }
        for (const mesh of scene.group.children) {
          assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
          assert.ok(mesh.count <= mesh.instanceMatrix.count)
        }
      }
    }
  }
})

test('Every resident travels for the procession, gets a separate seat and only appears once per stage', () => {
  const camera = new PerspectiveCamera()
  const { root } = olympus()
  const people = Array.from({ length: capacity }, (_, id) => ({
    id, name: 'person' + id, region: regions[id % regions.length]
  }))
  const guests = delegation(root, camera, people)
  const stage = { athletes: people.slice(0, 4) }
  const positions = new Set()

  camera.position.copy(summit).addScalar(25)
  guests.draw(0, undefined, true)
  assert.equal(guests.travelers.length, people.length)
  for (const [id, member] of guests.travelers.entries()) {
    assert.ok(member.position.angleTo(people[id].region.axis) < .01)
  }
  guests.draw(465, undefined, true, true)
  assert.ok(guests.travelers.some(member => member.ascending))
  guests.follow()
  assert.ok(camera.position.toArray().every(Number.isFinite))
  guests.draw(600, undefined, true)
  for (const { position, status } of guests.travelers) {
    assert.equal(status, 'Зритель · ' + seated)
    assert.ok(position.y > summit.y)
    positions.add(position.toArray().join(','))
  }
  assert.equal(positions.size, capacity)
  guests.draw(605, stage, true)
  assert.equal(guests.travelers.filter(({ competing }) => competing === false).length, capacity - stage.athletes.length)
  for (const mesh of guests.group.children) {
    assert.ok(mesh.count <= mesh.instanceMatrix.count)
    assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
  }
  guests.draw(606, undefined, false)
  assert.equal(guests.group.visible, false)
})

test('The route sampled after reloading reaches the same stair and seat as an uninterrupted trip', () => {
  const person = { id: 42, region: regions[0] }
  const full = procession(person, 100)
  const camera = summit.clone()

  for (let seconds = 0; seconds <= 600; seconds += 5) {
    const restored = procession(person, 100)

    assert.equal(full.update(seconds, camera), restored.update(seconds, camera))
    assert.ok(full.position.equals(restored.position))
    assert.ok(full.position.length() >= 359)
  }
  assert.equal(full.update(600, camera), seated)
})

test('Laurel wreaths follow each head through strides, turns and podium dancing', () => {
  const { root } = olympus()
  const people = towns.flatMap(({ residents }) => residents.map(({ id }) => ({ id, name: 'runner' + id })))
  const scene = gameScene(root, new PerspectiveCamera(), people)
  const wreaths = scene.group.getObjectByName('Laurel wreaths')
  const { stages } = gameProgram(dailyGames(towns, start))
  const local = new Matrix4()
  const head = new Vector3()
  const anchor = new Vector3(0, -.11, .035)

  for (const stage of stages) {
    for (const seconds of [.1, 1.7, 3.23, 4.04, 5.32, 6.9]) {
      scene.draw(stage, seconds, false)
      assert.equal(wreaths.count, stage.athletes.length)
      for (let i = 0; i < wreaths.count; i++) {
        wreaths.getMatrixAt(i, local)
        scene.athletes.headPosition(head, i).applyMatrix4(local.invert())
        assert.ok(head.distanceTo(anchor) < .00001)
      }
    }
  }
})

test('Throwers and runners use separate arenas with their audience, then both fields host the closing dance', () => {
  const { root } = olympus()
  const people = towns.flatMap(({ residents }, i) => residents.map(({ id }) => ({
    id, name: 'athlete' + id, region: regions[i % regions.length]
  })))
  const camera = new PerspectiveCamera()
  const scene = gameScene(root, camera, people)
  const guests = delegation(root, camera, people)
  const { stages, participants } = gameProgram(dailyGames(towns, start))
  const visitors = guests.travelers

  for (const stage of stages) {
    guests.draw(600 + stage.from + 2, stage, true, false, participants)
    scene.draw(stage, 2, true, visitors)
    if (stage.kind === 'javelin' || stage.kind === 'sprint') {
      const arena = stage.kind === 'javelin' ? javelinX : trackX

      assert.ok(visitors.every(({ position }) => Math.sign(position.x) === Math.sign(arena)))
      assert.ok(scene.actors.every(({ x }) => Math.abs(x - arena) < 2))
    }
    if (stage.kind === 'festival') {
      const dancers = visitors.filter(({ competing }) => competing === false)

      assert.ok(dancers.every(({ status }) => status.includes('Празднует')))
      for (const center of [trackX, javelinX]) {
        assert.ok(dancers.some(({ position }) => Math.abs(position.x - center) < 4))
      }
      assert.equal(new Set(visitors.map(({ position }) => position.toArray().join(','))).size, people.length)
    }
  }
})

test('The camera keeps moving through the arrivals without cutting back to the last steps', () => {
  const camera = new PerspectiveCamera()
  const { root } = olympus()
  const people = Array.from({ length: 20 }, (_, id) => ({ id, region: regions[0] }))
  const guests = delegation(root, camera, people)
  const previous = new Vector3()

  camera.position.copy(summit)
  for (let t = 0; t < 220; t++) {
    guests.draw(firstArrival - 2 + t / 2, undefined, true, true)
    guests.follow()
    if (t > 0) {
      const distance = previous.distanceTo(camera.position)

      assert.ok(distance > 0 && distance < .6, String(distance))
    }
    previous.copy(camera.position)
  }
})

test('Spectators face the medalists from the fire steps and avenue without duplicating winners', () => {
  const camera = new PerspectiveCamera(43, 1.6)
  const { root } = olympus()
  const people = Array.from({ length: 32 }, (_, id) => ({ id, region: regions[0] }))
  const guests = delegation(root, camera, people)
  const scene = gameScene(root, camera, people)
  const stage = { kind: 'awards', athletes: people.slice(1, 4) }
  const target = summit.clone().setZ(podiumZ)
  const audience = []

  guests.draw(710, stage, true)
  scene.draw(stage, 2, true, guests.travelers)
  audience.push(...guests.travelers.filter(({ competing }) => competing === false))

  assert.equal(audience.length, people.length - 3)
  assert.ok(audience.some(({ position }) => position.z > 5 && Math.abs(position.x) < 3))
  assert.ok(audience.some(({ position }) => {
    const { x, y } = position.clone().setY(position.y + .7).project(camera)

    return position.z < -4 && Math.abs(x) < 1 && Math.abs(y) < 1
  }))
  for (const { position, forward, status } of audience) {
    assert.ok(target.clone().sub(position).setY(0).normalize().dot(forward) > .999)
    assert.match(status, /огня/)
  }
})

test('The cauldron lights on arrival at game time and goes dark after the festival', () => {
  const { root, update } = olympus()
  const fire = root.getObjectByName('Olympic flame')
  const camera = new PerspectiveCamera(43, 1.8)
  const people = towns.flatMap(({ residents }) => residents)
  const scene = gameScene(root, camera, people)
  const { stages, duration } = gameProgram(dailyGames(towns, start))
  const [opening] = stages

  assert.equal(fire.visible, false)
  scene.draw(opening, -approachSeconds, true)
  assert.ok(scene.actors[0].z > 20)
  update(5, -.001)
  assert.equal(fire.visible, false)
  for (const aspect of [1.8, .5]) {
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    for (const seconds of [0, .75, 2]) {
      scene.draw(opening, seconds, true)
      update(5, seconds)
      assert.equal(fire.visible, true)
      assert.ok(scene.actors[0].z > 5 && scene.actors[0].z < 6)
      for (const { x, z } of scene.actors) {
        const head = new Vector3(x, summit.y + .8, z).project(camera)

        assert.ok(Math.max(Math.abs(head.x), Math.abs(head.y)) < 1)
      }
      assert.ok(new Vector3(0, summit.y + 11, 0).project(camera).y < 1)
    }
  }
  update(5, duration - .1)
  assert.ok(fire.visible && fire.scale.y > .8)
  update(6)
  assert.equal(fire.visible, false)
})
