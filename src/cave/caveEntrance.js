import { Group, Matrix4, Vector3 } from 'three'

import { directionOf, surface } from '../world/regions.js'
import { caveCliff } from './caveCliff.js'
import { caveTorches, torchOffset, torchHeight } from './caveTorches.js'

export const caveEntrance = () => {
  const axis = directionOf([141, 69])
  const east = new Vector3(axis.z, 0, -axis.x).normalize()
  const south = new Vector3().crossVectors(east, axis)
  const approach = { outward: south, distance: 13, seconds: 1.35 }
  const root = new Group()
  const sconces = new Group()
  const scale = 2.65
  const mountY = -2.48
  const mountZ = 3.92
  const cliff = caveCliff(torchOffset * scale, mountY + torchHeight * scale, mountZ + .34 * scale)
  const torches = caveTorches(sconces, { dynamicLights: false })
  const target = new Vector3(0, 1.4, .45)
  const update = (camera, time) => {
    sconces.visible = camera.position.distanceToSquared(target) < 160 ** 2
    if (sconces.visible) {
      torches.update(time)
    }
  }

  root.position.copy(axis).multiplyScalar(surface(axis))
  root.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(east, axis, south))
  sconces.position.set(0, mountY, mountZ)
  sconces.scale.setScalar(scale)
  root.add(cliff, sconces)
  root.localToWorld(target)
  return { root, axis, target, update, approach }
}
