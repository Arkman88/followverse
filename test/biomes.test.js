import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { PerspectiveCamera, Raycaster, Scene, Vector3 } from 'three'

import { groundRadius } from '../src/world/biomes.js'
import { environment } from '../src/world/environment.js'
import { orbit } from '../src/world/orbit.js'
import { planet } from '../src/world/planet.js'
import { size } from '../src/world/regions.js'

test('Close zoom approaches the horizon and clears the rendered terrain', () => {
  const camera = new PerspectiveCamera()
  const nav = orbit(camera, null)
  const eye = new Vector3()
  const sight = new Vector3()
  const ray = new Raycaster()

  for (let i = 0; i < 12; i++) {
    const axis = new Vector3().setFromSphericalCoords(1, .3 + .2 * i, i * 2.4)

    nav.proxy.position.copy(axis).multiplyScalar(2)
    nav.update(.016)
    eye.copy(camera.position).normalize()
    ray.set(eye.clone().multiplyScalar(250), eye.clone().negate())
    const [hit] = ray.intersectObject(planet)

    assert.ok(Math.abs(hit.point.length() - groundRadius(eye)) < .001)
    assert.ok(camera.position.length() - hit.point.length() > 1.5)
    assert.ok(Math.abs(camera.getWorldDirection(sight).dot(eye)) < .6)
  }
})

test('Clouds remain outside the planet and air replaces the space background during descent', () => {
  const scene = new Scene()
  const update = environment(scene).update
  const point = new Vector3(0, 0, size + 450)
  const clouds = scene.children.find(mesh => mesh.isMesh && mesh.material.transparent)
  const center = new Vector3()
  const { geometry: { attributes: { position } } } = clouds

  update(450, 0, point)
  assert.equal(scene.fog.density, 0)
  for (let i = 0; i < position.count; i++) {
    center.fromBufferAttribute(position, i)
    assert.ok(center.length() > size + 25 && center.length() < size + 30)
  }
  update(2, 5, point.setLength(size + 2))
  assert.ok(scene.fog.density > 0)
  assert.ok(clouds.visible)
})

test('Click descent keeps the horizon upright in both hemispheres and across a pole', () => {
  const camera = new PerspectiveCamera()
  const nav = orbit(camera, null)
  const previous = camera.quaternion.clone()
  const screenUp = new Vector3()
  const destination = new Vector3()

  for (const latitude of [-60, 40, 85]) {
    const angle = latitude * Math.PI / 180

    destination.set(0, Math.sin(angle), Math.cos(angle))
    nav.proxy.position.copy(destination).multiplyScalar(455)
    nav.update(1 / 60)
    if (latitude === 85) {
      destination.z *= -1
    }
    nav.fly(destination, 2.4)
    for (let frame = 0; frame < 240; frame++) {
      previous.copy(camera.quaternion)
      nav.update(1 / 60)
      assert.ok(previous.angleTo(camera.quaternion) < .25, 'sudden rotation at latitude ' + latitude)
    }
    screenUp.set(0, 1, 0).applyQuaternion(camera.quaternion)
    assert.ok(screenUp.dot(destination) > .8)
  }
})

test('Manual rotation keeps latitude fixed before and after a flight', () => {
  const nav = orbit(new PerspectiveCamera(), null)
  const { controls, proxy } = nav
  const destination = new Vector3(1, -.6, .5).normalize()

  nav.update(1 / 60)
  for (const altitude of [455, 38]) {
    const latitude = proxy.position.y / proxy.position.length()
    const longitude = controls.getAzimuthalAngle()

    proxy.position.setFromSphericalCoords(altitude, .4, longitude + .7)
    controls.update()
    assert.ok(Math.abs(proxy.position.y / proxy.position.length() - latitude) < 1e-8)
    assert.ok(Math.abs(controls.getAzimuthalAngle() - longitude) > .6)
    assert.ok(Math.abs(proxy.position.length() - altitude) < 1e-8)
    nav.fly(destination, 38)
    for (let i = 0; i < 240; i++) {
      nav.update(1 / 60)
    }
    assert.ok(proxy.position.angleTo(destination) < 1e-6)
  }
})

test('Mouse and touch drags keep the globe axis steady and stop on release', () => {
  for (const pointerType of ['mouse', 'touch']) {
    const canvas = Object.assign(new EventTarget(), {
      style: {}, clientHeight: 800, getRootNode: () => canvas,
      setPointerCapture() {}, releasePointerCapture() {}
    })
    const camera = new PerspectiveCamera()
    const nav = orbit(camera, canvas)
    const send = (type, x, y) => {
      canvas.dispatchEvent(Object.assign(new Event(type), {
        pointerType, pointerId: 1, button: 0, clientX: x, clientY: y, pageX: x, pageY: y
      }))
      nav.update(1 / 60)
    }
    const start = new Vector3()
    const axis = new Vector3(0, 1, 0)
    const pole = new Vector3()
    const end = new Vector3()

    nav.update(1 / 60)
    camera.updateMatrixWorld()
    start.copy(camera.position)
    pole.copy(axis).multiplyScalar(size).project(camera)
    send('pointerdown', 100, 100)
    send('pointermove', 100, 500)
    assert.ok(camera.position.distanceTo(start) < 1e-6)
    send('pointermove', 720, 200)
    send('pointerup', 720, 200)
    end.copy(camera.position)
    assert.ok(end.distanceTo(start) > 100)
    assert.ok(Math.abs(start.length() - end.length()) < 1e-6)
    for (let frame = 0; frame < 120; frame++) {
      nav.update(1 / 60)
      assert.ok(end.distanceTo(camera.position) < 1e-6)
      assert.ok(axis.clone().multiplyScalar(size).project(camera).distanceTo(pole) < 1e-6)
    }
    nav.controls.dispose()
  }
})
