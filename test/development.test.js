import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Group, Matrix4 } from 'three'

import { contribute, development } from '../src/valley/development.js'
import { addResident, advance } from '../src/valley/life.js'
import { workplaces } from '../src/valley/workplaces.js'

const village = (count, water) => {
  const residents = []
  const region = { water, residents, growth: development(water) }

  for (let i = 0; i < count; i++) {
    addResident(residents, 'person' + i, water).region = region
  }
  return region
}

test('Population gates each project and the last delivery unlocks the workplace', () => {
  for (const water of [false, true]) {
    const region = village(1, water)
    const { growth, residents } = region
    const scene = new Group()
    const update = workplaces(scene, region)

    for (const project of growth.plan) {
      const { level } = growth

      residents.length = project.population - 1
      contribute(region)
      assert.equal(growth.progress, 0)
      residents.length++
      for (let i = 1; i < project.cost; i++) {
        contribute(region)
      }
      update()
      assert.equal(growth.level, level)
      contribute(region)
      update()
      assert.equal(growth.level, level + 1)
      assert.equal(growth.progress, 0)
    }
    for (const mesh of scene.children) {
      assert.ok(mesh.count <= mesh.instanceMatrix.count)
    }
    contribute(region)
    assert.equal(growth.level, 25)
  }
})

test('Daytime trips build different workplaces on land and water, with no deliveries overnight', () => {
  for (const water of [false, true]) {
    const { residents, growth } = village(8, water)
    const actions = new Set()

    for (let i = 0; i < 4800; i++) {
      advance(residents, .1, 560)
      for (const { activity } of residents) {
        actions.add(activity)
      }
    }
    assert.equal(growth.level, 2)
    assert.ok(actions.has(water ? 'Запечатывает амфоры для плавания' : 'Расписывает амфоры'))
    assert.ok(actions.has(water ? 'Взвешивает улов' : 'Расставляет корзины с оливками'))
    assert.ok(actions.has('Несёт материалы на площадь'))
    for (let i = 0; i < 1500; i++) {
      advance(residents, .1, 1150)
      for (const { activity } of residents) {
        actions.add(activity)
      }
    }
    assert.ok(actions.has('Танцует на площади'))
    advance(residents, .1, 1380, true)
    assert.ok(residents.every(person => person.mood === '😴'))
    assert.equal(growth.progress, 0)
  }
})

test('Reload restores completed projects and partial deliveries for each settlement', async () => {
  const records = new Map()
  const storage = {
    getItem: key => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, value)
  }

  Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true })
  const { regions } = await import('../src/world/regions.js')
  const { saveDevelopment, settle } = await import('../src/app/population.js')

  for (let i = 0; i < 8; i++) {
    settle('person' + i, { id: 524901, ancient: [40.3897, 49.6964] })
  }
  for (let i = 0; i < 9; i++) {
    contribute(regions[0])
  }
  saveDevelopment()
  for (const region of regions) {
    region.residents.length = 0
    region.growth = development(region.water)
  }
  await import('../src/app/population.js?restore')
  assert.equal(regions[0].growth.level, 1)
  assert.equal(regions[0].growth.progress, 3)
  assert.equal(regions[1].growth.progress, 0)
})

test('A lone resident unlocks every workplace and celebrates without population changes', () => {
  for (const water of [false, true]) {
    const region = village(1, water)
    const { residents, growth } = region
    const [person] = residents
    const activities = new Set()

    // A large time step covers a walk or a wait in one tick.
    const trips = growth.plan.reduce((total, project) => total + project.training + project.cost, 0)

    for (let i = 0; i < (trips + 800) * 4; i++) {
      advance(residents, 100, 560)
      if (growth.level === growth.plan.length) {
        activities.add(person.activity)
      }
    }
    assert.equal(residents.length, 1)
    assert.equal(residents[0], person)
    assert.ok(activities.has('Играет на барабане'))
    assert.ok(activities.has('Танцует с факелом'))
    assert.ok(activities.has('Показывает свои изделия'))
  }
})

