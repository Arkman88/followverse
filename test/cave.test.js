import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { Group, Mesh, MeshBasicMaterial, PerspectiveCamera, Raycaster, Vector3 } from 'three'

import { exitArch, EXIT_DISTANCE, PASSAGE_LENGTH } from '../src/cave/exitArch.js'
import { engravedStone } from '../src/cave/engravedStone.js'
import { firstResidents } from '../src/cave/firstResidents.js'
import { handwriting } from '../src/cave/handwriting.js'
import { groundRadius } from '../src/world/biomes.js'
import { caveDebris } from '../src/cave/caveDebris.js'
import { caveFootprints } from '../src/cave/caveFootprints.js'
import { caveTorches, torchHeight, torchOffset } from '../src/cave/caveTorches.js'
import { caveEntrance } from '../src/cave/caveEntrance.js'
import { EYE_HEIGHT, EXIT_ANGLE, WALL_ARC, WALL_BOTTOM, stoneLayout } from '../src/cave/stoneLayout.js'
import { orbit } from '../src/world/orbit.js'
import { metersAt } from '../src/world/terrain.js'

test('Cave flight can be interrupted and opens once at the entrance', () => {
  const { axis, target, approach, root } = caveEntrance()
  const camera = new PerspectiveCamera()
  const navigation = orbit(camera, null)
  let visits = 0
  const enter = () => {
    const { x, y } = target.clone().project(camera)

    assert.ok(Math.hypot(x, y) < .001)
    visits++
  }

  root.updateMatrixWorld(true)
  assert.ok(metersAt(axis) > 0)
  navigation.fly(target, 1.85, target, enter, approach)
  navigation.update(.1)
  navigation.hold()
  navigation.update(5)
  assert.equal(visits, 0)
  navigation.fly(target, 1.85, target, enter, approach)
  for (let i = 0; i < 60; i++) {
    navigation.update(.1)
    if (camera.position.distanceTo(target) < approach.distance - .1) {
      const ray = new Raycaster(camera.position, camera.getWorldDirection(new Vector3()))

      assert.ok(ray.intersectObject(root)[0].distance > camera.position.distanceTo(target) + 3)
    }
  }
  assert.equal(visits, 1)
  assert.ok(camera.position.distanceTo(target) < 2)
})

test('Later arrivals never appear in the cave, including after reopening the world', () => {
  const people = Array.from({ length: 87 }, (_, id) => ({ name: 'resident_' + id }))
  const snapshot = firstResidents(people)

  people.push({ name: 'later' })
  assert.equal(snapshot.length, 87)
  assert.equal(snapshot.at(-1).name, 'resident_86')
  assert.deepEqual(firstResidents(structuredClone(people)), snapshot)
  assert.equal(people.length, 88)
})

test('Names occupy separate patches on natural surfaces as residents arrive', () => {
  for (const total of [0, 1, 6, 18, 80, 87, 500, 1000]) {
    const layouts = stoneLayout(total)
    const names = layouts.flatMap(({ marks }) => marks.map(({ id }) => id))

    assert.deepEqual(names.sort((a, b) => a - b), Array.from({ length: total }, (_, i) => i))
    for (const { marks } of layouts) {
      for (const { x, y, w, h, id } of marks) {
        assert.ok(marks.every(other => other.id === id ||
          Math.abs(other.x - x) >= (other.w + w) / 2 || Math.abs(other.y - y) >= (other.h + h) / 2))
      }
    }
    if (total === 87) {
      assert.ok(layouts.every(({ marks }) => marks.length > 0))
      assert.ok(layouts[0].marks.some(({ y }) => WALL_BOTTOM + WALL_ARC * y > .9))
    }
  }
})

