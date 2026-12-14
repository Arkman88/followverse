import { BoxGeometry, Matrix4, SphereGeometry } from 'three'

import { sleeping } from './schedule.js'
import { batch } from './batch.js'

const shirts = [0xff6046, 0x428dc9, 0xfca727, 0x94499d, 0xffecbc, 0x24b3ae, 0xd84c74]
const skin = [0xb96843, 0xffc88c, 0x924833, 0xe5945c, 0xffd1aa]
const hair = [0x472522, 0x29202b, 0xce6632, 0x61372b, 0xfac659, 0x302126]
export const capacity = 1000

export const crowd = scene => {
  const shape = new SphereGeometry(1, 10, 8)
  const parts = 14
  const lieDown = new Matrix4()
  const part = new Matrix4()
  const pivot = new Matrix4()
  const cargo = batch(scene, new BoxGeometry(), capacity)
  const body = batch(scene, shape, capacity * parts)
  const { mesh, put, begin } = body
  const draw = (people, time) => {
    begin()
    cargo.begin()
    for (const { x, z, id, angle, wait, period, carrying, mood } of people) {
      const moving = wait === 0
      const asleep = sleeping(period) && wait > 0
      const dancing = mood === '💃'
      const playing = mood === '🎶'
      const swing = Math.sin(time * (moving ? 9 : dancing ? 7 : 3) + id)
      const stride = moving ? swing * .105 : 0
      const y = (moving ? Math.abs(stride) * .48 : dancing ? .12 * Math.abs(swing) : swing * .014) + .03
      const dx = Math.cos(angle)
      const dz = Math.sin(angle)
      const face = skin[id % skin.length]
      const top = hair[id % hair.length]
      const shirt = shirts[id % shirts.length]
      const blink = asleep || (time + id * 1.73) % 4.7 < .12

      put(x, y + .38, z, .193, .235, .15, shirt, angle)
      put(x, y + .69, z, .204, .214, .201, face)
      put(x - dz * .035, y + .8, z - dx * .035, .222, .15, .215, top)
      put(x - dz * .15, y + .78 + .13 * (id % 3), z - dx * .15, .119, .135, .119, top)
      put(x, y + .24, z, .166, .105, .133, 0x533638, angle)
      for (const side of [-1, 1]) {
        put(x + side * (.085 * dx + stride * dz), y + .11, z + side * (-.085 * dz + stride * dx), .07, .147, .09, 0x503237, angle)
        put(x + side * (.19 * dx - stride * dz), y + .38, z - side * (.19 * dz + stride * dx), .069, .146, .07, face, angle, side * (dancing ? 1.9 + swing * .7 : .22), moving ? side * stride * 4 : playing ? -1.4 : -.7 + swing * .45)
      }
      for (const side of [-1, 1]) {
        put(x + dz * .182 + side * dx * .075, y + .685, z + dx * .182 - side * dz * .075,
          blink ? .032 : .024, blink ? .007 : .034, .016, 0x251821, angle)
        put(x + dz * .184 + side * dx * .028, y + .619, z + dx * .184 - side * dz * .028,
          .024, .009, .012, 0x652e29, angle, asleep ? 0 : side * .45)
      }
      put(x + dz * .182, y + (asleep ? .619 : .612), z + dx * .182, .026, .01, .014, 0x652e29, angle)
      if (playing) {
        cargo.put(x + dz * .27, y + .6, z + dx * .27, .55, .04, .045, 0xe3a24b, angle)
      }
      if (moving && carrying) {
        cargo.put(x + dz * .26, y + .37, z + dx * .26, .4, .28, .27, 0xc58542, angle)
      }
      if (asleep) {
        lieDown.makeRotationX(Math.PI / 2).setPosition(x, .23 + .008 * swing, z)
        lieDown.multiply(pivot.makeTranslation(-x, -.48, -z))
        for (let i = mesh.count - parts; i < mesh.count; i++) {
          mesh.getMatrixAt(i, part)
          mesh.setMatrixAt(i, part.premultiply(lieDown))
        }
      }
    }
    mesh.boundingSphere = null
  }

  return { mesh, draw, parts }
}
