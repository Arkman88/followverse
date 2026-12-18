import { CircleGeometry, CylinderGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, SphereGeometry } from 'three'

import { batch } from '../valley/batch.js'
import { campfire, STONE_COUNT } from '../valley/campfire.js'
import { selfieEras } from './selfieEras.js'

export const selfieBackdrop = (timestampMs, roofSides) => {
  const { buildings, fire, ground } = selfieEras.findLast(({ fromMs }) => timestampMs >= fromMs)
  const backdrop = new Group()
  const floor = new Mesh(new PlaneGeometry(32, 32), new MeshStandardMaterial({ color: ground }))

  const shadow = (x, z, radius) => {
    const patch = new Mesh(new CircleGeometry(radius, 24), new MeshBasicMaterial({
      color: 0x532c24, transparent: true, opacity: .24, depthWrite: false
    }))

    patch.rotation.x = -Math.PI / 2
    patch.position.set(x, -.005, z)
    patch.scale.y = .76
    backdrop.add(patch)
  }

  floor.rotation.x = -Math.PI / 2
  floor.position.set(0, -.01, -8)
  backdrop.add(floor)
  shadow(0, 0, .28)
  for (const { build, radius, height, variant, ...plot } of buildings) {
    const draw = build(backdrop, 1, roofSides)

    shadow(plot.x, plot.z, radius * 1.15)
    draw(plot, radius, height, variant)
  }
  if (fire) {
    const hearth = new Group()
    const stones = batch(hearth, new SphereGeometry(1, 12, 8), STONE_COUNT)
    const logs = batch(hearth, new CylinderGeometry(.9, 1, 1, 12), 10)
    const animate = campfire(hearth, stones.put, logs.put, 1)

    shadow(fire.x, fire.z, fire.scale * 1.24)
    hearth.position.set(fire.x, 0, fire.z)
    hearth.scale.setScalar(fire.scale)
    animate(1.2)
    // Point light intensity and range use world units, independent of group scale.
    for (const child of hearth.children) {
      if (child.isPointLight) {
        child.intensity *= fire.scale ** 2
        child.distance *= fire.scale
      }
    }
    backdrop.add(hearth)
  }
  return backdrop
}
