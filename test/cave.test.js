import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Group, PerspectiveCamera, Vector3 } from 'three'

import { handwriting } from '../src/cave/handwriting.js'
import { groundRadius } from '../src/world/biomes.js'
import { caveFootprints } from '../src/cave/caveFootprints.js'
import { caveTorches } from '../src/cave/caveTorches.js'
import { caveEntrance } from '../src/cave/caveEntrance.js'
import { CEILING, WALL_COUNT, wallLayout } from '../src/cave/wallLayout.js'
import { orbit } from '../src/world/orbit.js'
import { metersAt } from '../src/world/terrain.js'

test('Cave flight can be interrupted and opens once at the entrance', () => {
  const { axis, target } = caveEntrance()
  const camera = new PerspectiveCamera()
  const navigation = orbit(camera, null)
  let visits = 0
  const enter = () => {
    const { x, y } = target.clone().project(camera)

    assert.ok(Math.hypot(x, y) < .001)
    visits++
  }

  assert.ok(metersAt(axis) > 0)
  navigation.fly(target, 1.85, target, enter)
  navigation.update(.1)
  navigation.hold()
  navigation.update(5)
  assert.equal(visits, 0)
  navigation.fly(target, 1.85, target, enter)
  for (let i = 0; i < 60; i++) {
    navigation.update(.1)
  }
  assert.equal(visits, 1)
  assert.ok(camera.position.distanceTo(target) < 2)
})

test('Cave inscriptions stay separate on the walls as the population grows', () => {
  for (const total of [1, 6, 10, 11, 51, 80, 500, 1000]) {
    const walls = new Map()

    for (let index = 0; index < total; index++) {
      const { wall, x, y, width, height, angle } = wallLayout(total, index)
      const marks = walls.get(wall) ?? []

      assert.ok(x >= width / 2 && x + width / 2 <= 1)
      assert.ok(y >= height / 2 && y + height / 2 <= 1)
      assert.ok(marks.every(mark =>
        Math.abs(x - mark.x) >= (width + mark.width) / 2 ||
        Math.abs(y - mark.y) >= (height + mark.height) / 2
      ))
      if (wall === CEILING) {
        const edgeX = Math.abs(x - .5) + width / 2
        const edgeY = Math.abs(y - .5) + height / 2

        assert.ok(Math.hypot(edgeX, edgeY) < .4)
      }
      marks.push({ x, y, width, height, angle })
      walls.set(wall, marks)
    }
    if (total === 80) {
      const marks = [...walls.values()].flat()

      assert.ok(marks.some(({ angle }) => angle > .25))
      assert.ok(marks.some(({ angle }) => angle < -.25))
      assert.equal(walls.get(CEILING).length, 8)
      assert.ok([...walls.values()].every(marks => marks.length === 8))
    }
    assert.equal(walls.size, Math.min(total, WALL_COUNT))
  }
})

test('Each nickname keeps its handwriting across changes in population and order', () => {
  const names = Array.from({ length: 80 }, (_, index) => 'житель_' + index)
  const styles = names.map(handwriting)
  const charcoal = styles.filter(({ color, pale }) => pale === false && color !== '#692618')

  assert.deepEqual(['new', ...names.toReversed()].map(handwriting).slice(1).reverse(), styles)
  assert.ok(new Set(styles.map(({ family }) => family)).size >= 4)
  assert.ok(new Set(styles.map(({ color }) => color)).size >= 4)
  assert.ok(charcoal.length > names.length / 2)
  assert.equal(handwriting('Ира.a_5').letters.map(({ letter }) => letter).join(''), '@Ира.a_5')
})

test('The trail follows the terrain toward the cave without extending its click target', () => {
  const { root } = caveEntrance()
  const { geometry: { attributes: { position } }, parent } = caveFootprints(root)
  const point = new Vector3()

  assert.equal(parent, null)
  assert.ok(position.count > 0)
  for (let i = 0; i < position.count; i++) {
    const radius = point.fromBufferAttribute(position, i).length()
    const clearance = radius - groundRadius(point.normalize())

    assert.ok(clearance > 0 && clearance < .05)
    assert.ok(root.worldToLocal(point.multiplyScalar(radius)).z > 3.8)
  }
})

test('Two torch lights flicker independently on opposite sides of the cave exit', () => {
  const exit = new Group()
  const torches = caveTorches(exit)
  const lights = exit.children.filter(child => child.isPointLight)

  torches.update(0)
  assert.equal(lights.length, 2)
  assert.ok(lights[0].position.x < 0 && lights[1].position.x > 0)
  assert.notEqual(lights[0].intensity, lights[1].intensity)
  for (const light of lights) {
    const { intensity } = light

    torches.update(light.position.x + 2)
    assert.ok(light.intensity > 0)
    assert.notEqual(light.intensity, intensity)
  }
  torches.dispose()
})
