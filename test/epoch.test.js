import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Group } from 'three'

import { createValley } from '../src/app/valley.js'
import { regions } from '../src/world/regions.js'
import { hearth } from '../src/valley/layout.js'
import { walkMap } from '../src/valley/walkMap.js'
import { speechText } from '../src/app/speechText.js'
import { epochClock } from '../src/app/epochClock.js'
import { antiquityProgress } from '../src/valley/antiquityProgress.js'
import { crowd } from '../src/valley/crowd.js'
import { describeGrowth, development } from '../src/valley/development.js'
import { workplaces } from '../src/valley/workplaces.js'
import { housing } from '../src/valley/housing.js'

test('The transition lasts one hour of real time including time away', () => {
  const start = Date.parse('2026-12-18T12:00:00Z')

  assert.equal(antiquityProgress(start - 1), 0)
  assert.equal(antiquityProgress(start), 0)
  assert.equal(antiquityProgress(start + 1800000), .5)
  assert.equal(antiquityProgress(start + 3600000), 1)
  assert.equal(antiquityProgress(start + 86400000), 1)
})

test('Moscow countdown switches from waiting to the transition and resumes on reload', () => {
  const clock = epochClock()
  const start = Date.parse('2026-12-18T15:00:00+03:00')

  assert.equal(clock.update(start - 1000), 0)
  assert.equal(clock.countdown(), 'До старта в 15:00 МСК · 00:01')
  assert.equal(clock.update(start), 0)
  assert.equal(clock.countdown(), 'До Античности · 1:00:00')
  assert.equal(epochClock().update(start + 1800000), .5)
  assert.equal(epochClock().update(start + 3600000), 1)
})

test('Upgraded homes match a direct load on inland and coastal sites, including ongoing construction', () => {
  for (const coastal of [false, true]) {
    const region = { growth: development(coastal) }
    const render = ancient => {
      const scene = new Group()
      const homes = housing(scene, region, Number(ancient), coastal)
      const matrices = []

      homes.construct(48)
      if (ancient === false) {
        homes.upgrade(.5)
        homes.upgrade(1)
      }
      homes.construct(80)
      scene.traverse(mesh => {
        if (mesh.isInstancedMesh) {
          matrices.push(mesh.instanceMatrix.array.slice(0, mesh.count * 16))
        }
      })
      return matrices
    }

    assert.deepEqual(render(false), render(true))
  }
})

test('Both garments coexist halfway through and picking still identifies each resident', () => {
  const people = Array.from({ length: 12 }, (_, id) => ({
    id, name: String(id), x: id * 3, z: 0, angle: 0, wait: 1, water: false
  }))
  const { draw, targets, ownerIndex } = crowd(new Group())
  const [, tunics, hides] = targets
  const owners = []

  draw(people, 0, undefined, 0)
  assert.equal(hides.count, people.length)
  draw(people, 1, undefined, .5)
  assert.ok(tunics.count > 0 && hides.count > 0)
  for (const object of [tunics, hides]) {
    for (let instanceId = 0; instanceId < object.count; instanceId++) {
      const index = ownerIndex({ object, instanceId })

      owners.push(index)
      assert.equal(object.instanceMatrix.array[instanceId * 16 + 12], people[index].x)
    }
  }
  assert.deepEqual(owners.sort((a, b) => a - b), people.map(({ id }) => id))
  draw(people, 2, undefined, 1)
  assert.equal(tunics.count, people.length)
  assert.equal(hides.count, 0)
})

test('Residents acquire words, phrases and full speech at different times', () => {
  const encounter = { partner: 2, word: 'Рыба!', phrase: 'Кефаль идёт!', text: 'Кефаль идёт к берегу!' }

  assert.notEqual(speechText(encounter, 0, 1 / 6), encounter.word)
  assert.equal(speechText(encounter, 1, 1 / 6), encounter.word)
  assert.equal(speechText(encounter, 0, .5), encounter.word)
  assert.equal(speechText(encounter, 1, .5), encounter.phrase)
  assert.equal(speechText(encounter, 0, 5 / 6), encounter.phrase)
  assert.equal(speechText(encounter, 1, 5 / 6), encounter.text)
})

test('Developed cities reveal projects during the hour without changing saved construction', () => {
  const scene = new Group()
  const growth = development(false, { level: 14, progress: 120, experience: 1860 })
  const update = workplaces(scene, { growth, water: false })
  const counts = () => scene.children.map(mesh => mesh.count)
  const clock = epochClock()
  const start = Date.parse('2026-12-18T15:00:00+03:00')
  const restored = new Group()

  update(clock.update(start - 1))
  const village = counts()

  assert.ok(village.every(count => count > 0))
  update(clock.update(start))
  assert.deepEqual(counts(), village)
  update(clock.update(start + 1800000))
  const halfway = counts()

  assert.ok(halfway[0] > village[0])
  assert.deepEqual(halfway.slice(3), [0, 1, 0])
  update(clock.update(start + 3600000))
  assert.ok(counts()[0] > halfway[0])
  workplaces(restored, { growth, water: false })(1)
  assert.deepEqual(counts().slice(3), [0, 0, 0])
  assert.deepEqual(counts().slice(0, 3), restored.children.map(mesh => mesh.count))
  assert.equal(growth.level, 14)
  assert.equal(growth.progress, 120)
})

test('The village fire flickers beside the plaza and leaves its centre open', () => {
  const region = regions[3]
  const { root, update } = createValley(region, 0)
  const map = walkMap([], region, false)
  const light = root.getObjectByProperty('isPointLight', true)

  update(root.position, 0)
  const start = light.intensity

  assert.ok(start > 0)
  assert.equal(map.canStand(hearth.x, hearth.z), false)
  update(root.position, .4)
  assert.notEqual(light.intensity, start)
})

test('Stone and antique workshops share buffers at every construction level', () => {
  for (const water of [false, true]) {
    const scene = new Group()
    const growth = development(water)
    const update = workplaces(scene, { growth, water })

    for (let level = 1; level <= growth.plan.length; level++) {
      growth.level = level
      for (let step = 0; step <= 16; step++) {
        update(step / 16)
        for (const mesh of scene.children) {
          assert.ok(mesh.count <= mesh.instanceMatrix.count)
        }
      }
    }
  }
})

test('Growth labels follow each rendered plot and keep the current construction counter', () => {
  const growth = development(false, { level: 18, progress: 84 })
  const region = { growth, residents: Array(15) }
  const before = describeGrowth(region, 0)
  const during = describeGrowth(region, 8 / 16)
  const after = describeGrowth(region, 1)

  assert.match(before, /Каменный алтарь → Барабаны племени/)
  assert.doesNotMatch(before, /Центр провинции|Государственный склад|амфитеатр/)
  assert.match(during, /Государственный склад → Барабаны племени/)
  assert.match(after, /Центр провинции.*Государственный склад → Большой амфитеатр/)
  for (const text of [before, during, after]) {
    assert.match(text, /строительство 84 из 46000/)
  }
})