test('Training survives reload and empty-handed arrivals cannot build', () => {
  const region = village(2, false)
  const { residents, growth } = region
  const [first, second] = residents

  advance(residents, .1, 560)
  while (growth.experience < growth.plan[0].training - 1) {
    contribute(region)
  }
  region.growth = development(false, JSON.parse(JSON.stringify(growth)))
  for (const person of [first, second]) {
    person.wait = 0
    advance([person], 100, 560)
  }
  first.wait = 0
  second.wait = 0
  advance(residents, 100, 560)
  assert.equal(region.growth.experience, growth.plan[0].training)
  assert.equal(region.growth.progress, 0)
})

test('Coordinates preserve local crafts and plots across upgrades and reloads', () => {
  for (const water of [false, true]) {
    const styles = new Set()
    const layouts = new Set()

    for (let i = 0; i < 32; i++) {
      const key = String(i)
      const saved = { level: 17, progress: 13, experience: 5000 }
      const growth = development(water, saved, key)
      const { plan, specialty } = growth
      const plots = new Set()

      assert.deepEqual(growth, development(water, saved, key))
      assert.equal(growth.progress, saved.progress)
      assert.equal(growth.level, saved.level)
      styles.add(specialty)
      layouts.add(plan.map(({ x, z }) => [x, z].join(',')).join('|'))
      for (const { plot, upgraded, x, z } of plan) {
        const position = [x, z].join(',')

        if (upgraded) {
          assert.equal(x, plan[plot].x)
          assert.equal(z, plan[plot].z)
        } else {
          assert.equal(plots.has(position), false)
          plots.add(position)
        }
      }
      assert.equal(plots.size, 15)
    }
    assert.equal(styles.size, 3)
    assert.ok(layouts.size > 20)
  }
})

test('Every specialty fits the instance buffers throughout construction and upgrades', () => {
  for (const water of [false, true]) {
    const seen = new Set()

    for (let i = 0; i < 32; i++) {
      const growth = development(water, { experience: 10000 }, String(i))
      const { specialty, plan } = growth

      if (seen.has(specialty) === false) {
        const scene = new Group()
        const update = workplaces(scene, { growth, water, residents: [] })

        seen.add(specialty)
        for (let level = 0; level <= plan.length; level++) {
          growth.level = level
          growth.progress = (plan[level]?.cost ?? 1) - 1
          update()
          for (const { count, instanceMatrix } of scene.children) {
            assert.ok(count <= instanceMatrix.count, specialty + ' ' + level)
            assert.ok(instanceMatrix.array.subarray(0, count * 16).every(Number.isFinite))
          }
        }
      }
    }
    assert.equal(seen.size, 3)
  }
})

test('Each early workplace appears on its assigned plot and survives a reload', () => {
  for (const water of [false, true]) {
    const scene = new Group()
    const growth = development(water)
    const update = workplaces(scene, { growth, water, residents: [] })
    const matrix = new Matrix4()

    for (const { x, z } of growth.plan.slice(0, 5)) {
      const before = scene.children.map(mesh => mesh.count)
      let added = 0

      growth.level++
      update()
      for (const [index, mesh] of scene.children.entries()) {
        for (let i = before[index]; i < mesh.count; i++) {
          mesh.getMatrixAt(i, matrix)
          const { elements } = matrix

          assert.ok(Math.hypot(elements[12] - x, elements[14] - z) < 1.3)
          added++
        }
      }
      assert.ok(added > 0)
    }
    const restored = new Group()
    const saved = { level: growth.level, progress: 7, experience: 14 }
    const loaded = development(water, saved)

    workplaces(restored, { growth: loaded, water, residents: [] })()
    assert.equal(loaded.progress, saved.progress)
    assert.equal(loaded.experience, saved.experience)
    for (const [index, mesh] of scene.children.entries()) {
      const copy = restored.children[index]

      assert.equal(copy.count, mesh.count)
      assert.deepEqual(copy.instanceMatrix.array, mesh.instanceMatrix.array)
      if (mesh.count > 0) {
        assert.deepEqual(copy.instanceColor.array, mesh.instanceColor.array)
      }
    }
  }
})
