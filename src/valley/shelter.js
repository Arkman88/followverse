import { BoxGeometry, CylinderGeometry } from 'three'

import { batch } from './batch.js'

const STONE = 0xffedcc
const WALLS = [0xf7daa7, 0xfff1d4, 0xeac18e]
const TILES = [0xb6472d, 0xd76238, 0xa83c29]
export const SHELTER_STAGES = 13

export const shelter = (scene, limit, sides) => {
  const masonry = batch(scene, new BoxGeometry(), limit * 32)
  const columns = batch(scene, new CylinderGeometry(.85, 1, 1, sides), limit * 4)

  return ({ x, z, yaw, base = 0 }, radius, height, variant, start = 0, end = SHELTER_STAGES) => {
    const sin = Math.sin(yaw)
    const cos = Math.cos(yaw)
    const wall = WALLS[variant % WALLS.length]
    const tile = TILES[variant % TILES.length]
    const part = (group, u, y, v, w, h, d, tint, tilt = 0) => {
      group.put(x + radius * (u * cos + v * sin), y * height, z + radius * (v * cos - u * sin),
        w * radius, h * height, d * radius, tint, yaw, tilt)
    }

    masonry.setBase(base)
    columns.setBase(base)
    for (let stage = start; stage < end; stage++) {
      if (stage === 0) {
        part(masonry, 0, .025, 0, 1.56, .05, 1.68, 0xd8bb92)
        part(masonry, 0, .055, 0, 1.48, .04, 1.6, STONE)
      } else if (stage === 1) {
        part(masonry, 0, .38, -.68, 1.34, .62, .1, wall)
      } else if (stage <= 3) {
        const side = stage === 2 ? -1 : 1

        part(masonry, side * .63, .38, -.11, .1, .62, 1.12, wall)
        part(masonry, side * .686, .41, -.13, .02, .21, .3, 0x324957)
        part(masonry, side * .69, .29, -.13, .08, .035, .38, STONE)
        part(masonry, side * .46, .38, .43, .44, .62, .1, wall)
      } else if (stage <= 7) {
        const u = [-.63, -.26, .26, .63][stage - 4]

        part(columns, u, .37, .69, .066, .56, .066, STONE)
        for (const y of [.1, .65]) {
          part(masonry, u, y, .69, .18, .06, .18, STONE)
        }
      } else if (stage === 8) {
        part(masonry, 0, .69, 0, 1.55, .08, 1.6, STONE)
        part(masonry, 0, .738, 0, 1.59, .026, 1.63, 0x277578)
      } else if (stage === 9) {
        for (let row = 0; row < 5; row++) {
          part(masonry, 0, .77 + row * .045, 0, 1.4 - row * .28, .046, 1.51, STONE)
        }
      } else if (stage < 12) {
        const side = stage === 10 ? -1 : 1
        const slope = Math.atan2(.25 * height, .84 * radius)

        part(masonry, side * .42, .865, 0, .87 / Math.cos(slope), .06, 1.76, tile, -side * slope)
      } else {
        part(masonry, 0, .995, 0, .12, .066, 1.81, 0xe88751)
        part(masonry, 0, .826, .77, .13, .067, .045, 0xd59a32, Math.PI / 4)
      }
    }
    masonry.finish()
    columns.finish()
  }
}
