import { BoxGeometry, Matrix4, SphereGeometry } from 'three'

import { personalSpace } from './personalSpace.js'
import { pier } from './layout.js'
import { DANCE_MOOD } from './life.js'
import { sleeping } from './schedule.js'
import { batch } from './batch.js'

const shirts = [0xff6046, 0x428dc9, 0xfca727, 0x94499d, 0xffecbc, 0x24b3ae, 0xd84c74]
const skin = [0xb96843, 0xffc88c, 0x924833, 0xe5945c, 0xffd1aa]
const hair = [0x472522, 0x29202b, 0xce6632, 0x61372b, 0xfac659, 0x302126]
export const capacity = 1000

export const crowd = scene => {
  const separate = personalSpace()
  const shape = new SphereGeometry(1, 8, 7)
  const parts = 20
  const lieDown = new Matrix4()
  const part = new Matrix4()
  const pivot = new Matrix4()
  const cargo = batch(scene, new BoxGeometry(), 2)
  const body = batch(scene, shape, parts)
  const { mesh, put, begin } = body
  const paletteIds = []
  const draw = (people, time) => {
    let colorsChanged = paletteIds.length !== people.length

    // Body colors depend on resident identity, even when the pose changes.
    for (let i = 0; i < people.length; i++) {
      const { id } = people[i]

      if (paletteIds[i] !== id) {
        paletteIds[i] = id
        colorsChanged = true
      }
    }
    paletteIds.length = people.length
    begin(people.length * parts, colorsChanged)
    cargo.begin(people.length * 2)
    separate(people, time)
    for (const person of people) {
      const { id, water, angle, wait, period, carrying, encounter = null } = person
      const { mood } = encounter ?? person
      const x = person.x + person.shiftX
      const z = person.z + person.shiftZ
      const moving = wait === 0 && encounter === null
      const asleep = sleeping(period) && wait > 0
      const together = mood === DANCE_MOOD
      const dancing = together || mood === '💃'
      const playing = mood === '🎶'
      const swing = Math.sin(time * (moving ? 9 : dancing ? 7 : 3) + (together ? 0 : id))
      const stride = moving ? swing * .105 : 0
      const deck = water === false && Math.abs(z - pier.z) <= pier.length / 2 && x >= pier.start - pier.radius
        ? (pier.y + pier.radius) * Math.min(1, Math.max(0, (pier.edge + .45 - x) / .45))
        : 0
      const y = deck + (moving ? Math.abs(stride) * .48 : dancing ? .12 * Math.abs(swing) : swing * .014) + .03
      const dx = Math.cos(angle)
      const dz = Math.sin(angle)
      const face = skin[id % skin.length]
      const top = hair[id % hair.length]
      const shirt = shirts[id % shirts.length]
      const belt = id % 2 ? 0x72442e : 0x49313a
      const blink = asleep || (time + id * 1.73) % 4.7 < .12

      put(x, y + .385, z, .185, .214, .148, shirt, angle)
      put(x, y + .69, z, .204, .214, .201, face)
      put(x - dz * .035, y + .8, z - dx * .035, .222, .15, .215, top)
      put(x - dz * .15, y + .78 + .13 * (id % 3), z - dx * .15, .119, .135, .119, top)
      put(x, y + .24, z, .166, .105, .133, 0x533638, angle)
      put(x, y + .293, z, .179, .039, .146, belt, angle)
      put(x + dz * .143, y + .293, z + dx * .143, .041, .028, .014, 0xffca67, angle)
      for (let side = -1; side <= 1; side += 2) {
        const step = side * stride
        const footX = x + side * .082 * dx + step * dz
        const footZ = z - side * .082 * dz + step * dx
        const reach = encounter ? 1 + swing * .32 : carrying ? 1.26 : playing ? 2.03 : moving ? -step * 5 : .23 + swing * .14
        const spread = side * (encounter && mood === '👋' && side === 1 ? 2.3 + swing * .4 : dancing ? 2.1 + swing * .64 : .19)
        const outward = Math.sin(spread)
        const forward = Math.cos(spread) * Math.sin(reach)
        const armX = dx * outward + dz * forward
        const armY = -Math.cos(spread) * Math.cos(reach)
        const armZ = -dz * outward + dx * forward
        const shoulderX = x + side * dx * .15
        const shoulderZ = z - side * dz * .15

        put(footX - step * dz * .5, y + .145, footZ - step * dx * .5,
          .067, .126, .072, 0x453346, angle, 0, -step * 4.5)
        put(footX + .026 * dz, y + .032, footZ + .026 * dx, .075, .058, .108, belt, angle)
        put(shoulderX + armX * .061, y + .47 + armY * .061, shoulderZ + armZ * .061,
          .077, .105, .078, shirt, angle, spread, -reach)
        put(shoulderX + armX * .195, y + .47 + armY * .195, shoulderZ + armZ * .195,
          .058, .102, .059, face, angle, spread, -reach)
        put(x + dz * .182 + side * dx * .075, y + .685, z + dx * .182 - side * dz * .075,
          blink ? .032 : .024, blink ? .007 : .034, .016, 0x251821, angle)
        put(x + dz * .184 + side * dx * .028, y + .619, z + dx * .184 - side * dz * .028,
          .024, .009, .012, 0x652e29, angle, asleep ? 0 : side * .45)
      }
      put(x + dz * .182, y + (asleep ? .619 : .612), z + dx * .182, .026, .01, .014, 0x652e29, angle)
      if (mood === '🎁') {
        cargo.put(x + dz * .34, y + .38, z + dx * .34, .28, .24, .25, 0xe45751, angle)
        cargo.put(x + dz * .34, y + .38, z + dx * .34, .055, .26, .27, 0xffda61, angle)
      }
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
    body.finish()
    cargo.finish()
  }

  return { mesh, draw, parts }
}
