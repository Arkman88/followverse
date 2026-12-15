import { BoxGeometry, CylinderGeometry, SphereGeometry } from 'three'

import { batch } from './batch.js'
import { campfire, STONE_COUNT } from './campfire.js'
import { huts } from './layout.js'
import { shelter } from './shelter.js'

export const raft = (scene, residents, { roofSides }) => {
  const { put: plank } = batch(scene, new BoxGeometry(), 300)
  const poles = batch(scene, new CylinderGeometry(1, 1, 1, 12), 100)
  const addShelter = shelter(scene, huts.length, roofSides)
  const bridges = batch(scene, new BoxGeometry(), 32)
  const roundParts = batch(scene, new SphereGeometry(1, 12, 8), STONE_COUNT + huts.length * 2 + 48)
  const animateFire = campfire(scene, roundParts.put, poles.put, .78)
  let cabins = 0

  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 5; col++) {
      const x = -4 + col * 4
      const z = -10 + row * 4

      for (let i = 0; i < 8; i++) {
        plank(x, -.12, z - 1.75 + i * .5, 3.96, .24, .48, (row + i) % 2 ? 0xd69a57 : 0xc48849)
      }
      poles.put(x, -.37, z, .28, 4, .28, 0x805334, 0, 0, Math.PI / 2)
    }
  }
  for (const x of [-5.8, 13.8]) {
    for (let z = -11; z <= 11; z += 2) {
      poles.put(x, .14, z, .12, 1.4, .12, 0x74442a)
      poles.put(x, .584, z, .137, .113, .137, 0xbf955c)
      roundParts.put(x, .827, z, .138, .067, .106, 0xede1b9, z)
      roundParts.put(x, .886, z, .069, .05, .068, 0xc6956b, z)
    }
    plank(x, .58, 0, .11, .11, 22, 0xf5d394)
  }
  return (time, hearth) => {
    const target = Math.min(huts.length, Math.ceil(residents.length / 4))

    while (cabins < target) {
      const { x, z } = huts[cabins]
      const side = cabins % 2 ? 1 : -1
      const dockX = side === 1 ? 15.5 : -7.5
      const dockZ = -8 + Math.floor(cabins / 2) * 8

      addShelter(x, z, 1.29, 2.34 + cabins % 2 * .16, cabins)
      bridges.put(dockX, -.1, dockZ, 3.2, .23, 1.6, 0xe2ad6a)
      roundParts.put(dockX + side * 2.3, -.55, dockZ, .73, .42, 2.1, 0x743d23)
      roundParts.put(dockX + side * 2.3, -.31, dockZ, .52, .22, 1.61, 0xe7b66f)
      for (const { mesh } of [bridges, roundParts]) {
        mesh.instanceMatrix.needsUpdate = true
        mesh.instanceColor.needsUpdate = true
        mesh.boundingSphere = null
      }
      cabins++
    }
    animateFire(time, hearth)
  }
}
