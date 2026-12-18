import { Group, SphereGeometry } from 'three'

import { batch } from '../valley/batch.js'

const shape = new SphereGeometry(1, 10, 8)
const chestnut = 0xa3532b
const mane = 0x39221c
const leather = 0x5d301c

export const horse = (scene, harnessed) => {
  const body = new Group()
  const coat = batch(body, shape, 30)
  const legs = batch(scene, shape, 12)
  const { put } = coat
  const center = harnessed ? 1.47 : 0

  body.position.z = center
  scene.add(body)
  put(0, .69, 0, .225, .25, .54, chestnut)
  put(0, .71, -.32, .24, .25, .25, chestnut)
  put(0, .94, .39, .155, .37, .19, chestnut, 0, 0, .39)
  put(0, 1.03, .265, .082, .32, .103, mane, 0, 0, .44)
  put(0, 1.21, .56, .142, .174, .24, chestnut, 0, 0, .46)
  put(0, 1.135, .715, .12, .117, .14, 0xd19962)
  put(0, 1.165, .674, .133, .139, .034, leather, 0, 0, .46)
  put(0, .54, -.61, .085, .38, .089, mane, 0, 0, .43)
  put(0, .7, .26, .234, .25, .068, leather)
  if (harnessed === false) {
    put(0, .864, -.06, .249, .118, .24, 0x97352b)
    put(0, .932, -.06, .21, .069, .2, leather)
  }
  for (const side of [-1, 1]) {
    if (harnessed === false) {
      put(side * .12, 1.258, .398, .017, .018, .174, leather, 0, 0, .48)
    }
    put(side * .083, 1.385, .48, .04, .113, .044, chestnut, 0, -side * .2)
    put(side * .131, 1.25, .59, .022, .025, .027, 0x1e1616)
    put(side * .076, 1.146, .818, .017, .018, .016, mane)
    put(side * .14, 1.207, .555, .014, .153, .02, leather, 0, 0, -.32)
  }
  coat.finish()
  return time => {
    const phase = time * 6
    const bounce = .022 * Math.sin(phase * 2)

    body.position.y = bounce
    legs.begin()
    for (let i = 0; i < 4; i++) {
      const x = i % 2 ? .139 : -.139
      const z = center + (i < 2 ? .31 : -.32)
      const step = phase + (i === 1 || i === 2 ? Math.PI : 0)
      const hoof = z + .165 * Math.sin(step)
      const lift = .115 * Math.max(0, Math.cos(step))
      const knee = (hoof + z) / 2 + (i < 2 ? 1 : -1) * (.035 + lift * .53)
      const joint = .31 + lift * .55
      const upper = .69 + bounce - joint
      const lower = joint - lift - .052

      legs.put(x, joint + upper / 2, (z + knee) / 2, .082, Math.hypot(upper, z - knee) * .62, .1,
        chestnut, 0, 0, Math.atan2(z - knee, upper))
      legs.put(x, joint - lower / 2, (knee + hoof) / 2, .049, Math.hypot(lower, knee - hoof) * .62, .049,
        leather, 0, 0, Math.atan2(knee - hoof, lower))
      legs.put(x, .052 + lift, hoof + .017, .069, .052, .083, mane)
    }
    legs.finish()
    return bounce
  }
}
