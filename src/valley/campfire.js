import { LatheGeometry, MeshBasicMaterial, PointLight, Vector2 } from 'three'

import { batch } from './batch.js'
import { campSmoke } from './campSmoke.js'
import { fire } from './layout.js'

const profile = [
  new Vector2(0, 0), new Vector2(.82, .08), new Vector2(1, .25),
  new Vector2(.72, .52), new Vector2(.34, .74), new Vector2(0, 1)
]
export const STONE_COUNT = 13
const TONGUES = 9
const SPARKS = 9
const FLAME_PARTS = 1 + TONGUES + SPARKS
const stones = [0x70645f, 0x918475, 0x655c59, 0x847877]

export const campfire = (scene, ball, pole, scale) => {
  const { x, z } = fire
  const light = new PointLight(0xff923e, 12, 5)
  const smoke = campSmoke(scene)
  const flames = batch(scene, new LatheGeometry(profile, 8), FLAME_PARTS * 2, new MeshBasicMaterial())

  const plume = ({ x, z }, time, scale, pulse) => {
    flames.put(x, .27, z, .49 * scale, .23, .49 * scale, 0xe94a0e)
    for (let i = 0; i < TONGUES; i++) {
      const angle = i * 2.4
      const inner = i % 2 === 0
      const radius = (inner ? .16 : .32) * scale
      const flicker = Math.sin(time * (5 + i % 4) + angle)
      const height = (inner ? .94 : .63) + .15 * flicker + .08 * pulse

      flames.put(x + Math.sin(angle) * radius, .35, z + Math.cos(angle) * radius,
        .2 * scale, height * scale, .19 * scale, inner ? 0xffcb42 : 0xff7616, angle, .21 * flicker, -.12)
    }
    for (let i = 0; i < SPARKS; i++) {
      const age = (time * (.63 + i * .03) + i / SPARKS) % 1
      const size = .032 * (1 - age)

      flames.put(x + .38 * Math.sin(i * 5 + age * 3), .55 + age * 1.53, z + .31 * Math.cos(i),
        size, size * 3, size, 0xffdf75, 0, .3 * Math.sin(i + time))
    }
  }

  pole(x, .08, z, .86 * scale, .16, .86 * scale, 0x423734)
  for (let i = 0; i < STONE_COUNT; i++) {
    const angle = i * Math.PI * 2 / STONE_COUNT

    ball(x + .83 * scale * Math.sin(angle), .15, z + .83 * scale * Math.cos(angle),
      .21 * scale, .17 + .022 * (i % 3), .19 * scale, stones[i % stones.length], angle, .18 * Math.sin(i))
  }
  for (let i = 0; i < 3; i++) {
    const yaw = i * Math.PI / 3
    const y = .25 + i * .075

    pole(x, y, z, .11, 1.56 * scale, .11, 0x542e1c, yaw, 0, Math.PI / 2)
    for (const side of [-1, 1]) {
      pole(x + side * .78 * scale * Math.sin(yaw), y, z + side * .78 * scale * Math.cos(yaw),
        .082, .02, .082, 0xc48a53, yaw, 0, Math.PI / 2)
    }
  }
  flames.mesh.castShadow = false
  flames.mesh.receiveShadow = false
  light.position.set(x, 1.17, z)
  scene.add(light)
  return (time, hearth) => {
    const pulse = Math.sin(time * 7) + .52 * Math.sin(time * 13)

    light.intensity = scale * (12 + pulse)
    flames.begin(0, flames.mesh.count !== (hearth ? FLAME_PARTS * 2 : FLAME_PARTS))
    plume(fire, time, scale, pulse)
    if (hearth) {
      plume(hearth, time + .63, .68, pulse)
    }
    smoke(time, scale, hearth)
    flames.finish()
  }
}
