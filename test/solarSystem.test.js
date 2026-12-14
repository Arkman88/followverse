import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { PerspectiveCamera, Scene, Vector3 } from 'three'

import { environment } from '../src/world/environment.js'
import { orbit } from '../src/world/orbit.js'
import { solarSystem, sunlight } from '../src/world/solarSystem.js'
import { regions, size } from '../src/world/regions.js'

test('The light stays aligned with the visible Sun at every zoom and the Moon orbits Earth', () => {
  const scene = new Scene()
  const update = solarSystem(scene)
  const light = scene.children.find(child => child.isDirectionalLight)
  const sun = scene.children.find(child => child.isMesh && child.material.isMeshBasicMaterial)
  const moon = scene.children.find(child => child.isMesh && child.material.isMeshStandardMaterial)
  const camera = new PerspectiveCamera(43, 16 / 9, .08, 7000)
  const nav = orbit(camera, null)
  const first = new Vector3()
  const projected = new Vector3()
  let visible = false

  update(455, 0, camera.position)
  first.copy(moon.position)
  for (let i = 0; i < 72; i++) {
    const altitude = i % 2 ? 455 : 8
    const direction = new Vector3()

    nav.proxy.position.setFromSphericalCoords(altitude, 1.46, i * Math.PI / 36)
    nav.update(1 / 60)
    update(altitude, i * 3, camera.position, Date.UTC(2026, 2, 20, 9))
    direction.subVectors(light.position, light.target.position)
    assert.ok(direction.angleTo(sun.position) < 1e-6)
    assert.ok(Math.abs(moon.position.length() - first.length()) < 1e-6)
    projected.copy(sun.position).project(camera)
    if (altitude === 455 && Math.abs(projected.x) < .9 && Math.abs(projected.y) < .9 && projected.z < 1) {
      const radial = Math.hypot(projected.x * camera.aspect, projected.y)

      visible ||= radial > .92
    }
  }
  assert.ok(visible)
  assert.ok(first.distanceTo(moon.position) > size)
})

test('Night sky and haze are darker than daylight at the same altitude', () => {
  const scene = new Scene()
  const sky = environment(scene).update
  const point = sunlight.clone().multiplyScalar(size + 6)
  const day = scene.background.clone()

  sky(6, 0, point)
  day.copy(scene.background)
  sky(6, 0, point.negate())
  assert.ok(scene.background.b < day.b * .1)
  assert.ok(scene.fog.color.b < day.b * .1)
})

test('Daylight follows Moscow time at the first village even when simulation time is paused', () => {
  const scene = new Scene()
  const update = solarSystem(scene)
  const { axis } = regions[0]
  const noon = Date.UTC(2026, 2, 20, 9)
  const hour = 3600000

  for (const [hours, expected] of [[0, 1], [6, 0], [12, -1], [18, 0], [24, 1]]) {
    update(455, 0, axis, noon + hours * hour)
    assert.ok(Math.abs(sunlight.dot(axis) - expected * Math.hypot(axis.x, axis.z)) < .01)
  }
  update(455, 0, axis, Date.UTC(2026, 5, 21, 9))
  assert.ok(sunlight.y > .39)
  update(455, 0, axis, Date.UTC(2026, 11, 21, 9))
  assert.ok(sunlight.y < -.39)
})

test('Sunset warms local lighting without tinting the whole planet', () => {
  const scene = new Scene()
  const update = solarSystem(scene)
  const light = scene.children.find(child => child.isDirectionalLight)
  const { axis } = regions[0]
  const sunset = Date.UTC(2026, 2, 20, 15)
  const neutral = light.color.clone()

  update(8, 0, axis, sunset)
  assert.ok(light.color.b < neutral.b)
  update(455, 0, axis, sunset)
  assert.ok(light.color.equals(neutral))
})
