import { BoxGeometry, CylinderGeometry, SphereGeometry } from 'three'

import { batch } from './batch.js'
import { canBuild } from './development.js'
import { drawDistrict } from './drawDistrict.js'
import { drawGarden } from './drawGarden.js'
import { drawMarket } from './drawMarket.js'
import { thatchBatch } from './thatchBatch.js'

export const workplaces = (scene, { growth, residents, water }) => {
  const boards = batch(scene, new BoxGeometry(), 256)
  const posts = batch(scene, new CylinderGeometry(.84, 1, 1, 10), 64)
  const goods = batch(scene, new SphereGeometry(1, 9, 6), 160)
  const roofs = thatchBatch(scene, 12, 16)
  const groups = [boards, posts, goods, roofs]
  const parts = { boards, posts, goods, roofs }
  const { accent } = growth
  const wood = 0x965735
  const linen = 0xffe7ba
  const build = project => {
    const { x, z, model, upgraded } = project

    if (upgraded !== undefined) {
      drawDistrict(parts, project, accent)
    } else if (model === 'garden') {
      drawGarden(parts, project)
    } else if (model === 'market') {
      drawMarket(parts, project, accent, water)
    } else if (model === 'lighthouse' || model === 'observatory') {
      posts.put(x, 1.2, z, .71, 2.4, .71, linen)
      posts.put(x, 1.4, z, .73, .41, .73, water ? 0xcf5034 : 0x367b92)
      posts.put(x, .13, z, .83, .26, .83, 0x81736a)
      posts.put(x, 2.36, z, .82, .14, .82, wood)
      boards.put(x, .53, z + .65, .41, .84, .12, 0x643c29)
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4

        boards.put(x + .62 * Math.sin(angle), 1.93, z + .62 * Math.cos(angle),
          .15, .36, .08, 0x354658, angle)
        if (water) {
          posts.put(x + .51 * Math.sin(angle), 2.68, z + .51 * Math.cos(angle), .035, .58, .035, wood)
        }
      }
      if (water) {
        posts.put(x, 2.68, z, .48, .56, .48, 0xffcc42)
        roofs.put(x, 3.24, z, .89, .7, .89, 0xffffff)
      } else {
        goods.put(x, 2.4, z, .75, .52, .75, 0x447793)
        posts.put(x + .52, 2.86, z, .14, 1.28, .14, 0xe9aa54, 0, -.94)
      }
    } else if (model === 'pottery') {
      posts.put(x, .34, z, 1, .68, 1, wood)
      for (let i = -1; i <= 1; i++) {
        const center = x + i * .55

        posts.put(center, .92, z, .249, .07, .249, linen)
        posts.put(center, 1.274, z, .115, .012, .115, 0x532917)
        goods.put(center, .9, z, .24, .33, .24, 0xdb7146)
        posts.put(center, 1.2, z, .15, .13, .15, 0xffad65)
      }
    } else {
      for (const side of [-1, 1]) {
        posts.put(x + side * .94, .8, z, .07, 1.6, .07, wood)
      }
      boards.put(x, .4, z, 2.05, .1, .11, wood)
      boards.put(x, 1.5, z, 2.12, .1, .1, wood)
      if (model === 'loom') {
        for (const y of [.51, 1.35]) {
          boards.put(x, y, z, 1.69, .072, .093, wood)
        }
        for (let i = -5; i <= 5; i++) {
          boards.put(x + i * .145, .32, z, .047, .18, .043, linen)
        }
      }
      for (let i = -3; i <= 3; i++) {
        const shade = model === 'loom' ? (i % 2 ? linen : accent) : 0xc59155

        if (model === 'rack') {
          const center = x + i * .23

          goods.put(center, .81, z, .112, .09, .043, 0x527581)
          goods.put(center, 1.34, z + .08, .023, .023, .023, 0x23384b)
          goods.put(center, 1.14, z, .09, .36, .1, 0x78b4c6)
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
      const completed = []

      built = level
      fraction = stage
      for (const group of groups) {
        group.begin()
      }
      for (let i = 0; i < level; i++) {
        const project = plan[i]

        completed[project.plot] = project
      }
      for (const project of completed) {
        build(project)
      }
      if (stage > 0) {
        const base = next.z + (next.upgraded ? .96 : 0)

        for (let i = 0; i < stage; i++) {
          posts.put(next.x, .105 + i * .182, base, .107, 1.67, .107, wood, 0, Math.PI / 2)
          for (const side of [-1, 1]) {
            posts.put(next.x + side * .84, .105 + i * .182, base, .085, .017, .085, linen, 0, Math.PI / 2)
          }
        }
        for (const side of [-1, 1]) {
          boards.put(next.x + side * .61, stage * .1, base, .063, stage * .2, .23, 0xc6a574)
        }
      }
      for (const group of groups) {
        group.finish()
      }
    }
  }
}
