import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Group } from 'three'

import { createValley } from '../src/app/valley.js'
import { development } from '../src/valley/development.js'
import { addResident, advance } from '../src/valley/life.js'
import { workplaces } from '../src/valley/workplaces.js'
import { regions } from '../src/world/regions.js'

test('All ten improvements add details on their original plots and restore from counters alone', () => {
  for (const water of [false, true]) {
    const growth = development(water, { level: 15 }, 'coast')
    const scene = new Group()
    const update = workplaces(scene, { growth, residents: [], water })
    const restored = new Group()
    const saved = development(water, { level: 25, experience: 187 }, 'coast')

    update()
    for (const project of growth.plan.slice(15)) {
      const before = scene.children.reduce((sum, mesh) => sum + mesh.count, 0)
      const first = growth.plan[project.plot]

      growth.level++
      update()
      assert.equal(project.model, first.model)
      assert.equal(project.x, first.x)
      assert.equal(project.z, first.z)
      assert.ok(scene.children.reduce((sum, mesh) => sum + mesh.count, 0) > before)
    }
    workplaces(restored, { growth: saved, residents: [], water })()
    assert.equal(saved.symbol, growth.symbol)
    assert.equal(saved.accent, growth.accent)
    for (const [index, mesh] of scene.children.entries()) {
      const copy = restored.children[index]
      const { count } = mesh

      assert.equal(copy.count, count)
      assert.deepEqual(copy.instanceMatrix.array.slice(0, count * 16), mesh.instanceMatrix.array.slice(0, count * 16))
      assert.deepEqual(copy.instanceColor.array.slice(0, count * 3), mesh.instanceColor.array.slice(0, count * 3))
    }
  }
})

test('Inland and coastal scenes fit their buffers through construction, ceremonies and sleep', () => {
  for (const maritime of [false, true]) {
    const { axis, floor, water, coastAngle } = regions.find(region => region.maritime === maritime)
    const growth = development(maritime, { level: 11 })
    const residents = []
    const region = { axis, floor, growth, residents, water, maritime, coastAngle }
    const { root, update } = createValley(region)
    const eye = root.position.clone().addScaledVector(axis, 9)

    for (let i = 0; i < 25; i++) {
      addResident(residents, 'resident' + i, water).region = region
    }
    for (const [level, minutes] of [[11, 600], [12, 1150], [25, 600], [25, 1340], [25, 610]]) {
      growth.level = level
      advance(residents, .1, minutes, true)
      if (level === 25 && minutes === 600) {
        for (const [i, person] of residents.entries()) {
          const { mood, model } = growth.plan[i]

          person.mood = mood
          person.work = model
          person.wait = 3
        }
      }
      update(eye, minutes)
      root.traverse(mesh => {
        if (mesh.isInstancedMesh) {
          const { count, instanceMatrix } = mesh

          assert.ok(count <= instanceMatrix.count)
          assert.ok(instanceMatrix.array.subarray(0, count * 16).every(Number.isFinite))
        }
      })
    }
  }
})
