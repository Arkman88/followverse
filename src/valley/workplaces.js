import { BoxGeometry, CylinderGeometry, SphereGeometry } from 'three'

import { batch } from './batch.js'
import { canBuild } from './development.js'
import { drawDistrict } from './drawDistrict.js'
import { drawEmblem } from './drawEmblem.js'
import { drawForage } from './drawForage.js'
import { drawRack } from './drawRack.js'
import { drawStonework } from './drawStonework.js'
import { drawStores } from './drawStores.js'
import { drawUpgrade } from './drawUpgrade.js'
import { stretchedHide } from './stretchedHide.js'
import { thatchBatch } from './thatchBatch.js'

export const workplaces = (scene, { growth, residents, water }) => {
  const boards = batch(scene, new BoxGeometry(), 96)
  const posts = batch(scene, new CylinderGeometry(.84, 1, 1, 10), 336)
  const goods = batch(scene, new SphereGeometry(1, 9, 6), 320)
  const roofs = thatchBatch(scene, 12, 2)
  const shelters = thatchBatch(scene, 12, 1, Math.PI / 6)
  const skins = stretchedHide(scene)
  const groups = [boards, posts, goods, roofs, skins, shelters]
  const { accent, material, symbol } = growth
  const parts = { boards, posts, goods, roofs, skins, shelters, water, accent, material, symbol }
  const wood = 0x965735
  const linen = 0xffe7ba
  const build = project => {
    const { x, z, model, upgraded } = project

    if (upgraded !== undefined) {
      drawDistrict(parts, project)
      if (model === 'totem') {
        drawEmblem(parts, x, .991, z + .235, 1.23, 0xffdf9f)
      } else if (model === 'art') {
        drawEmblem(parts, x + .5, .83, z + .314, .73, accent)
      } else if (model === 'barter' && upgraded) {
        boards.put(x, 1.5, z - .327, .42, .62, .062, 0x693d2b)
        drawEmblem(parts, x, 1.5, z - .29, .86, 0xffdf9f)
      }
      if (upgraded) {
        drawUpgrade(parts, project)
      }
    } else if (model === 'forage') {
      drawForage(parts, project, water)
    } else if (model === 'drying' || model === 'tanning') {
      drawRack(parts, project, water)
    } else if (model === 'stores') {
      drawStores(parts, project, water)
    } else if (model === 'stonework') {
      drawStonework(parts, project, water)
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
