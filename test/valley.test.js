import { strict as assert } from 'node:assert'
import { test } from 'node:test'

import { landscape } from '../src/valley/landscape.js'
import { createValley } from '../src/app/valley.js'
import { regions, settlementRadius, size, surface } from '../src/world/regions.js'
import { orbit } from '../src/world/orbit.js'
import { PerspectiveCamera } from 'three'
import { addResident, advance } from '../src/valley/life.js'

test('A full village works, rests and completes a hut without losing residents', () => {
  const people = []

  for (let id = 0; id < 100; id++) {
    addResident(people, 'person' + id)
  }
  const { root, update, villagers } = createValley({ ...regions[0], residents: people })

  update(root.position, 0)
  for (let tick = 0; tick < 3000; tick++) {
    advance(people, .1, 600)
  }
  update(root.position, 300)
  assert.equal(people.length, 100)
  assert.equal(new Set(people.map(person => person.id)).size, 100)
  assert.ok(people.reduce((total, person) => total + person.deliveries, 0) >= 104)
  for (const { history, site, x, z } of people) {
    assert.ok(history.includes(site.activity))
    assert.ok(history.includes('Отдыхает на площади'))
    assert.ok(Number.isFinite(x + z))
    assert.equal(history.length, 5)
  }
  assert.equal(villagers.mesh.count, villagers.parts * people.length)
  for (const mesh of root.children[1].children) {
    if (mesh.isInstancedMesh) {
      assert.ok(mesh.count <= mesh.instanceMatrix.count)
      assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
    }
  }
})

test('Flights to every settlement stay above the globe and center the destination', () => {
  const camera = new PerspectiveCamera(43, 1, .08, 7000)
  const nav = orbit(camera, null)

  for (const region of regions) {
    const { axis } = region
    const destination = axis.clone().multiplyScalar(settlementRadius(region))

    assert.ok(Math.abs(axis.length() - 1) < 1e-6)
    nav.fly(destination, 8, destination)
    for (let frame = 0; frame < 240; frame++) {
      const direction = camera.position.clone()

      nav.update(1 / 60)
      direction.copy(camera.position).normalize()
      assert.ok(camera.position.length() > surface(direction))
    }
    const elevation = Math.asin(camera.position.clone().sub(destination).normalize().dot(axis))

    assert.ok(elevation > .35 && elevation < .52)
    assert.ok(destination.distanceTo(camera.position) < 11)
    assert.ok(Math.abs(destination.clone().project(camera).y) < 1e-6)
  }
})

test('Local world starts empty, preserves earlier saves and only restores manual arrivals', async () => {
  const entries = new Map([['newearth.people', '[{"name":"old"}]'], ['newearth.v1', '["legacy"]']])
  const storage = {
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value)
  }

  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true })
  const { people, settle } = await import('../src/app/population.js')

  assert.equal(people.length, 0)
  assert.ok(regions.every(({ residents }) => residents.length === 0))
  settle('newcomer')
  assert.equal(new Set(regions.flatMap(({ residents }) => residents)).size, 1)
  assert.equal(entries.get('newearth.people'), '[{"name":"old"}]')
  for (const region of regions) {
    region.residents.length = 0
  }
  const restored = await import('../src/app/population.js?reopen')

  assert.deepEqual(restored.people.map(({ name }) => name), ['newcomer'])
})

test('Selecting a visible neighbor holds the exact shot, including during pointer down', () => {
  const camera = new PerspectiveCamera(43, 1, .08, 7000)
  const nav = orbit(camera, null)
  const point = regions[0].axis.clone().multiplyScalar(settlementRadius(regions[0]) + .48)
  const position = camera.position.clone()
  const rotation = camera.quaternion.clone()

  nav.selectResident(point, false)
  for (let i = 0; i < 240; i++) {
    nav.update(1 / 60)
  }
  position.copy(camera.position)
  rotation.copy(camera.quaternion)
  nav.controls.dispatchEvent({ type: 'start' })
  nav.update(1 / 60)
  point.x += 1
  nav.selectResident(point, true)
  for (let i = 0; i < 120; i++) {
    point.x += .01
    nav.update(1 / 60)
    assert.ok(camera.position.equals(position))
    assert.ok(camera.quaternion.equals(rotation))
  }
  nav.selectResident(regions[1].axis.clone().multiplyScalar(settlementRadius(regions[1])), false)
  nav.update(.1)
  assert.ok(camera.position.distanceTo(position) > .01)
})

test('Closing a resident card during flight keeps the current camera view', () => {
  const camera = new PerspectiveCamera(43, 1, .08, 7000)
  const nav = orbit(camera, null)
  const point = regions[0].axis.clone().multiplyScalar(settlementRadius(regions[0]) + .48)
  const position = camera.position.clone()
  const rotation = camera.quaternion.clone()

  nav.selectResident(point, false)
  nav.update(.5)
  position.copy(camera.position)
  rotation.copy(camera.quaternion)
  nav.hold()
  nav.update(.1)
  assert.ok(camera.position.equals(position))
  assert.ok(camera.quaternion.equals(rotation))
})

test('Rotation refits the globe during overview and preserves a close view', () => {
  const camera = new PerspectiveCamera(43, 1, .08, 7000)
  const nav = orbit(camera, null)
  const point = nav.proxy.position.clone().setLength(size)
  const resizeAndUpdate = aspect => {
    nav.resize(aspect)
    return nav.update(1)
  }
  const landscape = resizeAndUpdate(2)
  const portrait = resizeAndUpdate(.45)

  assert.ok(portrait > landscape)
  nav.fly(point, 8)
  nav.update(5)
  assert.ok(Math.abs(resizeAndUpdate(2) - 8) < 1e-6)
  nav.overview()
  nav.update(.1)
  nav.resize(.45)
  assert.ok(Math.abs(nav.update(5) - portrait) < 1e-6)
  assert.ok(Math.abs(resizeAndUpdate(2) - landscape) < 1e-6)
})

test('Land blends into the globe and local waterways have distinct banks and rounded ends', () => {
  const channels = new Set()

  for (const region of regions.filter(({ water, axis }) => water === false && landscape(axis).coastal === false)) {
    const { root } = createValley(region)
    const [land, channel] = root.children[1].children.slice(-2)
    const { color, position } = land.geometry.attributes
    const waves = channel.geometry.getAttribute('position')
    const middle = Math.floor(position.count / 2)

    assert.equal(color.getW(middle), 1)
    assert.equal(color.getW(0), 0)
    assert.ok(color.array.some((value, index) => index % 4 === 3 && value > 0 && value < 1))
    assert.ok(Math.abs(waves.getX(0) - waves.getX(1)) < .01)
    assert.ok(waves.array.every(Number.isFinite))
    channels.add(waves.getX(Math.floor(waves.count / 2)))
  }
  assert.ok(channels.size > 1)
})
