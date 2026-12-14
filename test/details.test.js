import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Raycaster, Scene, Vector3 } from 'three'

import { crowd } from '../src/valley/crowd.js'
import { forest } from '../src/world/forest.js'
import { regions, size } from '../src/world/regions.js'

test('Picking a face after turning selects the right resident', () => {
  const { mesh, parts, draw } = crowd(new Scene())
  const people = [0, 1].map(id => ({ x: id * 3, z: 0, angle: 0, id, wait: 1 }))
  const ray = new Raycaster()

  for (const angle of [0, Math.PI / 2, Math.PI]) {
    const direction = new Vector3(Math.sin(angle), 0, Math.cos(angle))
    const origin = new Vector3(3, .72, 0).addScaledVector(direction, 2)

    people[1].angle = angle
    draw(people, 1)
    ray.set(origin, direction.negate())
    const [hit] = ray.intersectObject(mesh)

    assert.equal(Math.floor(hit.instanceId / parts), 1)
  }
})

test('Forest instances leave all settlement footprints clear', () => {
  const scene = new Scene()
  const center = new Vector3()

  forest(scene)
  for (const { count, instanceMatrix } of scene.children) {
    assert.ok(count > 0)
    for (let i = 0; i < count; i++) {
      center.fromArray(instanceMatrix.array, i * 16 + 12).normalize()
      assert.ok(regions.every(({ axis }) => axis.distanceTo(center) * size > 20))
    }
  }
})
