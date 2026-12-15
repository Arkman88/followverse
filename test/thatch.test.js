import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Raycaster, Scene, Vector3 } from 'three'

import { raft } from '../src/valley/raft.js'
import { huts } from '../src/valley/layout.js'

test('Every raft roof covers its cabin around the full wall perimeter', () => {
  const { x, z } = huts[0]
  const down = new Vector3(0, -1, 0)

  for (const roofSides of [4, 6, 16]) {
    const scene = new Scene()
    const draw = raft(scene, [{}], { roofSides })

    draw(0)
    scene.updateMatrixWorld()
    for (let degrees = 0; degrees < 360; degrees += 5) {
      const angle = degrees * Math.PI / 180

      const origin = new Vector3(x + 1.1 * Math.sin(angle), 4, z + 1.1 * Math.cos(angle))
      const hits = new Raycaster(origin, down).intersectObjects(scene.children)
      const wall = hits.find(({ point }) => Math.abs(point.y - 1.2) < .001)

      assert.ok(wall)
      assert.ok(hits[0].point.y > wall.point.y)
    }
  }
})
