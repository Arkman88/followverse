import { BufferGeometry, Color, Float32BufferAttribute, FogExp2, MathUtils, Points, PointsMaterial, Vector3 } from 'three'

import { forest } from './forest.js'
import { cloudHeight, cloudLayer } from './cloudLayer.js'
import { planet } from './planet.js'
import { size } from './regions.js'
import { sunlight } from './solarSystem.js'
import { understory } from './understory.js'

export const environment = scene => {
  const clearTrees = forest(scene)
  const clouds = cloudLayer()
  const details = understory(scene)
  const stars = new BufferGeometry()
  const coords = new Float32Array(9000)
  const point = new Vector3()
  const axis = new Vector3()
  const space = new Color(0x07152f)
  const dusk = new Color(0xff9961)
  const horizon = new Color()
  const blue = new Color(0xa8def4)

  scene.background = space.clone()
  scene.fog = new FogExp2(0xc1e6ee, 0)
  for (let i = 0; i < coords.length; i += 3) {
    point.randomDirection().multiplyScalar(3600).toArray(coords, i)
  }
  stars.setAttribute('position', new Float32BufferAttribute(coords, 3))
  scene.add(new Points(stars, new PointsMaterial({ size: 1.4, sizeAttenuation: false })))
  scene.add(clouds)
  planet.castShadow = true
  planet.receiveShadow = true
  const update = (altitude, time, cameraPosition) => {
    const height = cameraPosition.length() - size
    const air = 1 - MathUtils.smoothstep(height, 12, 52)

    const solarHeight = axis.copy(cameraPosition).normalize().dot(sunlight)
    const daylight = MathUtils.smoothstep(solarHeight, -.14, .24)
    const twilight = 1 - MathUtils.smoothstep(Math.abs(solarHeight), 0, .14)

    horizon.copy(space).lerp(blue, daylight).lerp(dusk, twilight * .48)
    scene.background.copy(space).lerp(horizon, air)
    scene.fog.color.copy(horizon)
    scene.fog.density = air * .018
    clouds.rotation.y = time * .005
    clouds.material.opacity = .94 - .78 * (1 - MathUtils.smoothstep(Math.abs(height - cloudHeight), 0, 10))
    details(axis, altitude)
  }
  return { update, clearTrees }
}
