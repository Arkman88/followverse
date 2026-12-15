import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Group, InstancedMesh, Matrix4, Scene, Vector3 } from 'three'

import { forestTrail } from '../src/trade/forestTrail.js'
import { directionOf, size } from '../src/world/regions.js'

test('A trail clears clustered forest and village trunks in both directions, even when hidden at distance', () => {
  const space = new Scene()
  const edge = new Group()
  const trees = new InstancedMesh(undefined, undefined, 4)
  const origin = directionOf([0, 0])
  const goal = directionOf([10, 0])
  const centers = [11, 30, 31, 33].map((x, i) =>
    directionOf([x * 180 / (Math.PI * size), [0, 0, .12, -.15][i]]).multiplyScalar(size))
  const point = new Vector3()
  const outward = []
  let trail

  space.add(edge)
  edge.add(trees)
  edge.position.copy(origin).multiplyScalar(size)
  edge.visible = false
  trees.userData.trunks = true
  centers.forEach((center, index) => {
    trees.setMatrixAt(index, new Matrix4().makeTranslation(center.clone().sub(edge.position)))
  })
  trail = forestTrail(space, origin, goal)
  for (let i = 0; i <= 1200; i++) {
    trail(point, i / 1200).multiplyScalar(size)
    for (const center of centers) {
      assert.ok(point.distanceTo(center) > .65)
    }
    outward.push(point.clone())
  }
  assert.ok(outward[0].normalize().distanceTo(origin) < 1e-8)
  assert.ok(outward.at(-1).normalize().distanceTo(goal) < 1e-8)
  edge.visible = true
  for (let i = 1199; i > 0; i--) {
    assert.ok(trail(point, i / 1200).multiplyScalar(size).distanceTo(outward[i]) < 1e-8)
  }
})
