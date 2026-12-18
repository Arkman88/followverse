import { strict as assert } from 'node:assert'
import { test } from 'node:test'

import { climateAt } from '../src/geography/climateAt.js'
import { metersAt } from '../src/world/terrain.js'
import { directionOf } from '../src/world/regions.js'
import { treeGeometry } from '../src/world/treeGeometry.js'
import { vegetation } from '../src/world/vegetation.js'

test('Climate interpolation wraps at both meridians and stays bounded at the poles', () => {
  for (const latitude of [-90, -32, 0, 54, 90]) {
    for (const longitude of [-180, -90, 0]) {
      const sample = climateAt(longitude, latitude, {})

      assert.deepEqual(sample, climateAt(longitude + 360, latitude, {}))
      assert.ok(Number.isFinite(sample.soilC))
      assert.ok(Number.isFinite(sample.rainMm) && sample.rainMm >= 0)
    }
  }
})

test('The current shoreline excludes forests even where another climate slice has land', () => {
  const models = new Set()

  for (let latitude = -87; latitude <= 87; latitude += 3) {
    for (let longitude = -179; longitude < 180; longitude += 3) {
      const axis = directionOf([longitude, latitude])
      const { trees, density, name } = vegetation(axis)
      const forestable = metersAt(axis) >= 0 && name !== 'Ледник'

      assert.equal(density > 0, forestable)
      assert.equal(trees.length > 0, forestable)
      for (const species of trees) {
        models.add(species)
      }
    }
  }
  assert.deepEqual(models, new Set(['ginkgo', 'araucaria', 'conifer', 'treeFern', 'cycad', 'bennettite']))
  for (const species of models) {
    const { attributes: { position, normal, color } } = treeGeometry(species)

    assert.ok(position.count > 0 && position.count % 3 === 0)
    assert.equal(normal.count, position.count)
    assert.equal(color.count, position.count)
    assert.ok(position.array.every(Number.isFinite))
    assert.ok(normal.array.every(Number.isFinite))
  }
})

test('Dry inland terrain has sparser vegetation than the temperate ginkgo zone', () => {
  const dry = directionOf([10, 22])
  const humid = directionOf([9, 40])

  assert.ok(vegetation(dry).density < vegetation(humid).density)
  assert.ok(vegetation(humid).trees.includes('ginkgo'))
})
