import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Mesh, Raycaster, Vector3 } from 'three'

import { boatGeometry } from '../src/trade/boatGeometry.js'

test('The open hull has a level passenger floor and solid gunwales on both sides', () => {
  const hull = new Mesh(boatGeometry())
  const ray = new Raycaster()
  const down = new Vector3(0, -1, 0)

  for (const z of [-.35, .35]) {
    ray.set(new Vector3(.05, 1, z), down)
    assert.ok(Math.abs(ray.intersectObject(hull)[0].point.y) < 1e-6)
    for (const side of [-1, 1]) {
      ray.set(new Vector3(0, .1, z), new Vector3(side, 0, 0))
      const [inside] = ray.intersectObject(hull)

      ray.set(new Vector3(side, .1, z), new Vector3(-side, 0, 0))
      const [outside] = ray.intersectObject(hull)

      assert.ok(inside.distance > .3)
      assert.ok(inside.distance < side * outside.point.x)
      ray.set(new Vector3(side * .45, 1, z), down)
      assert.ok(ray.intersectObject(hull)[0].point.y > .1)
    }
  }
})
