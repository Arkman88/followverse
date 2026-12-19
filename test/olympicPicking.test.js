import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { PerspectiveCamera, Raycaster, Vector3 } from 'three'

import { pickTarget } from '../src/app/pickTarget.js'
import { delegation } from '../src/olympus/delegation.js'
import { gameScene } from '../src/olympus/gameScene.js'
import { summit } from '../src/olympus/layout.js'
import { olympus } from '../src/olympus/olympus.js'
import { pickVisitor } from '../src/olympus/pickVisitor.js'
import { regions } from '../src/world/regions.js'

test('Olympic picks keep resident identity when athletes and spectators exchange places', () => {
  const { root } = olympus()
  const camera = new PerspectiveCamera()
  const people = Array.from({ length: 10 }, (_, id) => ({ id, name: 'person' + id, region: regions[0], sprint: 720 }))
  const guests = delegation(root, camera, people)
  const scene = gameScene(root, camera, people)
  const visitors = { root, guests, scene }
  const ray = new Raycaster()
  const point = new Vector3()
  const stages = [[7, 3, 8, 0], [1, 6, 2, 9]]
  const down = new Vector3(0, -1, 0)

  camera.position.copy(summit).addScalar(8)
  for (const ids of stages) {
    const stage = { kind: 'sprint', title: 'Бег', athletes: ids.map(id => people[id]) }

    guests.draw(650, stage, true)
    scene.draw(stage, 4, true, guests.travelers)
    root.updateMatrixWorld(true)
    for (const person of people) {
      const { id } = person
      const visitor = guests.travelers[id]
      const lane = ids.indexOf(id)

      if (lane >= 0) {
        scene.athletes.headPosition(point, lane).add(summit)
        assert.match(visitor.status, /Участник/)
      } else {
        point.copy(visitor.position)
        assert.match(visitor.status, /Зритель/)
      }
      ray.set(point.addScaledVector(down, -2), down)
      const hit = pickTarget(ray, [], undefined, undefined, [], pickVisitor(ray, visitors))

      assert.equal(hit?.resident?.id, id)
      assert.equal(hit.resident, person)
    }
  }
  guests.draw(700, undefined, false)
  scene.group.visible = false
  assert.equal(pickVisitor(ray, visitors), null)
})

test('Only visible travelers can be picked across the globe at either level of detail', () => {
  const { root } = olympus()
  const camera = new PerspectiveCamera()
  const people = regions.slice(0, 4).map((region, id) => ({ id, region }))
  const guests = delegation(root, camera, people)
  const scene = gameScene(root, camera, people)
  const visitors = { root, guests, scene }
  const ray = new Raycaster()

  camera.position.copy(people[2].region.axis).multiplyScalar(369)
  guests.draw(0, undefined, true)
  root.updateMatrixWorld(true)
  for (const { id } of people) {
    const { position, up } = guests.travelers[id]

    ray.set(position.clone().addScaledVector(up, 15), up.clone().negate())
    assert.equal(pickVisitor(ray, visitors)?.resident, people[id])
    ray.set(position.clone().negate().multiplyScalar(1.2), up)
    assert.equal(pickTarget(ray, [], undefined, undefined, [], pickVisitor(ray, visitors)), null)
  }
})

test('A resident keeps the same hair, face and tunic walking, seated and competing', () => {
  const { root } = olympus()
  const camera = new PerspectiveCamera()
  const people = [Object.freeze({ id: 0, name: 'runner', region: regions[0], sprint: 710 })]
  const guests = delegation(root, camera, people)
  const scene = gameScene(root, camera, people)
  const { athletes } = scene
  const body = guests.group.children.find(({ geometry }) => geometry.type === athletes.mesh.geometry.type)
  const tunic = guests.group.children.find(({ geometry }) => geometry === athletes.garments.geometry)

  camera.position.copy(summit)
  scene.draw({ kind: 'sprint', athletes: people }, 4, false)
  for (const seconds of [460, 600]) {
    guests.draw(seconds, undefined, true)
    assert.equal(body.count, athletes.mesh.count)
    assert.equal(tunic.count, 1)
    assert.deepEqual(body.instanceColor.array, athletes.mesh.instanceColor.array)
    assert.deepEqual(tunic.instanceColor.array, athletes.garments.instanceColor.array)
  }
})
