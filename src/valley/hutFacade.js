import { BoxGeometry } from 'three'

import { batch } from './batch.js'
import { fire } from './layout.js'

export const hutFacade = (scene, limit) => {
  const { put, finish } = batch(scene, new BoxGeometry(), limit * 15)
  const timber = 0x633c26

  return (x, z, radius, height, side = 1) => {
    const yaw = Math.atan2(fire.x - x, -z)
    const windowYaw = yaw + side * Math.PI / 3
    const board = (angle, offset, y, depth, width, h, thickness, tint) => {
      const sin = Math.sin(angle)
      const cos = Math.cos(angle)

      put(
        x + radius * (sin * depth + cos * offset), y * height,
        z + radius * (cos * depth - sin * offset),
        width * radius, h * height, thickness * radius, tint, angle
      )
    }

    board(yaw, 0, .36, .96, .65, .72, .14, timber)
    for (let i = -1; i <= 1; i++) {
      board(yaw, i * .17, .32, 1.035, .158, .64, .035, i === 0 ? 0xb67a45 : 0xa26738)
    }
    for (const y of [.13, .51]) {
      board(yaw, 0, y, 1.06, .54, .055, .04, timber)
    }
    board(yaw, 0, .71, .99, .8, .09, .19, 0x855332)
    board(yaw, 0, .035, 1.12, .82, .07, .32, 0xa18a71)
    board(windowYaw, 0, .53, .98, .4, .37, .1, timber)
    board(windowYaw, 0, .53, 1.035, .32, .29, .025, 0x382822)
    for (const offset of [-.17, 0, .17]) {
      board(windowYaw, offset, .53, 1.055, .033, .35, .045, 0xbf8751)
    }
    board(windowYaw, 0, .53, 1.06, .38, .032, .05, 0xbf8751)
    board(windowYaw, 0, .34, 1, .49, .05, .22, 0x89522e)
    finish()
  }
}
