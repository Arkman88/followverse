import { stands } from './stands.js'
import { finishZ, javelinX, laneWidth, podium, podiumZ, startZ, trackX } from './layout.js'

const marble = 0xfff3d8
const gold = 0xffbb38
const shadow = 0xab93a4
const red = 0xc44636
const blue = 0x235d87

export const architecture = ({ box, drum, gem, flame }) => {
  const pillar = (x, y, z, h) => {
    const r = h * .073

    drum(x, y + h / 2, z, r, h, r, marble)
    for (const end of [y, y + h]) {
      box(x, end, z, r * 3, .32, r * 3, marble)
      drum(x, end + Math.sign(y + h / 2 - end) * .32, z, r * 1.24, .21, r * 1.24, gold)
    }
  }
  const temple = (x, y, z, scale) => {
    const roof = y + 7 * scale
    const slope = Math.atan(.32)

    for (let i = 0; i < 3; i++) {
      box(x, y + (.2 + i * .4) * scale, z, (17 - i) * scale, .4 * scale, (11 - i) * scale, marble)
    }
    box(x, y + 4 * scale, z, 10 * scale, 5.6 * scale, 5 * scale, blue)
    box(x, y + 3.3 * scale, z + 2.55 * scale, 3 * scale, 4.3 * scale, .2 * scale, gold)
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        pillar(x + (i - 2.5) * 2.6 * scale, y + 1.2 * scale, z + side * 3.8 * scale, 5.8 * scale)
      }
      for (const offset of [-1.3, 1.3]) {
        pillar(x + side * 6.5 * scale, y + 1.2 * scale, z + offset * scale, 5.8 * scale)
      }
      box(x + side * 4 * scale, roof + 1.85 * scale, z, 8.7 * scale, .48 * scale, 11 * scale, red, 0, -side * slope)
    }
    box(x, roof, z, 16 * scale, .85 * scale, 10 * scale, marble)
    box(x, roof + .45 * scale, z, 16.4 * scale, .24 * scale, 10.4 * scale, gold)
    for (let i = 0; i < 10; i++) {
      box(x, roof + (.68 + i * .23) * scale, z, (14.5 - i * 1.48) * scale, .24 * scale, 10 * scale, marble)
    }
    for (const side of [-1, 1]) {
      for (let i = -8; i <= 8; i++) {
        box(x + i * scale * .89, roof, z + side * 5.03 * scale,
          .36 * scale, .49 * scale, .22 * scale, blue)
      }
      for (let i = 0; i < 8; i++) {
        box(x + side * 4 * scale, roof + 2.09 * scale, z + (i - 3.5) * 1.42 * scale,
          8.7 * scale, .14 * scale, .16 * scale, 0xee8657, 0, -side * slope)
      }
    }
    gem(x, roof + 1.46 * scale, z + 5.1 * scale, 1.1 * scale, .85 * scale, .35 * scale, gold)
    box(x, roof + 3.28 * scale, z, .55 * scale, .4 * scale, 11.4 * scale, gold)
  }
  const stadium = (x, z, width, length, throwing) => {
    for (let i = 4; i >= 0; i--) {
      const w = width + i * .32
      const d = length + i * .44

      drum(x, .18 - i * .024, z, w, .08, d, i === 0 ? (throwing ? 0x68a77a : 0xc36647) : (throwing ? 0x356482 : 0xe69b65))
      drum(x, .17 - i * .024, z, w + .05, .08, d + .06, marble)
    }
    if (throwing) {
      box(x, .24, startZ, 4.6, .06, .18, marble)
      for (let mark = 1; mark <= finishZ - startZ; mark++) {
        const major = mark % 3 === 0
        const tint = major ? 0xffdf8d : marble

        if (major) {
          box(x, .24, startZ + mark, 4.5, .035, .065, tint)
        }
        for (const side of [-1, 1]) {
          box(x + side * 2.3, .25, startZ + mark, major ? .56 : .24, .04, .1, tint)
        }
      }
    } else {
      for (let i = -2; i <= 2; i++) {
        box(x + i * laneWidth, .24, z, .07, .05, finishZ - startZ, marble)
      }
      box(x, .24, startZ, 3.6, .05, .2, marble)
      for (let i = 0; i < 16; i++) {
        for (let row = 0; row < 2; row++) {
          box(x + (i - 7.5) * .22, .26, finishZ + (row - .5) * .16,
            .22, .035, .16, (row + i) % 2 ? marble : 0x40364a)
        }
      }
    }
  }

  for (let i = 0; i < 6; i++) {
    box(0, .25 + i * .5, -16 - i * .5, 19 - i * .45, .5, 15 - i, i % 2 ? marble : shadow)
  }
  temple(0, 3, -18, 1)
  stadium(trackX, (startZ + finishZ) / 2, 4, 8, false)
  stadium(javelinX, (startZ + finishZ) / 2, 4, 8, true)
  for (const { x, z, height, length, yaw, trim } of stands) {
    box(x, height / 2, z, length, height, .78, trim ? gold : marble, yaw)
    if (trim) {
      box(x, height / 2, z, length, height * .78, .8, x < 0 ? red : blue, yaw)
      box(x, height - .06, z, length, .12, .84, marble, yaw)
    }
  }
  box(0, .05, 9, 6, .12, 39, marble)
  for (let i = 0; i < 20; i++) {
    const z = 6 + i * 1.1

    for (const side of [-1, 1]) {
      box(side * 2.24, .12, z, .65, .045, 1.07, blue)
      box(side * 2.24, .15, z, .36, .035, .36, i % 2 ? gold : marble, Math.PI / 4)
    }
    box(0, .115, z, .38, .028, .38, 0xd6b681, Math.PI / 4)
  }
  for (let i = 0; i < 40; i++) {
    const angle = i * Math.PI / 20
    const x = Math.sin(angle)
    const z = Math.cos(angle)

    box(x * 4.67, .36, z * 4.67, .68, .04, .5, blue, angle)
    box(x * 4.67, .39, z * 4.67, .24, .035, .24, marble, angle + Math.PI / 4)
    box(x * 2.76, 1.33, z * 2.76, .38, .06, .27, gold, angle)
  }
  for (const side of [-1, 1]) {
    box(side * 2.7, .13, 9, .16, .06, 39, gold)
    for (const z of [10, 15, 20, 25]) {
      pillar(side * 3.35, 0, z, z === 25 ? 6 : 3.6)
    }
    for (const z of [-16, 17]) {
      temple(side * 13, 0, z, .46)
    }
    for (const x of [6, 11, 16]) {
      box(side * x, .08, 13.6, 4.95, .18, 2.4, marble)
    }
  }
  for (const side of [-1, 1]) {
    for (const z of [-7, 7]) {
      const x = side * 21.7

      box(x, .35, z, 1.5, .7, 1.5, marble)
      box(x, 3.1, z, .15, 5.6, .15, gold)
      gem(x, 6, z, .34, .65, .34, gold)
      box(x, 5.4, z, 2.3, .16, .16, gold)
      box(x, 4, z, 1.82, 2.7, .13, side === 1 ? blue : red)
      gem(x, 4.1, z, .62, .88, .22, gold)
      box(x, 2.64, z, 1.84, .18, .16, gold)
    }
  }
  for (const { x, height, metal } of podium) {
    box(x, height / 2, podiumZ, 1.85, height, 2, marble)
    box(x, height, podiumZ, 1.85, .18, 2, metal)
  }
  for (let i = 0; i < 4; i++) {
    drum(0, .18 + .32 * i, 0, 5 - i * .65, .34, 5 - i * .65, i % 2 ? marble : gold)
  }
  drum(0, 2, 0, 1, 2, 1, blue)
  for (let i = 0; i < 4; i++) {
    drum(0, 2.8 + .32 * i, 0, 1.6 + i * .33, .34, 1.6 + i * .33, i === 3 ? gold : 0xb9672e)
  }
  for (let i = 0; i < 9; i++) {
    const angle = i * Math.PI / 4
    const center = i === 8

    flame(center ? 0 : Math.sin(angle) * 1.35, 1, center ? 0 : Math.cos(angle) * 1.35,
      1, center ? 3.6 : 2.2 + Math.sin(i * 4) * .6, 1, center ? 0xffef78 : 0xff7526)
  }
}
