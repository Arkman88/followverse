import { strict as assert } from 'node:assert'
import { test } from 'node:test'

import rows from '../public/cities.json' with { type: 'json' }
import { Vector3 } from 'three'
import { groundRadius } from '../src/world/biomes.js'
import { addResident } from '../src/valley/life.js'
import { huts } from '../src/valley/layout.js'
import { createValley } from '../src/app/valley.js'
import { citySearch } from '../src/geography/citySearch.js'
import { heightAt, legacyHeightAt } from '../src/geography/heightAt.js'
import { placement } from '../src/geography/placement.js'
import { directionOf, regions } from '../src/world/regions.js'
import { elevation } from '../src/world/terrain.js'

const lookup = citySearch(rows)
const moscow = lookup('Москва').options.find(({ id }) => id === 524901)
const jakarta = lookup('Джакарта').exact

test('Modern terrain and settlement positions preserve the identity of pre-antiquity cities', () => {
  const rome = lookup('Rome').options.find(({ id }) => id === 3169070)
  const { id, label, ancient, lon, lat } = rome
  const port = placement(regions, { id, label, ancient })
  const [moscowRegion] = regions

  assert.ok(heightAt(90, 30) > 3500)
  assert.ok(heightAt(135, -25) > 0)
  assert.ok(heightAt(-95, 45) > 0)
  assert.ok(heightAt(-130, 0) < -1000)
  assert.ok(heightAt(0, 0) < -1000)
  assert.ok(moscowRegion.axis.distanceTo(directionOf([moscow.lon, moscow.lat])) < 1e-10)
  assert.deepEqual(moscowRegion.legacyAxis, directionOf(moscow.ancient))
  assert.deepEqual(port.legacyAxis, directionOf(ancient))
  assert.ok(port.axis.angleTo(directionOf([lon, lat])) < Math.PI / 60)
  assert.ok(port.maritime && elevation(port.axis) >= 0)
  assert.deepEqual(port.axis, placement(regions, rome).axis)
})

test('Modern and reconstructed coordinates are distinct, with matching terrain and settlement types', () => {
  assert.ok(moscow.lat > 55 && moscow.lat < 56)
  assert.ok(moscow.ancient[1] > 49 && moscow.ancient[1] < 50)
  assert.equal(lookup('Jakarta').exact.id, jakarta.id)
  assert.equal(lookup('Лондон').exact, null)
  assert.equal(lookup('Сочи').exact.estimated, true)
  assert.equal(heightAt(-180, 22), heightAt(180, 22))
  for (const city of [moscow, jakarta]) {
    const region = placement(regions, city)

    assert.equal(region.water, false)
    assert.equal(region.water, elevation(region.axis) < 0)
    assert.equal(region.maritime, legacyHeightAt(...city.ancient) < 0)
  }
})

test('Explicit arrivals share a land settlement across reloads', async () => {
  const storage = new Map()
  const localStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value)
  }
  const rome = lookup('Rome').options.find(({ id }) => id === 3169070)

  Object.defineProperty(globalThis, 'localStorage', { value: localStorage, configurable: true })
  const { settle } = await import('../src/app/population.js')
  const first = settle('first', rome)
  const region = first.region
  const view = createValley(region)

  assert.equal(region.water, false)
  assert.equal(region.residents.length, 1)
  view.update(view.root.position, 0)
  assert.equal(settle('second', rome).region, region)
  assert.equal(settle('third', rome).region, region)
  view.update(view.root.position, 2)
  assert.equal(view.villagers.mesh.count, 3 * view.villagers.parts)
  for (const existing of regions) {
    existing.residents.length = 0
  }
  regions.pop()
  const { people } = await import('../src/app/population.js?reload')

  assert.equal(people[0].city.id, rome.id)
  assert.equal(people[0].region, people[1].region)
  assert.equal(people[1].region.water, false)
  assert.equal(people[0].region.residents.length, 3)
})

test('Settlement streets and walking heights follow rendered globe triangles', () => {
  for (const region of regions.filter(({ water }) => water === false)) {
    const { details, terrain } = createValley(region)
    const road = details.children.find(child => child.isMesh && child.geometry.type === 'BufferGeometry' && child.isInstancedMesh === undefined)
    const { position } = road.geometry.attributes
    const point = new Vector3()
    const heights = new Set()

    for (let i = 0; i < position.count; i += 31) {
      const x = position.getX(i)
      const z = position.getZ(i)
      const y = terrain.level(x, z)
      const world = details.localToWorld(point.set(x, y, z))
      const radius = world.length()

      assert.ok(Math.abs(radius - groundRadius(world.normalize())) < .0001)
      assert.ok(position.getY(i) > y && position.getY(i) < y + .07)
      heights.add(y.toFixed(2))
    }
    assert.ok(heights.size > 5)
  }
})

test('Hillside houses have individual level footings and a resident follows the slope', () => {
  const region = { ...regions[2], residents: [] }
  const person = addResident(region.residents, 'София')
  const { details, villagers, terrain } = createValley(region)
  const bases = details.children.find(mesh => mesh.instanceMatrix?.count === huts.length + 1)
  const levels = new Set()
  const offsets = []

  for (const [i, { x, z }] of huts.entries()) {
    const { array } = bases.instanceMatrix
    const y = array[i * 16 + 13]
    const half = array[i * 16 + 5] / 2

    levels.add(y.toFixed(2))
    for (const dx of [-1.49, 1.49]) {
      for (const dz of [-1.49, 1.49]) {
        const floor = terrain.level(x + dx, z + dz)

        assert.ok(floor < y + half && floor > y - half)
      }
    }
  }
  assert.ok(levels.size > 1)
  for (const x of [0, 3, 9]) {
    person.x = x
    person.z = 0
    villagers.draw(region.residents, 0)
    offsets.push(villagers.mesh.instanceMatrix.array[13] - terrain.level(x, 0))
  }
  assert.ok(Math.max(...offsets) - Math.min(...offsets) < .00001)
})
