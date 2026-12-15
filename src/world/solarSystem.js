import {
  AdditiveBlending, Color, DataTexture, DirectionalLight, HemisphereLight, LinearFilter, MathUtils,
  Mesh, MeshBasicMaterial, SphereGeometry, Sprite, SpriteMaterial, Vector3
} from 'three'

import { createMoon } from './moon.js'
import { globeScale, plateau, size } from './regions.js'

import { sunDirection } from './sunDirection.js'

export const sunlight = sunDirection(Date.now(), new Vector3())
const orbitAxis = new Vector3(1, 0, 0)
const orbitRadius = size * 6
const orbitPeriodSeconds = 900

const corona = () => {
  const width = 128
  const pixels = new Uint8Array(width * width * 4)
  const map = new DataTexture(pixels, width, width)
  const sprite = new Sprite(new SpriteMaterial({
    map, color: 0xffbb60, blending: AdditiveBlending, depthWrite: false, fog: false
  }))

  for (let i = 0; i < width * width; i++) {
    const x = (i % width + .5) / width - .5
    const y = (Math.floor(i / width) + .5) / width - .5
    const r = Math.hypot(x, y) * 2
    const glow = Math.min(1, .018 / (r * r + .001)) * Math.max(0, 1 - r) ** 2

    pixels.fill(255, i * 4, i * 4 + 3)
    pixels[i * 4 + 3] = Math.round(255 * glow)
  }
  map.magFilter = LinearFilter
  map.needsUpdate = true
  sprite.scale.setScalar(1600 * globeScale)
  return sprite
}

export const solarSystem = scene => {
  const sun = new Mesh(new SphereGeometry(88 * globeScale, 48, 32), new MeshBasicMaterial({ color: 0xfff7d1, fog: false }))
  const light = new DirectionalLight(0xffefd9, 3.25)
  const ambient = new HemisphereLight(0xb7d4ff, 0x94afff, .29)
  const noon = light.color.clone()
  const golden = new Color(0xffad69)
  const sky = ambient.color.clone()
  const reflected = new Color(0xffcfac)
  const axis = new Vector3()
  const moon = createMoon()
  const { shadow } = light
  let local = null

  sun.add(corona())
  light.castShadow = true
  shadow.mapSize.set(2048, 2048)
  shadow.normalBias = .045
  scene.add(sun, light, light.target, ambient, moon)

  return (altitude, time, cameraPosition, timestampMs = Date.now()) => {
    const angle = 2.28 + time * 2 * Math.PI / orbitPeriodSeconds
    const close = altitude < 60
    const direction = sunDirection(timestampMs, sunlight)
    const elevation = axis.copy(cameraPosition).normalize().dot(direction)
    const localLight = 1 - MathUtils.smoothstep(altitude, 38, 115)
    const warmth = localLight * (1 - MathUtils.smoothstep(Math.abs(elevation), 0, .34))
    const day = MathUtils.smoothstep(elevation, -.15, .25)

    light.color.copy(noon).lerp(golden, warmth)
    sun.material.color.copy(light.color)
    ambient.color.copy(sky).lerp(reflected, warmth * .55)
    ambient.intensity = .29 + localLight * (.08 + .26 * day + .1 * warmth)
    sun.position.copy(sunlight).multiplyScalar(3300 * globeScale)
    moon.position.set(Math.sin(angle), 0, Math.cos(angle)).applyAxisAngle(orbitAxis, .14).multiplyScalar(orbitRadius)
    moon.lookAt(0, 0, 0)
    if (local !== close) {
      const extent = close ? 32 : size + 40

      local = close
      Object.assign(shadow.camera, { left: -extent, right: extent, top: extent, bottom: -extent, far: 900 * globeScale })
      shadow.camera.updateProjectionMatrix()
    }
    light.target.position.copy(cameraPosition).setLength(close ? plateau : 0)
    light.position.copy(light.target.position).addScaledVector(sunlight, 450 * globeScale)
  }
}
