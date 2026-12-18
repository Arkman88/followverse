import { BoxGeometry, CylinderGeometry, SphereGeometry } from 'three'

import { foundation } from './foundation.js'
import { convertedPlots } from './convertedPlots.js'
import { batch } from './batch.js'
import { drawDistrict } from './drawDistrict.js'
import { drawStoneProject } from './drawStoneProject.js'
import { stretchedHide } from './stretchedHide.js'
import { thatchBatch } from './thatchBatch.js'

export const workplaces = (scene, { growth, water }, levelAt) => {
  const boards = batch(scene, new BoxGeometry(), 256)
  const posts = batch(scene, new CylinderGeometry(.9, 1, 1, 12), 336)
  const goods = batch(scene, new SphereGeometry(1, 10, 7), 320)
  const bases = levelAt && batch(scene, new BoxGeometry(), 16)
  const heights = []
  const groups = [boards, posts, goods]
  const { accent, material, symbol } = growth
  const parts = { boards, posts, goods, water, accent, material, symbol }
  const wood = 0x965735
  const linen = 0xffe7ba
  let converted = -1
  let built = -1
  let fraction = -1

  const place = project => {
    if (bases) {
      const y = foundation(bases, levelAt, project, 1.24)

      heights[project.plot] = y
      for (const group of groups) {
        group.setBase(y)
      }
    }
  }

  return (epochProgress = 1) => {
    const { plan, level, progress } = growth
    const next = plan[level]
    const visible = convertedPlots(level, epochProgress)
    const stage = next && progress > 0 ? 1 + Math.floor(progress * 3 / next.cost) : 0

    if (built !== level || converted !== visible || fraction !== stage) {
      const completed = []

      if (visible < level && epochProgress < 1 && parts.roofs === undefined) {
        parts.roofs = thatchBatch(scene, 12, 2)
        parts.shelters = thatchBatch(scene, 12, 1, Math.PI / 6)
        parts.skins = stretchedHide(scene)
        groups.push(parts.roofs, parts.shelters, parts.skins)
      }
      built = level
      converted = visible
      fraction = stage
      for (const group of groups) {
        group.begin()
      }
      bases?.begin()
      for (let i = 0; i < level; i++) {
        const project = plan[i]

        completed[project.plot] = project
      }
      for (const project of completed) {
        place(project)
        if (project.plot < visible) {
          drawDistrict(parts, project)
        } else {
          drawStoneProject(parts, project)
        }
      }
      if (stage > 0) {
        const base = next.z + (next.upgraded ? .96 : 0)

        if (next.upgraded && bases) {
          const y = heights[next.plot]

          boards.setBase(y)
          posts.setBase(y)
        } else {
          place(next)
        }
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
      bases?.finish()
      for (const group of groups) {
        group.finish()
      }
    }
  }
}
