import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Matrix4, Mesh, Raycaster, Vector3 } from 'three'

import { boatRig, waterline } from '../src/trade/boatRig.js'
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

test('The paired blades enter and clear the water, then stow alongside the hull', () => {
  const boat = new Mesh(boatGeometry())
  const animate = boatRig(boat)
  const blade = new Matrix4()
  const left = new Vector3()
  const right = new Vector3()
  let lowest = Infinity
  let highest = -Infinity

  animate(0, false, true)
  assert.equal(boat.children.length, 0)
  animate(0, true, true)
  const oars = boat.getObjectByName('oars')
  const sail = boat.getObjectByName('sail')

  for (let i = 0; i < 60; i++) {
    const reach = animate(i / 20, true, true)

    assert.ok(Number.isFinite(reach))
    oars.getMatrixAt(1, blade)
    left.setFromMatrixPosition(blade)
    oars.getMatrixAt(4, blade)
    right.setFromMatrixPosition(blade)
    assert.ok(left.x < -.5 && right.x > .5)
    assert.ok(Math.abs(left.x + right.x) < 1e-6)
    assert.equal(left.z, right.z)
    assert.equal(left.y, right.y)
    lowest = Math.min(lowest, left.y)
    highest = Math.max(highest, left.y)
  }
  assert.ok(lowest < -waterline && highest > -waterline)
  assert.equal(sail.scale.y, 1)
  assert.equal(animate(4, true, false), undefined)
  const resting = oars.instanceMatrix.array.slice()

  animate(5, true, false)
  assert.deepEqual(oars.instanceMatrix.array, resting)
  assert.ok(sail.scale.y < .15)
  animate(6, false, true)
  assert.equal(boat.children.length, 0)
  animate(7, true, true)
  assert.equal(boat.getObjectByName('sail'), sail)
})
