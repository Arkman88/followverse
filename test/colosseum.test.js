import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Group } from 'three'

import { colosseum } from '../src/valley/colosseum.js'
import { COLOSSEUM_BLOCKS, colosseumProgress } from '../src/valley/colosseumProgress.js'
import { contribute, development } from '../src/valley/development.js'
import { growthSnapshot } from '../src/valley/growthSnapshot.js'
import { sites } from '../src/valley/layout.js'
import { regions } from '../src/world/regions.js'
import { migrateWorld } from '../server/migrateWorld.js'

test('New deliveries count once for the world alongside local construction and festivals', () => {
  const saved = { level: 0, progress: 3, experience: 0, trades: { fisher: 80 } }
  const old = migrateWorld({ records: [], growth: { city: saved } })
  const city = { growth: development(false, old.growth.city) }
  const capital = { growth: development(true, { level: 25 }) }
  const regions = [city, capital]

  assert.deepEqual(growthSnapshot(city.growth), saved)
  assert.equal(colosseumProgress(regions), 0)
  contribute(city, sites[0])
  contribute(capital, sites[1])
  assert.equal(city.growth.level, 1)
  assert.equal(capital.growth.experience, 1)
  assert.equal(colosseumProgress(regions), 2)
  city.growth = development(false, JSON.parse(JSON.stringify(growthSnapshot(city.growth))))
  assert.equal(colosseumProgress(regions), 2)
  capital.growth.colosseum = COLOSSEUM_BLOCKS
  assert.equal(colosseumProgress(regions), COLOSSEUM_BLOCKS)
  assert.throws(() => migrateWorld({ records: [], growth: { city: { ...saved, colosseum: -1 } } }))
})

test('Madrid excavation, foundations and masonry advance in order without adding a settlement', () => {
  const original = regions.slice()
  const { root, target, update } = colosseum(new Group())
  const [arena] = root.children
  const arches = arena.children.filter(({ geometry }) => geometry.type === 'ExtrudeGeometry')
  const axis = root.position.clone().normalize()

  assert.ok(target.length() > 0)
  assert.ok(Math.asin(axis.y) * 180 / Math.PI > 38)
  assert.ok(Math.abs(Math.atan2(axis.x, axis.z)) < .1)
  assert.deepEqual(regions, original)
  assert.match(update(0), /Котлован · слой 1/)
  assert.match(update(25000), /Котлован · слой 2/)
  assert.match(update(40000), /Фундамент · ряд 1/)
  assert.match(update(80000), /Фундамент · ряд 3/)
  assert.match(update(90000), /Ярус 1 · ряд 1/)
  assert.ok(arches.every(mesh => mesh.count === 0))
  assert.match(update(160000), /Ярус 1 · ряд 5/)
  assert.ok(arches[0].count > 0 && arches[0].count < 64)
  assert.equal(arches[1].count, 0)
  assert.match(update(250000), /Ярус 2/)
  assert.match(update(400000), /Ярус 3/)
  assert.match(update(499999), /знамён/)
  assert.match(update(COLOSSEUM_BLOCKS), /завершено/)
  assert.equal(arches.length, 3)
  assert.ok(arches.every(mesh => mesh.count === 192))
  for (const mesh of arena.children) {
    if (mesh.isInstancedMesh) {
      assert.ok(mesh.count <= mesh.instanceMatrix.count)
    }
  }
})

test('The excavation cuts only the Madrid surface, deepens and clears the survey grid before paving', () => {
  const { root, target, pit, update } = colosseum(new Group())
  const [arena] = root.children
  const ground = arena.children.find(mesh => mesh.isInstancedMesh === undefined)
  const { position } = ground.geometry.attributes
  const stakes = arena.children.find(({ geometry }) => geometry.parameters?.radialSegments === 8)
  const material = {}
  const opposite = target.clone().negate()

  pit.cut({ material })
  pit.show(true)
  assert.ok(material.clippingPlanes.every(plane => plane.distanceToPoint(target) < 0))
  assert.ok(material.clippingPlanes.some(plane => plane.distanceToPoint(opposite) > 0))
  update(0)
  const start = position.getY(0)

  assert.ok(start < 0)
  assert.ok(ground.geometry.attributes.normal.getY(0) > .9)
  assert.equal(stakes.count, 18)
  update(25000)
  assert.ok(position.getY(0) < start)
  assert.ok(stakes.instanceMatrix.array[13] < 0)
  update(40000)
  assert.equal(stakes.count, 0)
  assert.ok(position.getY(0) <= -2)
  pit.show(false)
  assert.equal(material.clippingPlanes, null)
})
