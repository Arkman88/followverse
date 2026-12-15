import { CylinderGeometry, MeshBasicMaterial, MeshStandardMaterial, SphereGeometry } from 'three'

import { frondGeometry } from '../world/frondGeometry.js'
import { treeGeometry } from '../world/treeGeometry.js'
import { batch } from './batch.js'
import { campfire } from './campfire.js'
import { fishingTrail } from './fishingTrail.js'
import { fire, huts, pier, sites } from './layout.js'
import { shelter } from './shelter.js'

const fern = frondGeometry(7, 1, .19, .69, .36)
const barkAndLeaves = new MeshStandardMaterial({ vertexColors: true })

export const scenery = (scene, { density, foliage, path, bank, width, trees, dry, coastal, bankX, distanceToWater, start, end }, region) => {
  const { growth: { plan, roofSides } } = region
  const sphere = new SphereGeometry(1, 14, 10)
  const { put: ball } = batch(scene, sphere, 1400)
  const { put: pole } = batch(scene, new CylinderGeometry(.9, 1, 1, 12), 112)
  const addShelter = shelter(scene, huts.length, roofSides)
  const ferns = batch(scene, fern, 270)
  const [species] = trees
  const animateFire = campfire(scene, ball, pole, 1)
  const glints = batch(scene, sphere, 118, new MeshBasicMaterial())
  const updateTrail = fishingTrail(scene, sphere, path, region)
  const wood = 0x885032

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

      if (distanceToWater(x, z) > .6 && plan.every(plot => Math.hypot(plot.x - x, plot.z - z) > 2.2) && huts.every(hut => Math.hypot(hut.x - x, hut.z - z) > 2.6)) {
        treesAtEdge.put(x, 0, z, scale, scale, scale, 0xffffff, angle)
      }
    }
  }
  for (let i = 0; i < 450 * density; i++) {
    const x = Math.random() * 25 - 12
    const z = Math.random() * 25 - 12
    const size = .045 + Math.random() * .13

    if (distanceToWater(x, z) > .7) {
      if (i % 2 === 0 && Math.hypot(x, z) < 13) {
        ferns.put(x, .01, z, size * 1.6, size * 2, size * 1.6, i % 4 ? foliage : 0x62933c, i)
      } else {
        ball(x, .025, z, size, size, size * .7, i % 6 ? foliage : bank)
      }
    }
  }
  for (let i = 0; i < 140; i++) {
    const z = start + Math.random() * (end - start)
    const x = bankX(z) - (coastal || i % 2 ? 0 : 2 * width) - .4 + Math.random() * .8
    const size = .1 + Math.random() ** 3 * .64

    if (Math.abs(z - pier.z) > pier.length / 2 + size) {
      ball(x, -.15, z, size, size * .8, size, i % 3 ? 0x889c97 : 0xc4bdab)
    }
  }
  for (const { x, z } of sites.slice(1)) {
    for (let j = 0; j < 25; j++) {
      const t = j / 25

      ball(fire.x + (x - fire.x) * t, -.055, z * t, .81, .072, .81, path)
    }
  }
  ball(fire.x, -.08, 0, 3.2, .12, 3.2, path)
  for (let j = 0; j < pier.logs; j++) {
    pole(pier.start + j * pier.spacing, pier.y, pier.z, pier.radius, pier.length, pier.radius, 0xb67846, 0, 0, Math.PI / 2)
  }
  for (const [index, { x, z }] of huts.entries()) {
    const yaw = Math.atan2(fire.x - x, fire.z - z) + 1.14
    const px = x + 1.48 * Math.sin(yaw)
    const pz = z + 1.48 * Math.cos(yaw)

    for (let j = -1; j <= 1; j++) {
      pole(px + j * .082 * Math.sin(yaw), .084, pz + j * .082 * Math.cos(yaw),
        .051, .66 + j * .083, .051, wood, yaw, Math.PI / 2)
    }
    for (const side of [-1, 1]) {
      pole(px + side * .17 * Math.cos(yaw), .083, pz - side * .17 * Math.sin(yaw),
        .134, .048, .134, 0xd9ae72, yaw, Math.PI / 2)
    }
    addShelter(x, z, 1.49, 2.72 + index % 3 * .13, index)
  }
  for (let j = 0; j < 4; j++) {
    pole(8 + j % 2 * .5, .23 + Math.floor(j / 2) * .44, -6, .24, 2, .24, wood, 0, 0, Math.PI / 2)
  }
  for (let i = 0; i < 16; i++) {
    const z = start + (i + .5) * (end - start) / 16
    const x = bankX(z) + (coastal || i % 2 ? .18 : -2 * width - .18)
    const height = .35 + .25 * Math.sin(i * 4) ** 2

    if (Math.abs(z - pier.z) > pier.length / 2 + .2) {
      pole(x, height / 2, z, .038, height, .038, 0x577236)
      ferns.put(x, height * .42, z, .18, .09, .18, 0x7da141, i)
      ferns.put(x, height * .73, z, .12, .06, .12, 0x90b349, i)
    }
  }
  for (let i = 0; i < 9; i++) {
    const x = -2 + Math.sin(i * 2.4) * .84
    const z = -5 + Math.cos(i * 2.4) * .73

    ferns.put(x, .01, z, .42, .64, .42, dry > .6 ? 0x959445 : 0x458944, i)
    ball(x + .2, .06, z, .07, .065, .12, 0xa86a34, i)
  }
  for (let i = 0; i < 6; i++) {
    const x = 4.2 + i * .42
    const z = 11.82 + Math.sin(i * .65) * .34
    const height = .79 - i * .085

    ball(x, .16, z, .25, .2, .23, 0xd3b795, i)
    for (const side of [-1, 1]) {
      ball(x, height * .49, z + side * .337, .083, height * .62, .093, 0xe3cfa3, 0, 0, side * .78)
    }
    ferns.put(x, .02, z - .51, .53, .72, .52, 0x658641, i)
  }
  glints.mesh.castShadow = false
  return (time, hearth, minutes) => {
    updateTrail()
    animateFire(time, hearth)
    glints.begin()
    for (let i = 0; i < 100; i++) {
      const z = start + (i * 7.31 + time * .65) % (end - start)

      glints.put(bankX(z) - width + Math.sin(i * 82) * (width - .56), -.245, z, .035, .009, .12 + i % 4 * .055, 0x94f6ee, Math.atan(bankX(z + .5) - bankX(z - .5)))
    }
    if (minutes >= 1080 || minutes < 360) {
      for (let i = 0; i < 18; i++) {
        const angle = i * 2.4
        const size = .021 + .014 * Math.sin(time * 2.3 + i)

        glints.put(3 + Math.sin(angle) * 8 + Math.sin(time * .57 + i), .86 + .51 * Math.sin(i + time),
          8 * Math.cos(angle) + Math.cos(time * .42 + i), size, size, size, 0xffeb78)
      }
    }
    glints.finish()
  }
}
