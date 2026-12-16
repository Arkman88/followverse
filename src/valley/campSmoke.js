import { MeshBasicMaterial, SphereGeometry } from 'three'

import { batch } from './batch.js'

const PUFFS = 6

export const campSmoke = scene => {
  const material = new MeshBasicMaterial({ transparent: true, opacity: .135, depthWrite: false })
  const smoke = batch(scene, new SphereGeometry(1, 7, 5), PUFFS, material)
  const plume = (time, scale) => {
    for (let i = 0; i < PUFFS; i++) {
      const age = (time * .31 + i / PUFFS) % 1
      const radius = scale * (.13 + age * .26) * Math.sin(age * Math.PI)

      smoke.put(age * age * .72 + Math.sin(time * 1.7 + i) * .09, .45 + scale * (.5 + age * 2.75),
        Math.cos(i + time) * .085, radius, radius * 1.27, radius, 0xb3a695)
    }
  }

  smoke.mesh.castShadow = false
  smoke.mesh.receiveShadow = false
  return (time, scale) => {
    smoke.begin(0, false)
    plume(time, scale)
    smoke.finish()
  }
}
