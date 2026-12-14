import { IcosahedronGeometry, Vector3 } from 'three'

import { batch } from '../valley/batch.js'
import { nearby } from './biomes.js'
import { regions, size } from './regions.js'
import { elevation } from './terrain.js'

export const understory = scene => {
  const plants = batch(scene, new IcosahedronGeometry(1, 0), 12000)
  const anchor = new Vector3()
  const base = new Vector3()
  const normal = new Vector3()
  const tip = new Vector3()
  const pos = new Vector3()
  const scatter = (index, a, b, c) => {
    const h = elevation(normal.copy(a).add(b).add(c).normalize())
    const rocky = h > .65 || h < .06
    const count = rocky ? 3 : 10

    if (h > -.12 && regions.every(({ axis }) => axis.distanceTo(normal) * size > 19)) {
      for (let j = 0; j < count; j++) {
        const seed = index * 37 + j * 113
        const u = Math.abs(Math.sin(seed * 3.7))
        const v = Math.abs(Math.sin(seed * 1.7)) * (1 - u)
        const scale = .09 + .26 * Math.abs(Math.cos(seed))
        const tint = rocky ? 0xa9a89c : j % 3 ? 0x82bb42 : 0xc9db61

        base.copy(a).multiplyScalar(1 - u - v).addScaledVector(b, u).addScaledVector(c, v)
        if (base.distanceToSquared(anchor) < 34 ** 2 && plants.mesh.count < 11996) {
          normal.copy(base).normalize()
          tip.copy(base).addScaledVector(normal, scale * .45)
          plants.put(tip.x, tip.y, tip.z, scale, scale, scale, tint)
          if (rocky === false) {
            for (let leaf = 0; leaf < 3; leaf++) {
              const angle = leaf * 2.094 + seed

              pos.set(Math.sin(angle), Math.cos(angle), Math.sin(angle + seed)).projectOnPlane(normal).normalize()
              pos.multiplyScalar(scale * .83).addScaledVector(normal, scale * 1.05).add(base)
              plants.put(pos.x, pos.y, pos.z, scale * .65, scale * .65, scale * .65, j === 0 ? 0xffc769 : 0x4b9639)
            }
          }
        }
      }
    }
  }

  plants.mesh.visible = false
  return (direction, altitude) => {
    plants.mesh.visible = altitude < 36
    if (plants.mesh.visible && anchor.distanceToSquared(pos.copy(direction).multiplyScalar(size)) > 25) {
      anchor.copy(pos)
      plants.begin()
      nearby(direction, 4, scatter)
      if (plants.mesh.instanceColor) {
        plants.mesh.instanceColor.needsUpdate = true
      }
    }
  }
}
