import { CylinderGeometry, DoubleSide, Group, Mesh, MeshStandardMaterial } from 'three'

import { batch } from '../valley/batch.js'
import { sailGeometry } from './sailGeometry.js'

export const waterline = .13

const canvas = sailGeometry()
const linen = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 1 })
const timber = new MeshStandardMaterial({ roughness: .9 })
const pole = new CylinderGeometry(1, 1, 1, 8)
const wood = 0x894526
const oak = 0xd49856
const mastZ = .76
const yardHeight = 1.97
const lockHeight = .285
const lockZ = .19

export const boatRig = boat => {
  const rig = new Group()
  const sail = new Mesh(canvas, linen)
  const spars = batch(rig, pole, 6, timber)
  const oars = batch(rig, pole, 6, timber)

  sail.position.set(0, yardHeight, mastZ + .045)
  sail.name = 'sail'
  sail.castShadow = true
  sail.receiveShadow = true
  oars.mesh.name = 'oars'
  spars.put(0, 1.08, mastZ, .037, 2.14, .037, wood)
  spars.put(0, yardHeight, mastZ, .032, 1.66, .032, oak, 0, Math.PI / 2)
  for (const side of [-1, 1]) {
    spars.put(side * .47, .244, lockZ, .042, .1, .042, wood)
    spars.put(side * .47, lockHeight, lockZ, .054, .042, .054, oak)
  }
  spars.finish()
  rig.add(sail)
  return (time, equipped, moving) => {
    const phase = time * 3.2
    const sweep = moving ? .32 * Math.sin(phase) : 0
    const pitch = moving ? .355 + .21 * Math.cos(phase) : 0
    const horizontal = Math.cos(pitch)
    const vertical = Math.sin(pitch)

    if (equipped && rig.parent === null) {
      boat.add(rig)
    } else if (equipped === false && rig.parent === boat) {
      boat.remove(rig)
    }
    if (equipped) {
      sail.scale.y = moving ? 1 : .085
      sail.scale.z = moving ? 1 + .08 * Math.sin(time * 2.4) : .15
      oars.begin()
      for (const side of [-1, 1]) {
        const yaw = side * (moving ? sweep : Math.PI / 2)
        const tilt = -side * (Math.PI / 2 + pitch)
        const x = side * horizontal * Math.cos(yaw)
        const z = -side * horizontal * Math.sin(yaw)
        const pivot = side * .47

        oars.put(pivot + x * .25, lockHeight - vertical * .25, lockZ + z * .25,
          .024, 1.26, .024, oak, yaw, tilt)
        oars.put(pivot + x * .91, lockHeight - vertical * .91, lockZ + z * .91,
          .024, .38, .092, wood, yaw, tilt)
        oars.put(pivot + x * .81, lockHeight - vertical * .81, lockZ + z * .81,
          .026, .045, .094, oak, yaw, tilt)
      }
      oars.finish()
    }
    return moving && equipped ? Math.atan2(lockZ + .33 * Math.sin(sweep), .215 - .33 * vertical) : undefined
  }
}
