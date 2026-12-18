import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Group, Raycaster, Vector3 } from 'three'

import { pickTarget } from '../src/app/pickTarget.js'
import { createValley } from '../src/app/valley.js'
import { tradeRoute } from '../src/trade/tradeRoute.js'
import { crowd } from '../src/valley/crowd.js'
import { regions } from '../src/world/regions.js'

test('A visible settlement pin is selectable, bare terrain and hidden pins are not', () => {
  const { axis } = regions[3]
  const village = createValley(regions[3])
  const origin = axis.clone().multiplyScalar(600)
  const ray = new Raycaster(origin, axis.clone().negate())
  const offset = new Vector3().crossVectors(axis, new Vector3(0, 1, 0)).setLength(30)

  village.update(origin, 0)
  village.root.updateMatrixWorld()
  assert.equal(pickTarget(ray, [village])?.settlement, village)
  ray.ray.origin.add(offset)
  assert.equal(pickTarget(ray, [village]), null)
  ray.set(origin.clone().negate(), axis)
  assert.equal(pickTarget(ray, [village]), null)
})

test('Zooming in shrinks the pin towards the ground and clears the village centre', () => {
  const region = regions[3]
  const { root, marker, update } = createValley(region)
  const eye = root.position.clone()
  let previous = Infinity

  for (const distance of [400, 260, 160, 120, 80]) {
    eye.copy(root.position).addScaledVector(region.axis, distance)
    update(eye, 0)
    assert.ok(marker.scale.x < previous)
    previous = marker.scale.x
  }
  assert.equal(marker.visible, false)
  assert.equal(root.children[1].visible, true)
})

test('A click on the hem selects the wearer when the ray misses the body', () => {
  const villagers = crowd(new Group())
  const residents = ['ana', 'leo'].map((name, id) => ({
    name, id, x: id * 3, z: 800, angle: 0, wait: 1, water: false
  }))
  const village = { villagers, residents, marker: { visible: false } }
  const ray = new Raycaster(new Vector3(3.163, .239, 802), new Vector3(0, 0, -1))

  villagers.draw(residents, 0)
  assert.equal(ray.intersectObject(villagers.mesh).length, 0)
  assert.equal(pickTarget(ray, [village])?.resident, residents[1])
})

test('A traveler outside the village can be selected only on the visible side during a trip', () => {
  const [region, destination] = regions
  const space = new Group()
  const camera = { position: new Vector3() }
  const settlements = new Map([region, destination].map(place => [place, createValley(place)]))
  const route = tradeRoute(space, camera, settlements)
  const traveler = { region, name: 'ana', id: 0, water: region.water }
  const trip = { start: 0, end: 1_200_000 }
  const direction = new Vector3()
  const ray = new Raycaster()

  for (const now of [270_000, 930_000]) {
    route.update(trip, traveler, destination, now, now / 1000)
    space.updateMatrixWorld()
    direction.copy(route.position).normalize()
    ray.set(camera.position.copy(direction).multiplyScalar(600), direction.clone().negate())
    assert.equal(pickTarget(ray, [], route, traveler)?.resident, traveler)
    ray.set(camera.position.clone().negate(), direction)
    assert.equal(pickTarget(ray, [], route, traveler), null)
  }
  route.update(null, null, null, trip.end, 1200)
  ray.set(camera.position, direction.clone().negate())
  assert.equal(pickTarget(ray, [], route, traveler), null)
})

test('A vacant fictional settlement loses its pin and buildings until a real city is assigned', () => {
  const region = { ...regions[1], cityNames: new Set(), residents: [] }
  const village = createValley(region)
  const { root, marker, details } = village
  const origin = region.axis.clone().multiplyScalar(600)
  const ray = new Raycaster(origin, region.axis.clone().negate())

  region.cityNames.add('Шанхай')
  village.update(origin, 0)
  root.updateMatrixWorld()
  assert.equal(pickTarget(ray, [village])?.settlement, village)
  region.cityNames.clear()
  village.update(origin, 1)
  assert.equal(marker.visible, false)
  assert.equal(pickTarget(ray, [village]), null)
  village.update(root.position, 2)
  assert.equal(details.visible, false)
  assert.equal(root.visible, false)
  region.cityNames.add('Шанхай')
  village.update(root.position, 3)
  assert.equal(details.visible, true)
})
