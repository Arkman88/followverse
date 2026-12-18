import { CylinderGeometry, Group, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry } from 'three'

import { frondGeometry } from '../world/frondGeometry.js'
import { treeGeometry } from '../world/treeGeometry.js'
import { batch } from './batch.js'
import { campfire } from './campfire.js'
import { fishingTrail } from './fishingTrail.js'
import { hearth, huts, pier } from './layout.js'

const fern = frondGeometry(7, 1, .19, .69, .36)
const barkAndLeaves = new MeshStandardMaterial({ vertexColors: true })

export const scenery = (scene, { density, foliage, path, bank, trees, coastal, dockStart, deck, level, land }, region) => {
  const { growth: { plan } } = region
  const sphere = new SphereGeometry(1, 14, 10)
  const { put: ball } = batch(scene, sphere, 1400)
  const logs = coastal ? Math.ceil((pier.edge - pier.radius - dockStart) / pier.spacing) + 1 : 0
  const { put: pole } = batch(scene, new CylinderGeometry(.9, 1, 1, 12), 32 + logs * 2)
  const fireHeight = level(hearth.x, hearth.z)
  const ferns = batch(scene, fern, 270)
  const fire = new Group()
  const animateFire = campfire(fire,
    (x, y, z, ...rest) => ball(hearth.x + x, fireHeight + y, hearth.z + z, ...rest),
    (x, y, z, ...rest) => pole(hearth.x + x, fireHeight + y, hearth.z + z, ...rest), .85)
  const [species] = trees
  const glints = batch(scene, sphere, 18, new MeshBasicMaterial())
  const updateTrail = fishingTrail(scene, sphere, path, region, level)

  fire.position.set(hearth.x, fireHeight, hearth.z)
  scene.add(fire)
  updateTrail()
  if (species) {
    const treesAtEdge = batch(scene, treeGeometry(species), 7, barkAndLeaves)

    treesAtEdge.mesh.userData.trunks = true
    for (let i = 0; i < Math.ceil(7 * density); i++) {
      const angle = i * 2.4 + .48
      const radius = 11.7 + .9 * Math.sin(i * 4)
      const x = Math.cos(angle) * radius
      const z = Math.sin(angle) * radius
      const scale = .56 + i % 3 * .12

      if (land(x, z) && plan.every(plot => Math.hypot(plot.x - x, plot.z - z) > 2.2) && huts.every(hut => Math.hypot(hut.x - x, hut.z - z) > 2.6)) {
        treesAtEdge.put(x, level(x, z), z, scale, scale, scale, 0xffffff, angle)
      }
    }
  }
  for (let i = 0; i < 450 * density; i++) {
    const x = Math.random() * 25 - 12
    const z = Math.random() * 25 - 12
    const size = .045 + Math.random() * .13

    if ((x < -2.5 || x > 11.7 || Math.abs(z) > 10.8) && land(x, z)) {
      if (i % 2 === 0 && Math.hypot(x, z) < 13) {
        ferns.put(x, level(x, z) + .01, z, size * 1.6, size * 2, size * 1.6, i % 4 ? foliage : 0x62933c, i)
      } else {
        ball(x, level(x, z) + .025, z, size, size, size * .7, i % 6 ? foliage : bank)
      }
    }
  }
  for (let i = 0; i < logs; i++) {
    const x = pier.edge - pier.radius - i * pier.spacing

    pole(x, deck - pier.radius, pier.z, pier.radius, pier.length, pier.radius, 0xb67846, 0, 0, Math.PI / 2)
    if (i % 4 === 0) {
      for (const side of [-1, 1]) {
        const z = pier.z + side * 1.5
        const y = level(x, z) - .12

        pole(x, (deck + y) / 2, z, .09, Math.max(.1, deck - y), .09, 0x70442a)
      }
    }
  }
  for (let i = 0; i < 6; i++) {
    const x = 4.2 + i * .42
    const z = 11.82 + Math.sin(i * .65) * .34
    const y = level(x, z)
    const height = .79 - i * .085

    if (land(x, z)) {
      ball(x, y + .16, z, .25, .2, .23, 0xd3b795, i)
      for (const side of [-1, 1]) {
        ball(x, y + height * .49, z + side * .337, .083, height * .62, .093, 0xe3cfa3, 0, 0, side * .78)
      }
      if (density > 0) {
        ferns.put(x, y + .02, z - .51, .53, .72, .52, 0x658641, i)
      }
    }
  }
  glints.mesh.castShadow = false
  return (time, minutes) => {
    updateTrail()
    animateFire(time)
    glints.begin()
    if (minutes >= 1080 || minutes < 360) {
      for (let i = 0; i < 18; i++) {
        const angle = i * 2.4
        const size = .021 + .014 * Math.sin(time * 2.3 + i)
        const x = 3 + Math.sin(angle) * 8 + Math.sin(time * .57 + i)
        const z = 8 * Math.cos(angle) + Math.cos(time * .42 + i)

        glints.put(x, level(x, z) + .86 + .51 * Math.sin(i + time), z, size, size, size, 0xffeb78)
      }
    }
    glints.finish()
  }
}
