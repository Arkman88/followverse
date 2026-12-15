import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Raycaster, Scene, Vector3 } from 'three'

import { building } from '../src/valley/building.js'
import { fire, huts } from '../src/valley/layout.js'
import { raft } from '../src/valley/raft.js'

test('Raft shelters open towards the fire and protect the sides and back', () => {
  const { x, z } = huts[0]
  const yaw = Math.atan2(fire.x - x, fire.z - z)

  for (const roofSides of [4, 6, 16]) {
    const scene = new Scene()
    const draw = raft(scene, [{}], { roofSides })

    draw(0)
    scene.updateMatrixWorld()
    for (const y of [.3, .68, 1]) {
      const origin = new Vector3(x, y, z)

      for (let degrees = -180; degrees < 180; degrees += 10) {
        const angle = yaw + degrees * Math.PI / 180
        const direction = new Vector3(Math.sin(angle), 0, Math.cos(angle))
        const hits = new Raycaster(origin, direction, 0, 1.5).intersectObjects(scene.children)

        if (Math.abs(degrees) <= 10) {
          assert.equal(hits.length, 0)
        } else if (Math.abs(degrees) >= 40) {
          assert.ok(hits.length > 0, `${roofSides} sides, ${degrees}°, y=${y}`)
        }
      }
    }
  }
})

test('Incremental construction matches loading a completed shelter', () => {
  const scene = new Scene()
  const restored = new Scene()
  const build = building(scene)

  for (let deliveries = 0; deliveries <= 104; deliveries++) {
    build(deliveries)
  }
  building(restored)(104)
  for (const [index, mesh] of scene.children.entries()) {
    assert.ok(mesh.count > 0 && mesh.count <= mesh.instanceMatrix.count)
    assert.equal(mesh.count, restored.children[index].count)
    assert.deepEqual(mesh.instanceMatrix.array, restored.children[index].instanceMatrix.array)
  }
})
