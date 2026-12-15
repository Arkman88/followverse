import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Raycaster, Scene, Vector3 } from 'three'

import { crowd } from '../src/valley/crowd.js'
import { forest } from '../src/world/forest.js'
import { regions, size } from '../src/world/regions.js'
import { understory } from '../src/world/understory.js'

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

test('Crowd grows in place and uploads only the occupied matrices after arrivals', () => {
  const { draw, mesh, parts } = crowd(new Scene())
  const people = []
  const ray = new Raycaster()

  for (let id = 0; id < 9; id++) {
    const x = id * 3

    people.push({ x, z: 0, angle: 0, id, wait: 0, carrying: true })
    draw(people, .5)
    assert.equal(mesh.count, people.length * parts)
    assert.ok(mesh.instanceMatrix.count >= mesh.count)
    assert.ok(mesh.instanceMatrix.count < mesh.count * 2)
    assert.equal(mesh.instanceColor.count, mesh.instanceMatrix.count)
    assert.deepEqual(mesh.instanceMatrix.updateRanges, [{ start: 0, count: mesh.count * 16 }])
    ray.set(new Vector3(x, .72, 2), new Vector3(0, 0, -1))
    assert.equal(Math.floor(ray.intersectObject(mesh)[0].instanceId / parts), id)
  }
})

test('Movement keeps colors on the GPU while a change of resident refreshes them', () => {
  const { mesh, draw } = crowd(new Scene())
  const person = { x: 0, z: 0, angle: 0, id: 1, wait: 0 }

  draw([person], 0)
  const { instanceColor, instanceMatrix } = mesh
  const { version } = instanceColor
  const initial = instanceColor.array.slice()
  const pose = instanceMatrix.array.slice()

  draw([person], .5)
  assert.equal(instanceColor.version, version)
  assert.notDeepEqual(instanceMatrix.array, pose)
  draw([{ ...person, id: 2 }], .5)
  assert.ok(instanceColor.version > version)
  assert.notDeepEqual(instanceColor.array, initial)
})

test('Nearby trees stay outside village footprints and disappear on zoom out', () => {
  const scene = new Scene()
  const update = understory(scene)
  const center = new Vector3()
  const [first] = regions

  update(first.axis, 8)
  const trees = scene.children.filter(({ material }) => material.vertexColors)

  assert.ok(trees.some(({ count }) => count > 0))
  for (const { count, instanceMatrix } of trees) {
    assert.ok(count <= instanceMatrix.count)
    for (let i = 0; i < count; i++) {
      center.fromArray(instanceMatrix.array, i * 16 + 12).normalize()
      assert.ok(regions.every(({ axis }) => axis.distanceTo(center) * size > 20))
    }
  }
  update(first.axis, 100)
  assert.ok(trees.every(({ visible }) => visible === false))
})
