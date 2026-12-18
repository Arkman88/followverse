import { DirectionalLight, HemisphereLight, Scene } from 'three'

import { selfieBackdrop } from './selfieBackdrop.js'
import { antiquityProgress } from '../valley/antiquityProgress.js'
import { crowd } from '../valley/crowd.js'

export const selfieScene = ({ id, name, water, region: { growth: { accent, roofSides } } }, terrain, timestampMs) => {
  const scene = new Scene()
  const backdrop = selfieBackdrop(timestampMs, roofSides)
  const sun = new DirectionalLight(0xffe6ca, 2.2)
  const model = crowd(scene, terrain, accent)
  const subject = {
    id, name, water, angle: -.1, x: 0, z: 0, shiftX: 0, shiftZ: 0,
    wait: 1, encounter: { mood: '👋' }
  }
  // Pick a point between blinks for this resident.
  const time = 5.7 - (id * 1.73 % 4.7)

  sun.position.set(-3, 5, 4)
  scene.add(backdrop, sun, new HemisphereLight(0xfffaff, 0xffdfce, 1.8))
  model.draw([subject], time, undefined, antiquityProgress(timestampMs))

  return {
    scene,
    dispose: () => {
      model.dispose()
      backdrop.traverse(object => {
        if (object.isMesh) {
          object.dispose?.()
          object.geometry.dispose()
          object.material.dispose()
        }
      })
    }
  }
}
