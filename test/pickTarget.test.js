import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Raycaster, Vector3 } from 'three'

import { pickTarget } from '../src/app/pickTarget.js'
import { createValley } from '../src/app/valley.js'
import { regions } from '../src/world/regions.js'

test('A visible settlement pin is selectable, bare terrain and hidden pins are not', () => {
  const { axis } = regions[0]
  const village = createValley(regions[0])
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
