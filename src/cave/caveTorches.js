import { CylinderGeometry, LatheGeometry, MeshBasicMaterial, PointLight, Vector2 } from 'three'

import { batch } from '../valley/batch.js'
import { torchHandles } from './torchHandles.js'

export const torchOffset = 1.04
export const torchHeight = 1.79
const positions = [-torchOffset, torchOffset]
const profile = [
  new Vector2(0, 0), new Vector2(.85, .08), new Vector2(1, .28),
  new Vector2(.58, .6), new Vector2(.28, .82), new Vector2(0, 1)
]

export const caveTorches = (exit, { dynamicLights = true } = {}) => {
  const handles = torchHandles(positions)
  const mounts = batch(exit, new CylinderGeometry(1, 1, 1, 9), 8)
  const flames = batch(exit, new LatheGeometry(profile, 10), 18, new MeshBasicMaterial())
  const lights = positions.map(x => {
    const side = Math.sign(x)
    const light = new PointLight(0xff8b32, 2, 5)

    mounts.put(x, 1.12, .04, .065, .48, .065, 0x30201a, 0, 0, Math.PI / 2)
    mounts.put(x + side * .09, 1.055, .185, .024, .16, .024, 0x56301b, 0, -side * .8)
    mounts.put(x, 1.12, .21, .085, .1, .085, 0x372c29)
    mounts.put(x, 1.12, -.025, .125, .08, .125, 0x45352d, 0, 0, Math.PI / 2)
    light.position.set(x, torchHeight, .34)
    if (dynamicLights) {
      exit.add(light)
    }
    return light
  })
  const update = time => {
    flames.begin(0, false)
    for (const light of lights) {
      const { position: { x } } = light
      const phase = time * (2.1 + x * .17) + x * 3
      const pulse = Math.sin(phase) + .35 * Math.sin(time * 4.2 - x)
      const lean = .13 * Math.sin(phase * .73)

      light.intensity = 3.7 * (1 + .1 * pulse)
      flames.put(x, 1.65, .34, .108, .36 + .05 * pulse, .102, 0xff661b, 0, lean)
      flames.put(x, 1.65, .396, .066, .23 + .03 * pulse, .072, 0xffe087, 0, lean * .7)
      for (let i = 0; i < 5; i++) {
        const theta = i * Math.PI * .4
        const flicker = Math.sin(phase + i * 2)
        const height = .16 + .06 * flicker

        flames.put(x + .07 * Math.cos(theta), 1.61 + .025 * flicker, .34 + .074 * Math.sin(theta),
          .037, height, .038, i % 2 ? 0xff9626 : 0xf44d12, 0, lean + .17 * flicker)
      }
      for (let i = 0; i < 2; i++) {
        const age = (time * .31 + i / 2 + x + 2) % 1
        const size = .009 * (1 - age)

        flames.put(x + .085 * Math.sin(phase + i * 4), 1.82 + age * .43, .35,
          size, size * 2, size, 0xffbc46)
      }
    }
    flames.finish()
  }
  const dispose = () => {
    handles.geometry.dispose()
    handles.material.dispose()
    for (const { mesh } of [mounts, flames]) {
      mesh.dispose()
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }

  exit.add(handles)
  mounts.finish()
  return { update, dispose }
}
