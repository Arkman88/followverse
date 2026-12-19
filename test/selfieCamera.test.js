import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { PerspectiveCamera, Vector3 } from 'three'

import { selfieCamera } from '../src/app/selfieCamera.js'

test('Portrait crop retains the selected spectator and original viewpoint on wide and tall screens', () => {
  for (const aspect of [1.8, .45, 9 / 16]) {
    const camera = new PerspectiveCamera(43, aspect, .08, 7000)
    const up = new Vector3(0, 1, 0)

    camera.position.set(3, 450, -4)
    camera.lookAt(2, 443, -8)
    camera.updateMatrixWorld()
    for (const x of [-.94, 0, .91]) {
      const point = new Vector3(x, .85, .97).unproject(camera)
      const position = point.clone().addScaledVector(up, -.55)
      const portrait = selfieCamera(camera, { position, up, labelHeight: 1 }, 9 / 16)
      const projected = point.clone().project(portrait)
      const { elements } = portrait.projectionMatrix

      assert.ok(Math.max(Math.abs(projected.x), Math.abs(projected.y)) < 1)
      assert.ok(portrait.position.equals(camera.position))
      assert.ok(portrait.quaternion.equals(camera.quaternion))
      assert.ok(Math.abs(elements[5] / elements[0] - 9 / 16) < 1e-8)
      assert.equal(camera.view, null)
    }
  }
})
