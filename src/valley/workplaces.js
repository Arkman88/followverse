import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry } from 'three'

import { batch } from './batch.js'
import { canBuild } from './development.js'

export const workplaces = (scene, { growth, residents, water }) => {
  const boards = batch(scene, new BoxGeometry(), 100)
  const posts = batch(scene, new CylinderGeometry(.84, 1, 1, 10), 55)
  const goods = batch(scene, new SphereGeometry(1, 9, 6), 80)
  const roofs = batch(scene, new ConeGeometry(1, 1, 12), 4)
  const groups = [boards, posts, goods, roofs]
  const wood = 0x965735
  const linen = 0xffe7ba
  const build = ({ x, z, model }) => {
    if (model === 'garden') {
      for (let row = -1; row <= 1; row++) {
        boards.put(x, .09, z + row * .48, 2.2, .18, .42, 0x874627)
        for (let i = -2; i <= 2; i++) {
          goods.put(x + i * .41, .24, z + row * .48, .19, .2, .18, i % 2 ? 0x98ca32 : 0x498e32)
          goods.put(x + i * .41, .37, z + row * .48, .09, .1, .09, 0x91b34a)
        }
      }
    } else if (model === 'market') {
      for (const side of [-1, 1]) {
        posts.put(x + side, .86, z, .07, 1.72, .07, wood)
      }
      boards.put(x, .49, z, 2.3, .26, .92, wood)
      for (let i = -3; i <= 3; i++) {
        boards.put(x + i * .34, 1.69, z, .34, .13, 1.6, i % 2 ? linen : 0xd44b36, 0, 0, .12)
        goods.put(x + i * .29, .73, z, .14, .15, .22, water ? 0x91deea : i % 2 ? 0xd5a565 : 0x9b6339)
      }
    } else if (model === 'lighthouse' || model === 'observatory') {
      posts.put(x, 1.2, z, .71, 2.4, .71, linen)
      posts.put(x, 1.4, z, .73, .41, .73, water ? 0xcf5034 : 0x367b92)
      if (water) {
        posts.put(x, 2.68, z, .48, .56, .48, 0xffcc42)
        roofs.put(x, 3.24, z, .89, .7, .89, 0xce4732)
      } else {
        goods.put(x, 2.4, z, .75, .52, .75, 0x447793)
        posts.put(x + .52, 2.86, z, .14, 1.28, .14, 0xe9aa54, 0, -.94)
      }
    } else if (model === 'pottery') {
      posts.put(x, .34, z, 1, .68, 1, wood)
      for (let i = -1; i <= 1; i++) {
        goods.put(x + i * .55, .9, z, .24, .33, .24, 0xdb7146)
        posts.put(x + i * .55, 1.2, z, .15, .13, .15, 0xffad65)
      }
    } else {
      for (const side of [-1, 1]) {
        posts.put(x + side * .94, .8, z, .07, 1.6, .07, wood)
      }
      boards.put(x, 1.5, z, 2.12, .1, .1, wood)
      for (let i = -3; i <= 3; i++) {
        const shade = model === 'loom' ? (i % 2 ? linen : 0x32959b) : 0xc59155

        if (model === 'rack') {
          goods.put(x + i * .23, 1.14, z, .09, .36, .1, 0x78b4c6)
        } else {
          boards.put(x + i * .24, .94, z, model === 'rope' ? .06 : .24, 1.1, .08, shade)
        }
      }
    }
  }
  let built = -1
  let fraction = -1

  return () => {
    const { plan, level, progress } = growth
    const next = plan[level]
    const stage = canBuild(residents, growth) ? 1 + Math.floor(progress * 3 / next.cost) : 0

    if (built !== level || fraction !== stage) {
      built = level
      fraction = stage
      for (const group of groups) {
        group.begin()
      }
      for (let i = 0; i < level; i++) {
        build(plan[i])
      }
      for (let i = 0; i < stage; i++) {
        boards.put(next.x, .1 + i * .2, next.z, 1.65, .18, 1.12, wood)
      }
      for (const { mesh } of groups) {
        if (mesh.instanceColor) {
          mesh.instanceColor.needsUpdate = true
        }
      }
    }
  }
}
