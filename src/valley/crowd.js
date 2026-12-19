import { goods } from '../trade/goods.js'
import { BoxGeometry, CylinderGeometry, Matrix4, MeshStandardMaterial, SphereGeometry } from 'three'

import { antiqueDance } from './antiqueDance.js'
import { hideGeometry } from './hideGeometry.js'
import { tunicGeometry } from './tunicGeometry.js'
import { personalSpace } from './personalSpace.js'
import { pier } from './layout.js'
import { DANCE_MOOD } from './life.js'
import { residentLook } from './residentLook.js'
import { sleeping } from './schedule.js'
import { batch } from './batch.js'

const pelt = hideGeometry()
const tunic = tunicGeometry()
const linenMaterial = new MeshStandardMaterial({ vertexColors: true, roughness: 1 })
const skin = [0xb96843, 0xffc88c, 0x924833, 0xe5945c, 0xffd1aa]
const hair = [0x472522, 0x29202b, 0xce6632, 0x61372b, 0xfac659, 0x302126]
export const capacity = 1000

export const crowd = (scene, terrain = {}, accent, walkHeight, onHair, frame) => {
  const dancePose = {}
  const separate = personalSpace()
  const shape = new SphereGeometry(1, 8, 7)
  const parts = 21
  const lieDown = new Matrix4()
  const part = new Matrix4()
  const pivot = new Matrix4()
  const cargo = batch(scene, new BoxGeometry(), 2, undefined, frame)
  const props = batch(scene, new CylinderGeometry(.85, 1, 1, 8), 3, undefined, frame)
  const body = batch(scene, shape, parts, undefined, frame)
  const { mesh, put, begin } = body
  const tunics = batch(scene, tunic, 1, linenMaterial, frame)
  const hides = batch(scene, pelt, 1, linenMaterial, frame)
  const tunicOwners = []
  const hideOwners = []
  const looks = []
  const draw = (people, time, stock, progress = 1) => {
    const pearls = (stock?.[goods['Ловцы жемчуга'][0]] ?? 0) + (stock?.[goods['Ловцы жемчуга'][1]] ?? 0)
    let wardrobeChanged
    let tunicCount = 0
    let colorsChanged = looks.length !== people.length

    // Body colors depend on resident identity, even when the pose changes.
    for (let i = 0; i < people.length; i++) {
      const { id, name, water } = people[i]
      const look = looks[i]

      if (look?.id !== id || look?.name !== name || look?.water !== water) {
        looks[i] = residentLook(people[i], terrain)
        colorsChanged = true
      }
      if (progress >= looks[i].tunicAt) {
        tunicCount++
      }
    }
    looks.length = people.length
    begin(people.length * parts, colorsChanged)
    wardrobeChanged = colorsChanged || tunics.mesh.count !== tunicCount

    tunics.begin(tunicCount, wardrobeChanged)
    hides.begin(people.length - tunicCount, wardrobeChanged)
    cargo.begin(people.length * 2)
    props.begin(people.length * 3 + Math.min(people.length, pearls))
    if (frame === undefined) {
      separate(people, time)
    }
    for (let i = 0; i < people.length; i++) {
      const person = people[i]
      const { cold, turn, length, cloth, paint, tunicAt } = looks[i]
      const dressed = progress >= tunicAt
      const outfit = dressed ? tunics : hides
      const owners = dressed ? tunicOwners : hideOwners
      const slot = outfit.mesh.count
      const { id, water, wait, seated, period, carrying, mounted, driving, rowingReach, encounter = null } = person
      const { mood } = encounter ?? person
      const { fromX = person.x, fromZ = person.z, region } = person
      const blend = region?.blend ?? 1
      const originX = fromX + (person.x - fromX) * blend + person.shiftX
      const originZ = fromZ + (person.z - fromZ) * blend + person.shiftZ
      const moving = wait === 0 && encounter === null
      const asleep = sleeping(period) && wait > 0
      const together = mood === DANCE_MOOD
      const busy = wait > 0 && encounter === null && asleep === false
      const work = busy ? person.work : undefined
      const torch = work === 'hearth' && mood === '🔥'
      const drumming = busy && mood === '🥁'
      const weaving = busy && mood === '🧺'
      const gathering = work === 'market' || work === 'fish'
      const crafting = work === 'kiln' || work === 'stonework' || work === 'art' || work === 'pottery' || work === 'library'
      const dancing = torch || together || mood === '💃'
      const dance = dressed && dancing && busy
        ? antiqueDance(dancePose, time, originX, originZ, person.angle, together) : null
      const angle = dance?.angle ?? person.angle
      const x = dance?.x ?? originX
      const z = dance?.z ?? originZ
      const playing = mood === '🎶'
      const swing = Math.sin(time * (moving ? 9 : dancing ? 7 : 3) + (together ? 0 : id))
      const pulse = busy ? Math.sin(time * (drumming ? 11 : 5) + id) : 0
      const stride = dance ? 0 : moving ? swing * .105 : dancing ? swing * .046 : 0
      const crouch = gathering ? .038 * (1 + pulse) : 0
      const deck = walkHeight ? walkHeight(x, z) : water === false && Math.abs(z - pier.z) <= pier.length / 2 && x >= pier.start - pier.radius
        ? (pier.y + pier.radius) * Math.min(1, Math.max(0, (pier.edge + .45 - x) / .45))
        : 0
      const y = deck - (seated ? .235 : 0) - crouch + (dance ? dance.rise : moving ? Math.abs(stride) * .48 : dancing ? .12 * Math.abs(swing) : swing * .014) + .03
      const dx = Math.cos(angle)
      const dz = Math.sin(angle)
      const face = skin[id % skin.length]
      const top = hair[id % hair.length]
      const belt = id % 2 ? 0x72442e : 0x49313a
      const hairX = x - dz * .035
      const hairZ = z - dx * .035
      const hairY = y + .8
      const blink = asleep || (time + id * 1.73) % 4.7 < .12

      frame?.copy(person.frame)
      put(x, y + .385, z, .185, .214, .148, face, angle)
      put(x, y + .69, z, .204, .214, .201, face)
      put(hairX, hairY, hairZ, .222, .15, .215, top)
      onHair?.(i, hairX, hairY, hairZ, angle)
      put(x - dz * .15, y + .758, z - dx * .15, .153, .127, .102, top, angle)
      // Keep the shoulder anchored when changing the length of the cloth.
      owners[slot] = i
      outfit.put(x, y + .54 * (1 - length), z, 1, length, 1, cloth, angle + turn)
      for (let side = -1; side <= 1; side += 2) {
        const step = seated ? .19 : side * stride
        const stance = mounted ? .237 : dance?.stance ?? .082
        const lift = dance?.leading === side ? dance.lift : 0
        const ankle = y + lift - (dance?.rise ?? 0)
        const footX = x + side * stance * dx + step * dz
        const footZ = z - side * stance * dz + step * dx
        const workingReach = drumming ? 1.44 + side * pulse * .38
          : torch && side === 1 ? 2.13 + swing * .26
          : weaving ? 1.36 + side * pulse * .27
          : gathering ? .92 - pulse * .51
          : crafting ? 1.48 + pulse * .46 * side
          : .23 + swing * .14
        const reach = rowingReach ?? (driving ? 1.48 : mounted ? 1.17 : encounter ? 1 + swing * .32 : moving ? (carrying ? 1.26 : -step * 5)
          : playing ? 2.03 : workingReach)
        const spread = side * (mounted || driving || drumming || weaving ? -.18
          : torch && side === 1 ? .51
          : encounter && mood === '👋' && side === 1 ? 2.3 + swing * .4
          : dance ? dance.arms + side * dance.sway
          : dancing ? 2.1 + swing * .64 : .19)
        const outward = Math.sin(spread)
        const forward = Math.cos(spread) * Math.sin(reach)
        const armX = dx * outward + dz * forward
        const armY = -Math.cos(spread) * Math.cos(reach)
        const armZ = -dz * outward + dx * forward
        const shoulderX = x + side * dx * .15
        const shoulderZ = z - side * dz * .15

        if (torch && side === 1) {
          const handX = shoulderX + armX * .26
          const handY = y + .47 + armY * .26
          const handZ = shoulderZ + armZ * .26

          props.put(handX, handY + .1, handZ, .027, .51, .027, 0x754226)
          props.put(handX, handY + .346, handZ, .061, .1, .061, 0x452816)
          props.put(handX, handY + .46, handZ, .066, .18 + .043 * pulse, .066, 0xff9c21, angle, swing * .19)
        }
        put(footX - (seated ? 0 : step * dz * .5), (y + ankle) * .5 + .145 + crouch * .5, footZ - (seated ? 0 : step * dx * .5),
          .067, .126 - crouch * .44, .072, cold ? cloth : face, angle, mounted ? side * .38 : dance ? side * (stance - .082) * 3 : 0, seated ? 0 : -step * 4.5)
        put(footX + .026 * dz, ankle + .032 + crouch, footZ + .026 * dx, .075, .058, .108, cold ? belt : face, angle)
        put(shoulderX + armX * .061, y + .47 + armY * .061, shoulderZ + armZ * .061,
          .077, .105, .078, face, angle, spread, -reach)
        put(shoulderX + armX * .195, y + .47 + armY * .195, shoulderZ + armZ * .195,
          .058, .102, .059, face, angle, spread, -reach)
        put(x + side * dx * .184 - dz * .035, y + .761, z - side * dz * .184 - dx * .035,
          .059, .081, .106, top, angle, side * .12)
        put(x + dz * .162 + side * dx * .113, y + .653, z + dx * .162 - side * dz * .113,
          .04, .01, .012, side === 1 ? accent ?? paint : paint, angle + side * .6, side * .19)
        put(x + dz * .182 + side * dx * .075, y + .685, z + dx * .182 - side * dz * .075,
          blink ? .032 : .024, blink ? .007 : .034, .016, 0x251821, angle)
        put(x + dz * .184 + side * dx * .028, y + .619, z + dx * .184 - side * dz * .028,
          .024, .009, .012, 0x652e29, angle, asleep ? 0 : side * .45)
      }
      put(x + dz * .182, y + (asleep ? .619 : .612), z + dx * .182, .026, .01, .014, 0x652e29, angle)
      if (drumming || weaving) {
        const px = x + dz * .278
        const pz = z + dx * .278

        props.put(px, y + .231, pz, .149, .233, .149, drumming ? 0x754126 : 0xb68448, angle, Math.PI)
        props.put(px, y + .348, pz, .158, .033, .158, drumming ? 0xf3d39d : 0x5a3d23, angle)
        props.put(px, y + .29, pz, .151, .029, .151, accent ?? 0x9d5132, angle)
      }
      if (i < pearls && asleep === false) {
        props.put(x, y + .515, z, .196, .046, .17, 0xfff6dd, angle)
      }
      if (mood === '🎁' && (busy || encounter)) {
        cargo.put(x + dz * .34, y + .38, z + dx * .34, .28, .24, .25, 0x93623d, angle)
        cargo.put(x + dz * .34, y + .38, z + dx * .34, .055, .26, .27, 0xd9bd86, angle)
      }
      if (playing) {
        cargo.put(x + dz * .27, y + .6, z + dx * .27, .55, .04, .045, 0xba894c, angle)
      }
      if (moving && carrying) {
        cargo.put(x + dz * .26, y + .37, z + dx * .26, .4, .28, .27, 0xc58542, angle)
      }
      if (asleep) {
        lieDown.makeRotationX(Math.PI / 2).setPosition(x, deck + .23 + .008 * swing, z)
        lieDown.multiply(pivot.makeTranslation(-x, -.48 - deck, -z))
        outfit.mesh.getMatrixAt(slot, part)
        outfit.mesh.setMatrixAt(slot, part.premultiply(lieDown))
        for (let i = mesh.count - parts; i < mesh.count; i++) {
          mesh.getMatrixAt(i, part)
          mesh.setMatrixAt(i, part.premultiply(lieDown))
        }
      }
    }
    hides.finish()
    tunics.finish()
    body.finish()
    cargo.finish()
    props.finish()
  }

  const headPosition = (point, index) => {
    // The second body instance is the head, including the sleeping pose.
    mesh.getMatrixAt(index * parts + 1, part)
    return point.setFromMatrixPosition(part)
  }

  const ownerIndex = ({ object, instanceId }) => {
    if (object === mesh) {
      return Math.floor(instanceId / parts)
    }
    return object === tunics.mesh ? tunicOwners[instanceId] : hideOwners[instanceId]
  }

  const dispose = () => {
    for (const item of [body, cargo, props, tunics, hides]) {
      item.mesh.dispose()
    }
    // The clothing batches share their geometry and material across crowds.
    for (const { mesh } of [body, cargo, props]) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }

  return { mesh, draw, dispose, parts, garments: tunics.mesh, targets: [mesh, tunics.mesh, hides.mesh], ownerIndex, headPosition }
}
