import { BoxGeometry, CylinderGeometry, SphereGeometry } from 'three'

import { batch } from './batch.js'
import { drawDistrict } from './drawDistrict.js'

export const workplaces = (scene, { growth, water }) => {
  const boards = batch(scene, new BoxGeometry(), 256)
  const posts = batch(scene, new CylinderGeometry(.9, 1, 1, 12), 112)
  const goods = batch(scene, new SphereGeometry(1, 10, 7), 64)
  const groups = [boards, posts, goods]
  const { accent, material, symbol } = growth
  const parts = { boards, posts, goods, water, accent, material, symbol }
  const wood = 0x965735
  const linen = 0xffe7ba
  let built = -1
  let fraction = -1

  return (epochProgress = 1) => {
    const { plan, level, progress } = growth
    const next = plan[level]
    const visible = Math.min(level, Math.floor(epochProgress * (level + 1)))
    const stage = epochProgress === 1 && next && progress > 0 ? 1 + Math.floor(progress * 3 / next.cost) : 0

    if (built !== visible || fraction !== stage) {
      const completed = []

      built = visible
      fraction = stage
      for (const group of groups) {
        group.begin()
      }
      for (let i = 0; i < visible; i++) {
        const project = plan[i]

        completed[project.plot] = project
      }
      for (const project of completed) {
        drawDistrict(parts, project)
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
