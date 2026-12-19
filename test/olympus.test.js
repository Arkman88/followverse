import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Box3, PerspectiveCamera, Raycaster, Vector3 } from 'three'

import { radius, stairCount, stairPoint, summit } from '../src/olympus/layout.js'
import { olympus } from '../src/olympus/olympus.js'
import { orbit } from '../src/world/orbit.js'
import { size } from '../src/world/regions.js'

test('Olympus stairs rise from the pole to the island rim without gaps in the climb', () => {
  const base = stairPoint(0).add(summit)
  const top = stairPoint(1)

  assert.deepEqual(base.toArray(), [0, size, 0])
  assert.equal(top.y, 0)
  assert.ok(top.z <= radius && top.z > radius - 2)
  for (let i = 1; i <= stairCount; i++) {
    const previous = stairPoint((i - 1) / stairCount)
    const next = stairPoint(i / stairCount)

    assert.ok(next.y > previous.y)
    assert.ok(previous.distanceTo(next) < 1)
  }
})

test('Olympus geometry fits its shared buffers and animation leaves the summit fixed', () => {
  const { root, update } = olympus()

  update(55)
  root.updateMatrixWorld()
  assert.ok(root.position.equals(summit))
  root.traverse(mesh => {
    if (mesh.isInstancedMesh) {
      assert.ok(mesh.count <= mesh.instanceMatrix.count)
      mesh.computeBoundingSphere()
      assert.ok(Number.isFinite(mesh.boundingSphere.radius))
    }
  })
})

test('Drifting clouds cover the underside from the center to the rim', () => {
  const { root, update } = olympus()
  const clouds = root.getObjectByName('Olympus clouds')
  const ray = new Raycaster(new Vector3(), new Vector3(0, 1, 0))

  for (const time of [0, 43]) {
    update(time)
    root.updateMatrixWorld()
    for (let i = 0; i < 96; i++) {
      const angle = i * 2.4
      const distance = radius * Math.sqrt(i / 95)

      ray.ray.origin.set(distance * Math.cos(angle), summit.y - 32, distance * Math.sin(angle))
      assert.ok(ray.intersectObject(root)[0]?.object === clouds)
    }
  }
})

test('Clouds rise over the island sides while leaving the upper stairway open', () => {
  const { root, update } = olympus()
  const clouds = root.getObjectByName('Olympus clouds')
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))

  for (const time of [0, 17, 52]) {
    update(time)
    root.updateMatrixWorld()
    for (const x of [-radius, radius]) {
      ray.ray.origin.set(x, summit.y + radius, summit.z)
      assert.ok(ray.intersectObject(clouds)[0].point.y > summit.y)
    }
    for (let i = Math.floor(stairCount * .8); i <= stairCount; i++) {
      const step = stairPoint(i / stairCount).add(summit)
      const { x, z } = step

      ray.ray.origin.set(x, summit.y + radius, z)
      assert.ok(ray.intersectObject(clouds).every(hit => hit.point.y < step.y), 'Step ' + i)
    }
  }
})

test('The lawn meets the summit and no columns tower above the temple roof', () => {
  const { root } = olympus()
  const bounds = new Box3().setFromObject(root)
  const down = new Vector3(0, -1, 0)
  const lawn = new Raycaster(new Vector3(5, bounds.max.y + 1, 17), down)
  const roof = new Raycaster(new Vector3(0, bounds.max.y + 1, -18), down)

  assert.ok(Math.abs(lawn.intersectObject(root)[0].point.y - summit.y) < .01)
  assert.ok(Math.abs(roof.intersectObject(root)[0].point.y - bounds.max.y) < .05)
  assert.ok(bounds.min.y >= size - 1)
})

test('Summit flight frames the island in portrait and landscape and restores Earth controls', () => {
  for (const aspect of [.5, 1.8]) {
    const camera = new PerspectiveCamera(43, aspect, .08, 14000)
    const navigation = orbit(camera, null)
    const { controls } = navigation
    const { minDistance, maxDistance } = controls

    navigation.resize(aspect)
    navigation.update(.1)
    navigation.visitOlympus()
    for (let i = 0; i < 90; i++) {
      navigation.update(.1)
      assert.ok(camera.position.length() > size)
      assert.ok(camera.position.distanceTo(summit) > radius)
    }
    assert.ok(navigation.olympus.active && controls.enabled)
    for (let i = 0; i < 32; i++) {
      const angle = Math.PI * i / 16
      const point = new Vector3(radius * Math.sin(angle), 0, radius * Math.cos(angle)).add(summit).project(camera)

      assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 1 && Math.abs(point.z) < 1)
    }
    navigation.overview()
    navigation.update(8)
    assert.equal(navigation.olympus.active, false)
    assert.equal(controls.minDistance, minDistance)
    assert.equal(controls.maxDistance, maxDistance)
    assert.ok(camera.position.length() > 3 * size)
  }
})