test('Each nickname keeps its handwriting across changes in population and order', () => {
  const names = Array.from({ length: 80 }, (_, index) => 'житель_' + index)
  const styles = names.map(handwriting)

  assert.deepEqual(['new', ...names.toReversed()].map(handwriting).slice(1).reverse(), styles)
  assert.ok(new Set(styles.map(({ family }) => family)).size >= 4)
  assert.ok(new Set(styles.map(({ color }) => color)).size >= 4)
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

test('Rock faces are recessed and visible from the eye without blocking the wall carvings', () => {
  const eye = new Vector3(0, EYE_HEIGHT, 0)
  const data = new Uint8Array(128 * 128 * 4).fill(190)
  const relief = { data, width: 128, height: 128 }
  const [shell, ...layouts] = stoneLayout(87)
  const direction = new Vector3()
  const ray = new Raycaster()
  const errors = []
  const debris = caveDebris(null)
  const { arch, aperture } = exitArch(null)

  data.fill(0, (64 * 128 + 64) * 4, (64 * 128 + 65) * 4)
  const stones = layouts.map(layout => engravedStone(layout, { relief, texture: null }))

  const obstacles = [...stones, debris, arch]

  arch.rotation.y = EXIT_ANGLE
  arch.translateZ(-EXIT_DISTANCE)
  arch.updateMatrixWorld()
  aperture.dispose()

  for (const stone of stones) {
    stone.updateMatrixWorld()
    assert.ok(stone.geometry.attributes.position.getZ(0) < -.009)
    stone.geometry.computeBoundingBox()
    assert.ok(stone.geometry.boundingBox.clone().applyMatrix4(stone.matrixWorld).min.y < 0)
  }
  for (const [i, layout] of [shell, ...layouts].entries()) {
    for (const { x, y, w, h, id } of layout.marks) {
      for (const dx of [-.5, 0, .5]) {
        for (const dy of [-.5, 0, .5]) {
          const u = x + w * dx
          const v = y + h * dy

          if (layout.wall) {
            direction.setFromSphericalCoords(1, Math.PI / 2 - WALL_BOTTOM - v * WALL_ARC,
              Math.PI - (u * Math.PI * 2 - EXIT_ANGLE))
          } else {
            direction.set((u - .5) * layout.width * .435 / .49, (v - .5) * layout.height * .48 / .49, 0)
            stones[i - 1].localToWorld(direction).sub(eye).normalize()
          }
          ray.set(eye, direction)
          const [hit] = ray.intersectObjects(obstacles)

          if (hit?.object !== stones[i - 1] || (hit && Math.hypot(hit.uv.x - u, hit.uv.y - v) > .09)) {
            errors.push([i, id, dx, dy, obstacles.indexOf(hit?.object) + 1])
          }
        }
      }
    }
  }
  for (const stone of obstacles) {
    stone.material.dispose()
    stone.geometry.dispose()
  }
  assert.deepEqual(errors, [])
})

test('A clear clickable passage runs through the vault between the torches', () => {
  const { arch, aperture } = exitArch(null)
  const hitArea = new Mesh(aperture, new MeshBasicMaterial({ visible: false }))
  const eye = new Vector3(0, EYE_HEIGHT, EXIT_DISTANCE)
  const through = (x, y) => new Raycaster(eye, new Vector3(x, y, 0).sub(eye).normalize())
  const relief = { data: new Uint8Array(4).fill(180), width: 1, height: 1 }
  const shell = engravedStone({ wall: true }, { texture: null, relief })
  const centre = new Raycaster(new Vector3(0, EYE_HEIGHT, 0),
    new Vector3(0, 0, -1).applyAxisAngle(new Vector3(0, 1, 0), EXIT_ANGLE))

  assert.equal(centre.intersectObject(shell).length, 0)
  assert.ok(through(0, 1.4).intersectObject(hitArea).length > 0)
  assert.equal(through(0, 1.4).intersectObject(arch).length, 0)
  assert.ok(through(0, 2.7).intersectObject(arch).length > 0)
  assert.equal(through(0, 2.7).intersectObject(hitArea).length, 0)
  for (const side of [-1, 1]) {
    const ray = through(side * torchOffset, torchHeight)
    const [stone] = ray.intersectObject(arch)

    assert.ok(stone.point.z < .34)
    assert.equal(ray.intersectObject(hitArea).length, 0)
  }
  arch.geometry.computeBoundingBox()
  assert.ok(arch.geometry.boundingBox.min.z <= -PASSAGE_LENGTH + .001)
  for (const mesh of [arch, hitArea, shell]) {
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
})
