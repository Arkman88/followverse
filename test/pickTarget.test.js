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

test('Zooming in shrinks the pin towards the ground and clears the village centre', () => {
  const [region] = regions
  const { root, marker, update } = createValley(region)
  const eye = root.position.clone()
  let previous = Infinity

  for (const distance of [400, 260, 160, 120, 80]) {
    eye.copy(root.position).addScaledVector(region.axis, distance)
    update(eye, 0)
    assert.ok(marker.scale.x < previous)
    previous = marker.scale.x
  }
  assert.equal(marker.visible, false)
  assert.equal(root.children[1].visible, true)
})
