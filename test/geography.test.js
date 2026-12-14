import { strict as assert } from 'node:assert'
import { test } from 'node:test'

import rows from '../public/cities.json' with { type: 'json' }
import { createValley } from '../src/app/valley.js'
import { citySearch } from '../src/geography/citySearch.js'
import { heightAt } from '../src/geography/heightAt.js'
import { placement } from '../src/geography/placement.js'
import { regions } from '../src/world/regions.js'
import { elevation } from '../src/world/terrain.js'

const lookup = citySearch(rows)
const moscow = lookup('Москва').options.find(({ id }) => id === 524901)
const jakarta = lookup('Джакарта').exact

test('Modern and reconstructed coordinates are distinct, with matching terrain and settlement types', () => {
  assert.ok(moscow.lat > 55 && moscow.lat < 56)
  assert.ok(moscow.ancient[1] > 49 && moscow.ancient[1] < 50)
  assert.equal(lookup('Jakarta').exact.id, jakarta.id)
  assert.equal(lookup('Лондон').exact, null)
  assert.equal(lookup('Сочи').exact.ancient, null)
  assert.equal(heightAt(-180, 22), heightAt(180, 22))
  for (const city of [moscow, jakarta]) {
    const region = placement(regions, city)

    assert.equal(region.water, city === jakarta)
    assert.equal(region.water, elevation(region.axis) < 0)
    assert.equal(region.water, heightAt(...city.ancient) < 0)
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

  assert.equal(people[100].city.id, rome.id)
  assert.equal(people[100].region, people[101].region)
  assert.equal(people[101].region.water, true)
  assert.equal(people[100].region.residents.length, 3)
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
    assert.ok(position.getY(0) < 0)
    assert.ok(color.array.every(Number.isFinite))
  }
  assert.ok(levels.size > 1)
})
