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

test('Local ground, river, pier and port override the global coastline', () => {
  const region = regions.find(item => item.water === false)
  const port = regions.find(item => item.maritime)
  const village = createValley(region)
  const harbor = createValley(port)
  const sample = travelSurface(new Map([[region, village], [port, harbor]]))
  const local = (root, x, z) => new Vector3(x, 0, z).applyQuaternion(root.quaternion).add(root.position)
  const { root, terrain } = village
  const deck = local(harbor.root, 2, 1)
  const bank = local(root, 3, 0)
  const dock = local(root, pier.start, pier.z)
  const river = local(root, terrain.bankX(pier.z) - 2, pier.z)

  for (const point of [deck, bank, dock]) {
    const { water, radius } = sample(point.clone().normalize())

    assert.equal(water, false)
    assert.ok(radius >= point.length() - .001)
  }
  assert.equal(sample(river.normalize()).water, true)
  assert.equal(sample(local(harbor.root, -8, pier.z).normalize()).water, true)
})
