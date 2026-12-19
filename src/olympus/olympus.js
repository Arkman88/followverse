import {
  BoxGeometry, CylinderGeometry, Group, IcosahedronGeometry,
  MathUtils, MeshBasicMaterial, OctahedronGeometry
} from 'three'

import { batch } from '../valley/batch.js'
import { bakeSkylight } from './bakeSkylight.js'
import { cloudBank } from './cloudBank.js'
import { architecture } from './architecture.js'
import { radius, rise, stairCount, stairPoint, summit, waterfallAngle } from './layout.js'

export const olympus = () => {
  const root = new Group()
  const mist = cloudBank()
  const fire = new Group()
  const material = new MeshBasicMaterial({ vertexColors: true })
  const instances = (parent, geometry, capacity) => {
    const { mesh, put } = batch(parent, bakeSkylight(geometry), capacity, material)

    mesh.castShadow = false
    mesh.receiveShadow = false
    return put
  }
  const box = instances(root, new BoxGeometry(), 2200)
  const drum = instances(root, new CylinderGeometry(1, 1, 1, 40), 440)
  const gem = instances(root, new OctahedronGeometry(), 240)
  const rock = instances(root, new IcosahedronGeometry(1, 0), 180)
  const flame = instances(fire, new OctahedronGeometry(), 9)
  const update = (time, gameSeconds = -1) => {
    fire.visible = gameSeconds >= 0
    if (fire.visible) {
      const ignition = .12 + 1.16 * MathUtils.smoothstep(gameSeconds, 0, .75)
        - .28 * MathUtils.smoothstep(gameSeconds, .75, 1.8)
      const flicker = 1 + .11 * Math.sin(time * 6) + .06 * Math.sin(time * 11)

      fire.scale.set(Math.min(1, ignition), ignition * flicker, Math.min(1, ignition))
      fire.rotation.y = time * .58
    }
    mist.rotation.y = Math.sin(time * .09) * .045
  }

  root.position.copy(summit)
  root.add(mist, fire)
  fire.name = 'Olympic flame'
  fire.visible = false
  fire.position.y = 4.1
  drum(0, -.09, 0, radius, .18, radius, 0x94c85d)
  for (let i = 0; i < 48; i++) {
    const angle = Math.PI * i / 24
    const x = Math.sin(angle)
    const z = Math.cos(angle)
    const height = 2.6 + Math.cos(i * 9)
    const reach = 25 + Math.sin(i * 7) * 1.5

    if (i > 1 && i < 47) {
      drum(x * reach, .7, z * reach, .18, 1.4, .18, 0x84513c)
      gem(x * reach, height * .65 + .8, z * reach, .84, height * .85, .84, i % 2 ? 0x25856b : 0x387950)
      rock(x * 27, .12, z * 27, 1.75, .78, 1.5, i % 3 ? 0x69a349 : 0xffad94)
    }
  }
  for (const side of [-1, 1]) {
    const angle = side * waterfallAngle

    for (let i = -2; i <= 2; i++) {
      const a = angle + i * .022
      const height = 9 + Math.sin(i * 5) * 2
      const tint = i % 2 ? 0xa2f6ff : 0x54cde8

      box(Math.sin(a) * 27, .08, Math.cos(a) * 27, .73, .2, 5.6, tint, a)
      box(Math.sin(a) * 29.7, -height / 2, Math.cos(a) * 29.7, .77, height, .4, tint, a)
    }
  }
  drum(0, -rise, 0, 5, .6, 5, 0xffcf68)
  for (let i = 1; i <= stairCount; i++) {
    const start = stairPoint((i - 1) / stairCount)
    const end = stairPoint(i / stairCount)
    const { x, y, z } = start.lerp(end, .5)
    const yaw = Math.atan2(end.x - x, end.z - z)
    const length = 2 * Math.hypot(end.x - x, end.z - z) + .16

    box(x, y - .46, z, 4.8, .92, length, i % 8 ? 0xfff0da : 0xffcb63, yaw)
    for (const side of [-1, 1]) {
      const px = x + Math.cos(yaw) * side * 2.24
      const pz = z - Math.sin(yaw) * side * 2.24

      box(px, y, pz, .38, .46, length, 0xeaa443, yaw)
      if (i % 16 === 8) {
        drum(px, y + 1.25, pz, .34, 2.6, .34, 0xfff4db)
        drum(px, y + 2.6, pz, .58, .38, .58, 0xffb632)
        gem(px, y + 3.35, pz, .47, .88, .47, 0xff8629)
      }
    }
  }
  architecture({ box, drum, gem, flame })
  return { root, update }
}
