import { strict as assert } from 'node:assert'
import { test } from 'node:test'

import rows from '../public/cities.json' with { type: 'json' }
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
  const raft = placement(regions, { id, label, ancient })
  const [moscowRegion] = regions

  assert.ok(heightAt(90, 30) > 3500)
  assert.ok(heightAt(135, -25) > 0)
  assert.ok(heightAt(-95, 45) > 0)
  assert.ok(heightAt(-130, 0) < -1000)
  assert.ok(heightAt(0, 0) < -1000)
  assert.ok(moscowRegion.axis.distanceTo(directionOf([moscow.lon, moscow.lat])) < 1e-10)
  assert.deepEqual(moscowRegion.legacyAxis, directionOf(moscow.ancient))
  assert.deepEqual(raft.legacyAxis, directionOf(ancient))
  assert.ok(raft.axis.angleTo(directionOf([lon, lat])) < Math.PI / 60)
  assert.ok(raft.water && elevation(raft.axis) < 0)
  assert.deepEqual(raft.axis, placement(regions, rome).axis)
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

    assert.equal(region.water, city === jakarta)
    assert.equal(region.water, elevation(region.axis) < 0)
    assert.equal(region.water, legacyHeightAt(...city.ancient) < 0)
  }
})

test('A new floating village attracts an unlocated subscriber and survives reload', async () => {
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

  assert.equal(region.water, true)
  assert.equal(region.residents.length, 1)
  view.update(view.root.position, 0)
  assert.equal(settle('second').region, region)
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
  assert.equal(people[1].region.water, true)
  assert.equal(people[0].region.residents.length, 3)
})

test('Settlement floors follow local terrain and the outer ground blends into the globe', () => {
  const levels = new Set()

  for (const region of regions.filter(({ water }) => water === false)) {
    const { root } = createValley(region)
    const ground = root.children[1].children.find(child => child.geometry?.attributes.color && child.geometry.type === 'PlaneGeometry')
    const { geometry: { attributes: { position, color } } } = ground
    const middle = Math.floor(position.count / 2)

    levels.add(region.floor)
    assert.ok(root.position.length() > region.floor)
    assert.equal(position.getY(middle), 0)
    assert.equal(color.getW(0), 0)
    assert.ok(position.array.every(Number.isFinite))
    assert.ok(color.array.every(Number.isFinite))
  }
  assert.ok(levels.size > 1)
})
