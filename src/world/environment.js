import { BufferGeometry, Color, Float32BufferAttribute, FogExp2, MathUtils, Points, PointsMaterial, Vector3 } from 'three'

import { atmosphere } from './atmosphere.js'
import { forest } from './forest.js'
import { cloudHeight, cloudLayer } from './cloudLayer.js'
import { planet } from './planet.js'
import { globeScale, size } from './regions.js'
import { sunlight } from './solarSystem.js'
import { understory } from './understory.js'

export const environment = scene => {
  const clearTrees = forest(scene)
  const clouds = cloudLayer()
  const glow = atmosphere(scene)
  const details = understory(scene)
  const stars = new BufferGeometry()
  const coords = new Float32Array(9000)
  const point = new Vector3()
  const axis = new Vector3()
  const space = new Color(0x07152f)
  const dusk = new Color(0xff985b)
  const violet = new Color(0x86519e)
  const horizon = new Color()
  const blue = new Color(0x8fd8fa)

  scene.background = space.clone()
  scene.fog = new FogExp2(0xc1e6ee, 0)
  for (let i = 0; i < coords.length; i += 3) {
    point.randomDirection().multiplyScalar(3600 * globeScale).toArray(coords, i)
  }
  stars.setAttribute('position', new Float32BufferAttribute(coords, 3))
  scene.add(new Points(stars, new PointsMaterial({ size: 1.4, sizeAttenuation: false })))
  scene.add(clouds)
  planet.castShadow = true
  planet.receiveShadow = true
  const update = (altitude, time, cameraPosition) => {
    const distance = cameraPosition.length()
    const height = distance - size
    const air = 1 - MathUtils.smoothstep(height, 12, 52)
    const solarHeight = axis.copy(cameraPosition).divideScalar(distance || 1).dot(sunlight)
    const daylight = MathUtils.smoothstep(solarHeight, -.14, .24)
    const twilight = 1 - MathUtils.smoothstep(Math.abs(solarHeight), 0, .22)

    glow(axis, distance, daylight)
    horizon.copy(space).lerp(blue, daylight)
      .lerp(violet, twilight * .68)
      .lerp(dusk, twilight * MathUtils.smoothstep(solarHeight, -.15, .035) * .82)
    scene.background.copy(space).lerp(horizon, air)
    scene.fog.color.copy(horizon).lerp(dusk, twilight * .32)
    scene.fog.density = air * .018
    clouds.rotation.y = time * .005 / globeScale
    clouds.material.opacity = MathUtils.lerp(.09, .56, MathUtils.smoothstep(Math.abs(height - cloudHeight), 0, 10))
    details(axis, altitude)
  }
  return { update, clearTrees }
}
