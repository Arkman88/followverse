import { ConeGeometry, CylinderGeometry, MeshBasicMaterial, MeshStandardMaterial, PointLight, SphereGeometry } from 'three'

import { frondGeometry } from '../world/frondGeometry.js'
import { treeGeometry } from '../world/treeGeometry.js'
import { batch } from './batch.js'
import { fire, huts, pier, sites } from './layout.js'

const fern = frondGeometry(7, 1, .19, .69, .36)
const barkAndLeaves = new MeshStandardMaterial({ vertexColors: true })
const houses = [
  { wall: 0xffce91, thatch: [0xa64c29, 0xe17a35, 0xffb94e] },
  { wall: 0xffdeac, thatch: [0x80402c, 0xbf5532, 0xe9854c] },
  { wall: 0xe6ae75, thatch: [0x93602e, 0xd39239, 0xffcf67] }
]

export const scenery = (scene, { density, foliage, path, bank, width, trees, dry, river }, { accent, plan, roofSides }) => {
  const sphere = new SphereGeometry(1, 14, 10)
  const { put: ball } = batch(scene, sphere, 1400)
  const { put: pole } = batch(scene, new CylinderGeometry(.9, 1, 1, 12), 120)
  const { put: roof } = batch(scene, new ConeGeometry(1, 1, roofSides), 18)
  const ferns = batch(scene, fern, 270)
  const [species] = trees
  const glow = batch(scene, sphere, 12, new MeshBasicMaterial())
  const foam = batch(scene, sphere, 100, new MeshBasicMaterial())
  const light = new PointLight(0xff872b, 12, 5)
  const wood = 0x885032

  if (species) {
    const treesAtEdge = batch(scene, treeGeometry(species), 7, barkAndLeaves)

    for (let i = 0; i < Math.ceil(7 * density); i++) {
      const angle = i * 2.4 + .48
      const radius = 11.7 + .9 * Math.sin(i * 4)
      const x = Math.cos(angle) * radius
      const z = Math.sin(angle) * radius
      const scale = .56 + i % 3 * .12

      if (Math.abs(x - river(z)) > width + .6 && plan.every(plot => Math.hypot(plot.x - x, plot.z - z) > 2.2) && huts.every(hut => Math.hypot(hut.x - x, hut.z - z) > 2.6)) {
        treesAtEdge.put(x, 0, z, scale, scale, scale, 0xffffff, angle)
      }
    }
  }
  for (let i = 0; i < 450 * density; i++) {
    const x = Math.random() * 25 - 12
    const z = Math.random() * 25 - 12
    const size = .045 + Math.random() * .13

    if (Math.abs(x - river(z)) > width + .7) {
      if (i % 2 === 0 && Math.hypot(x, z) < 13) {
        ferns.put(x, .01, z, size * 1.6, size * 2, size * 1.6, i % 4 ? foliage : 0x62933c, i)
      } else {
        ball(x, .025, z, size, size, size * .7, i % 6 ? foliage : bank)
      }
    }
  }
  for (let i = 0; i < 140; i++) {
    const z = Math.random() * 16 - 8
    const x = river(z) + (i % 2 ? 1 : -1) * (width - .4 + Math.random() * .8)
    const size = .1 + Math.random() ** 3 * .64

    ball(x, -.15, z, size, size * .8, size, i % 3 ? 0x889c97 : 0xc4bdab)
  }
  for (const { x, z } of sites) {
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
    const yaw = Math.atan2(fire.x - x, -z)
    const { wall, thatch } = houses[index % houses.length]
    const rise = index % 2 * .17 + (roofSides === 4 ? .6 : 0)
    const windowAngle = yaw + (index % 2 ? 1 : -1) * Math.PI / 3
    const windowX = x + Math.sin(windowAngle) * 1.3
    const windowZ = z + Math.cos(windowAngle) * 1.3

    pole(x, .7, z, 1.37, 1.4, 1.37, wall)
    ball(windowX, .81, windowZ, .25, .25, .065, 0x623827, windowAngle)
    pole(windowX, .81, windowZ, .035, .48, .035, wood)
    ball(x + Math.sin(yaw) * 1.31, .34, z + Math.cos(yaw) * 1.31, .46, .78, .13, 0x543328, yaw)
    for (let j = 0; j < 3; j++) {
      const radius = 1.84 - j * .43

      roof(x, 2.04 + j * .39 + rise * .5, z, radius, 1.68 - j * .27 + rise, radius, j === 1 ? accent : thatch[j])
    }
    for (let j = 0; j < 12; j++) {
      const a = yaw + (j + .5) * Math.PI / 6

      pole(x + 1.3 * Math.sin(a), .67, z + 1.3 * Math.cos(a), .07, 1.34, .07, wood)
    }
  }
  for (let j = 0; j < 10; j++) {
    ball(fire.x + .86 * Math.cos(j * .63), .16, .86 * Math.sin(j * .63), .29, .23, .27, 0x777577)
  }
  for (let j = 0; j < 4; j++) {
    pole(fire.x, .28 + .06 * j, 0, .14, 1.6, .14, wood, j * .86, 1.45)
    pole(8 + j % 2 * .5, .23 + Math.floor(j / 2) * .44, -6, .24, 2, .24, wood, 0, 0, Math.PI / 2)
  }
  for (let i = 0; i < 16; i++) {
    const z = i - 7.5
    const x = river(z) + (width + .18) * (i % 2 ? 1 : -1)
    const height = .35 + .25 * Math.sin(i * 4) ** 2

    pole(x, height / 2, z, .038, height, .038, 0x577236)
    ferns.put(x, height * .42, z, .18, .09, .18, 0x7da141, i)
    ferns.put(x, height * .73, z, .12, .06, .12, 0x90b349, i)
  }
  for (let i = 0; i < 9; i++) {
    const x = -2 + Math.sin(i * 2.4) * .84
    const z = -5 + Math.cos(i * 2.4) * .73

    ferns.put(x, .01, z, .42, .64, .42, dry > .6 ? 0x959445 : 0x458944, i)
    ball(x + .2, .06, z, .07, .065, .12, 0xa86a34, i)
  }
  glow.mesh.castShadow = false
  foam.mesh.castShadow = false
  light.position.set(fire.x, 1.2, 0)
  scene.add(light)
  return time => {
    light.intensity = 12 + .84 * Math.sin(time * 7) + .47 * Math.sin(time * 13)
    glow.begin()
    foam.begin()
    for (let i = 0; i < 9; i++) {
      const h = .4 + .21 * Math.sin(7 * time + i * 4)

      glow.put(fire.x + .33 * Math.sin(i), .65, .33 * Math.cos(i), .24, h, .22, i % 2 ? 0xff7313 : 0xffdc50, 0, .25 * Math.sin(i + time))
    }
    for (let i = 0; i < 100; i++) {
      const z = (i * 7.31 + time * .65) % 16 - 8

      foam.put(river(z) + Math.sin(i * 82) * (width - .56), -.245, z, .035, .009, .12 + i % 4 * .055, 0x94f6ee, Math.atan(river(z + .5) - river(z - .5)))
    }
  }
}
