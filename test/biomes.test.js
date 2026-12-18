import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { PerspectiveCamera, Raycaster, Scene, Vector3 } from 'three'

import { groundRadius } from '../src/world/biomes.js'
import { cloudHeight } from '../src/world/cloudLayer.js'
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
    ray.set(eye.clone().multiplyScalar(size * 1.5), eye.clone().negate())
    const [hit] = ray.intersectObject(planet)

    assert.ok(Math.abs(hit.point.length() - groundRadius(eye)) < .001)
    assert.ok(camera.position.length() - hit.point.length() > 1.5)
    assert.ok(Math.abs(camera.getWorldDirection(sight).dot(eye)) < .6)
  }
})

test('Clouds remain outside the planet and air replaces the space background during descent', () => {
  const scene = new Scene()
  const { update } = environment(scene)
  const point = new Vector3(0, 0, size + 450)
  const clouds = scene.getObjectByName('clouds')
  const center = new Vector3()
  const { geometry: { attributes: { position, color } }, material } = clouds
  let transparentEdges = 0
  let peak = 0

  update(450, 0, point)
  assert.equal(scene.fog.density, 0)
  assert.ok(material.transparent && material.vertexColors)
  assert.equal(color.count, position.count)
  for (let i = 0; i < position.count; i++) {
    const opacity = color.getW(i) * material.opacity

    center.fromBufferAttribute(position, i)
    peak = Math.max(peak, opacity)
    if (opacity === 0) {
      transparentEdges++
    }
    if (Math.abs(center.y / center.length()) > .97) {
      assert.ok(opacity < .25)
    }
    assert.ok(center.length() > size + 25 && center.length() < size + 30)
  }
  assert.ok(transparentEdges > 0)
  assert.ok(peak > .2 && peak < .65)
  update(cloudHeight, 4, point.setLength(size + cloudHeight))
  assert.ok(material.opacity < peak)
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

test('Zooming out from either pole restores the initial tilt and keeps longitude', () => {
  for (const aspect of [.45, 1.8]) {
    // OrbitControls stops just short of the axis, where longitude is still defined.
    for (const pole of [1e-6, Math.PI - 1e-6]) {
      const camera = new PerspectiveCamera()
      const nav = orbit(camera, null)
      const { proxy, controls } = nav
      const initial = proxy.position.angleTo(new Vector3(0, 1, 0))
      const longitude = 1.3
      const previous = camera.quaternion.clone()
      let home

      nav.resize(aspect)
      home = nav.update(1 / 60)
      proxy.position.setLength(home * .5)
      nav.update(1 / 60)
      proxy.position.setFromSphericalCoords(home * .5, pole, longitude)
      nav.update(1 / 60)
      assert.ok(Math.abs(controls.getPolarAngle() - pole) < .00001)
      proxy.position.setLength(home)
      for (let i = 0; i < 90; i++) {
        previous.copy(camera.quaternion)
        nav.update(1 / 60)
        assert.ok(previous.angleTo(camera.quaternion) < .06)
      }
      assert.ok(Math.abs(controls.getPolarAngle() - initial) < 1e-6)
      assert.ok(Math.abs(controls.getAzimuthalAngle() - longitude) < 1e-6)
    }
  }
})

test('Mouse and touch lock latitude at overview and reach both poles when zoomed in', () => {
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
    nav.proxy.position.setLength(250)
    nav.update(1 / 60)
    send('pointerdown', 300, 400)
    for (let i = 1; i <= 4; i++) {
      send('pointermove', 300, 400 + i * 250)
    }
    assert.ok(nav.controls.getPolarAngle() < .00001)
    for (let i = 1; i <= 6; i++) {
      send('pointermove', 300, 1400 - i * 300)
    }
    send('pointerup', 300, -400)
    assert.ok(nav.controls.getPolarAngle() > Math.PI - .00001)
    nav.overview()
    for (let frame = 0; frame < 240; frame++) {
      nav.update(1 / 60)
    }
    assert.ok(camera.position.distanceTo(end) < 1e-5)
    nav.controls.dispose()
  }
})

test('Zooming out after a flight across the pole leaves north upright', () => {
  const camera = new PerspectiveCamera()
  const nav = orbit(camera, null)
  const home = nav.proxy.position.length()
  const north = new Vector3(0, 1, 0)
  const destination = new Vector3(0, 1, -.04).normalize()

  nav.proxy.position.set(0, 1, .04).setLength(180)
  nav.update(1 / 60)
  nav.fly(destination, 120)
  for (let frame = 0; frame < 100; frame++) {
    nav.update(1 / 60)
  }
  nav.proxy.position.setLength(home)
  for (let frame = 0; frame < 180; frame++) {
    nav.update(1 / 60)
  }
  north.projectOnPlane(nav.proxy.position).normalize()
  assert.ok(camera.up.dot(north) > .99999)
})
