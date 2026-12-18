import { drawEmblem } from './drawEmblem.js'
import { drawForage } from './drawForage.js'
import { drawRack } from './drawRack.js'
import { drawStonework } from './drawStonework.js'
import { drawStores } from './drawStores.js'
import { drawUpgrade } from './drawUpgrade.js'
import { drawStoneDistrict } from './drawStoneDistrict.js'

const models = [
  'forage', 'drying', 'stores', 'tanning', 'stonework',
  'baskets', 'fish', 'cache', 'beads', 'lodge', 'totem', 'hearth', 'art', 'barter', 'council'
]

export const drawStoneProject = (parts, { plot, x, z, upgraded }) => {
  const { boards, accent, water } = parts
  const model = models[plot]
  const project = { x, z, upgraded, model }

  if (upgraded !== undefined) {
    drawStoneDistrict(parts, project)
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
