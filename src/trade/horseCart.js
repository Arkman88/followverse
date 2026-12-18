import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, TorusGeometry } from 'three'

import { batch } from '../valley/batch.js'

const rim = new TorusGeometry(.323, .035, 6, 24)
const iron = new MeshStandardMaterial({ color: 0x48382a })
const wood = 0x99512a

export const horseCart = scene => {
  const boards = batch(scene, new BoxGeometry(), 24)
  const hubs = batch(scene, new CylinderGeometry(1, 1, 1, 10), 3)
  const axle = new Group()
  const spokes = batch(axle, new BoxGeometry(), 8)

  axle.position.set(0, .358, -.18)
  scene.add(axle)
  boards.put(0, .415, -.16, .83, .09, 1.15, wood)
  boards.put(0, .625, -.49, .68, .33, .4, 0xd69948)
  for (const side of [-1, 1]) {
    const wheel = new Mesh(rim, iron)

    wheel.position.x = side * .5
    wheel.rotation.y = Math.PI / 2
    wheel.castShadow = true
    axle.add(wheel)
    for (let i = 0; i < 4; i++) {
      spokes.put(side * .5, 0, 0, .049, .64, .044, wood, 0, 0, i * Math.PI / 4)
    }
    hubs.put(side * .5, .358, -.18, .079, .17, .079, 0xc38b4b, 0, 0, Math.PI / 2)
    boards.put(side * .19, .632, -.49, .045, .34, .42, 0x6b3925)
    boards.put(side * .39, .563, -.16, .055, .205, 1.15, 0xc47b39)
    boards.put(side * .31, .573, 1, .054, .06, 1.56, wood, 0, 0, -.19)
    boards.put(side * .121, 1.048, 1.118, .018, .018, 1.78, 0x573422, 0, 0, -.124)
    boards.put(side * .31, .707, 1.72, .19, .068, .08, 0xc99953)
  }
  boards.finish()
  hubs.finish()
  spokes.finish()
  return time => {
    axle.rotation.x = time * 4.3
  }
}
