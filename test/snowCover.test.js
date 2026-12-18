import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Color } from 'three'

import { heightAt } from '../src/geography/heightAt.js'
import { coastMap } from '../src/world/coastMap.js'
import { directionOf } from '../src/world/regions.js'
import { snowCover } from '../src/world/snowCover.js'
import { terrainTint } from '../src/world/terrainPalette.js'
import { vegetation } from '../src/world/vegetation.js'

test('Snow covers the ice sheets and high peaks while Arctic ice remains ocean', () => {
  const map = coastMap()
  const { image: { data, width, height } } = map

  for (const [lon, lat] of [[0, 89], [0, -89], [-42, 72], [87, 29]]) {
    const x = Math.floor((lon + 270) * width / 360)
    const y = Math.floor((lat + 90) * height / 180)
    const offset = (y * width + x) * 4
    const longitude = (x + .5) * 360 / width - 270
    const latitude = (y + .5) * 180 / height - 90
    const meters = heightAt(longitude, latitude)
    const axis = directionOf([longitude, latitude])
    const tint = terrainTint(meters, new Color(), 0, axis).convertLinearToSRGB()
    const { density, trees } = vegetation(axis)

    assert.equal(meters < 0, lat === 89)
    assert.equal(density, 0)
    assert.deepEqual(trees, [])
    assert.ok(data[offset] > 210 && data[offset + 1] > 230 && data[offset + 2] === 255)
    assert.deepEqual(tint.toArray().map(value => Math.round(value * 255)), [...data.slice(offset, offset + 3)])
  }
  map.dispose()
})

test('Sea ice has an irregular edge continuous across the texture seam', () => {
  const samples = new Set()

  for (let longitude = -180; longitude < 180; longitude += 5) {
    samples.add(snowCover(longitude, 77, -3000))
  }
  assert.ok(samples.has(0) && samples.has(1) && samples.size > 2)
  for (let latitude = 65; latitude <= 90; latitude += .25) {
    assert.ok(Math.abs(snowCover(-270, latitude, -500) - snowCover(90, latitude, -500)) < 1e-10)
  }
  assert.equal(snowCover(0, 0, -3000), 0)
  assert.equal(snowCover(10, 22, 300), 0)
  const baseline = snowCover(10, 65, 500)

  assert.equal(snowCover(-19, 65, 500), baseline)
  assert.ok(snowCover(-43, 65, 500) > baseline)
})
