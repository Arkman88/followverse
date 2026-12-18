import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Raycaster, Vector3 } from 'three'

import { createValley } from '../src/app/valley.js'
import { travelSurface } from '../src/trade/travelSurface.js'
import { pier } from '../src/valley/layout.js'
import { planet } from '../src/world/planet.js'
import { regions, size, surface } from '../src/world/regions.js'
import { metersAt } from '../src/world/terrain.js'

test('Traveler stays above actual globe triangles and boards a boat even on raised ocean triangles', () => {
  const sample = travelSurface(new Map())
  const direction = new Vector3()
  const ray = new Raycaster()
  let raisedWater = false
  let steepGround = false

  for (const index of [0, 3]) {
    for (let i = 1; i < 100; i++) {
      const axis = direction.lerpVectors(regions[index].axis, regions[index + 1].axis, i / 100).normalize()
      const { water, radius } = sample(axis)

      assert.equal(water, metersAt(axis) < 0)
      if (radius > surface(axis) + .1) {
        ray.set(axis.clone().multiplyScalar(500), axis.clone().negate())
        assert.ok(Math.abs(ray.intersectObject(planet)[0].point.length() - radius) < .0001)
        raisedWater ||= water && radius > size
        steepGround ||= water === false
      }
    }
  }
  assert.ok(raisedWater && steepGround)
})

test('Only the pier changes a traveler’s footing at the natural coastline', () => {
  const region = regions[3]
  const harbor = createValley(region)
  const { terrain, details } = harbor
  const sample = travelSurface(new Map([[region, harbor]]))
  const natural = travelSurface(new Map())
  const landing = details.localToWorld(new Vector3(terrain.dockStart, terrain.deck, pier.z))
  const heading = landing.clone().normalize()
  const dock = sample(heading)

  assert.equal(dock.water, false)
  assert.ok(dock.radius >= landing.length() - .001)
  for (const x of [terrain.dockStart - 3, 0, 7]) {
    const point = details.localToWorld(new Vector3(x, terrain.level(x, pier.z), pier.z)).normalize()

    assert.deepEqual(sample(point), natural(point))
  }
})
