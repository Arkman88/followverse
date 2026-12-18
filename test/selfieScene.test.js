import { test } from 'node:test'
import { equal, ok } from 'node:assert/strict'
import { Box3 } from 'three'

import { selfieScene } from '../src/app/selfieScene.js'
import { ANTIQUITY_START_MS, TRANSITION_MS } from '../src/valley/antiquityProgress.js'
import { night } from '../src/valley/schedule.js'

test('a sleeping resident poses upright without changing world state', () => {
  const person = Object.freeze({
    id: 12, name: 'alex', region: { growth: { roofSides: 12 } }, water: false,
    period: night, wait: 100, x: 18, z: 9, angle: Math.PI
  })
  const { scene, dispose } = selfieScene(person, {}, 1)
  const bounds = new Box3()

  for (const child of scene.children) {
    if (child.isInstancedMesh && child.count > 0) {
      bounds.expandByObject(child)
    }
  }

  try {
    ok(bounds.min.y < .1 && bounds.max.y > .9)
    ok(bounds.min.x < 0 && bounds.max.x > .3)
    ok(bounds.min.z > -.4 && bounds.max.z < .4)
    equal(person.period, night)
  } finally {
    dispose()
  }
})

test('selfies replace huts in stages and keep the lit hearth behind the resident', () => {
  const person = { id: 5, name: 'eva', water: false, region: { growth: { roofSides: 12 } } }

  for (const [offset, houses] of [[-1, 0], [TRANSITION_MS / 2, 1], [TRANSITION_MS, 2]]) {
    const { scene, dispose } = selfieScene(person, {}, ANTIQUITY_START_MS + offset)
    const lights = scene.getObjectsByProperty('isPointLight', true)
    const meshes = scene.getObjectsByProperty('isInstancedMesh', true)
    const masonry = meshes.filter(({ geometry, count }) => geometry.type === 'BoxGeometry' && count > 0)

    try {
      equal(masonry.length, houses)
      equal(lights.length, 1)
      ok(lights[0].intensity > 0)
      ok(lights[0].parent.position.z < 0)
    } finally {
      dispose()
    }
  }
})
