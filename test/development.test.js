import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Group } from 'three'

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
    assert.equal(growth.level, 5)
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
    assert.ok(actions.has(water ? 'Плетёт канаты' : 'Лепит кувшин'))
    assert.ok(actions.has(water ? 'Развешивает улов' : 'Поливает грядки'))
    assert.ok(actions.has('Несёт материалы к костру'))
    for (let i = 0; i < 1500; i++) {
      advance(residents, .1, 1150)
      for (const { activity } of residents) {
        actions.add(activity)
      }
    }
    assert.ok(actions.has('Танцует у костра'))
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

    for (let i = 0; i < 200000; i++) {
      advance(residents, 1, 560)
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
