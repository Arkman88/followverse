import { ConeGeometry, CylinderGeometry, MeshBasicMaterial, PointLight, SphereGeometry } from 'three'

import { batch } from './batch.js'
import { fire, huts, river, sites } from './layout.js'

export const scenery = (scene, { density, foliage, path, bank, width }) => {
  const sphere = new SphereGeometry(1, 14, 10)
  const { put: ball } = batch(scene, sphere, 1400)
  const { put: pole } = batch(scene, new CylinderGeometry(.9, 1, 1, 12), 120)
  const { put: roof } = batch(scene, new ConeGeometry(1, 1, 16), 18)
  const glow = batch(scene, sphere, 12, new MeshBasicMaterial())
  const foam = batch(scene, sphere, 100, new MeshBasicMaterial())
  const light = new PointLight(0xff872b, 12, 5)
  const wood = 0x885032

  for (let i = 0; i < 750 * density; i++) {
    const x = Math.random() * 25 - 12
    const z = Math.random() * 25 - 12
    const size = .045 + Math.random() * .13

    if (Math.abs(x - river(z)) > width + .7) {
      ball(x, .025, z, size, size, size * .7, i % 6 ? foliage : bank)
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
  for (let j = 0; j < 12; j++) {
    pole(-5 + j * .26, .01, 6, .16, 3.7, .16, 0xb67846, 0, 0, Math.PI / 2)
  }
  for (const { x, z } of huts) {
    const yaw = Math.atan2(fire.x - x, -z)

    pole(x, .7, z, 1.37, 1.4, 1.37, 0xf6c083)
    ball(x + Math.sin(yaw) * 1.31, .34, z + Math.cos(yaw) * 1.31, .46, .78, .13, 0x543328, yaw)
    for (let j = 0; j < 3; j++) {
      const radius = 1.84 - j * .43

      roof(x, 2.04 + j * .39, z, radius, 1.68 - j * .27, radius, [0xbc592b, 0xe18031, 0xffb546][j])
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
    ball(-2 + Math.sin(i) * .8, .38, -6 + Math.cos(i) * .6, .45, .42, .46, 0x39894a)
    ball(-2 + Math.sin(i) * .8, .8, -6 + Math.cos(i) * .6, .1, .1, .1, 0xef4452)
  }
  glow.mesh.castShadow = false
  foam.mesh.castShadow = false
  light.position.set(fire.x, 1.2, 0)
  scene.add(light)
  return time => {
    glow.begin()
    foam.begin()
    for (let i = 0; i < 9; i++) {
      const h = .4 + .21 * Math.sin(7 * time + i * 4)

      glow.put(fire.x + .33 * Math.sin(i), .65, .33 * Math.cos(i), .24, h, .22, i % 2 ? 0xff7313 : 0xffdc50, 0, .25 * Math.sin(i + time))
    }
    for (let i = 0; i < 100; i++) {
      const z = (i * 7.31 + time * .65) % 16 - 8

      foam.put(river(z) + Math.sin(i * 82) * (width - .56), -.245, z, .035, .009, .12 + i % 4 * .055, 0x94f6ee, .43 * Math.cos(z * .23))
    }
  }
}
