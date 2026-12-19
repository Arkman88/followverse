import { BoxGeometry, MathUtils, OctahedronGeometry } from 'three'

import { batch } from '../valley/batch.js'
import { festivalSeconds } from './gameSchedule.js'
import { javelinX, trackX } from './layout.js'

const petals = [0xff6787, 0xffd44b, 0xfff6d1, 0x70e4da]
const sparks = [0xffcf54, 0xff9664, 0xffeb9e]
const period = 4
const rays = 46
const fountains = 6

export const festival = (group, material) => {
  const confetti = batch(group, new BoxGeometry(), 180, material)
  const fire = batch(group, new OctahedronGeometry(), fountains * rays, material)

  const draw = (active, seconds) => {
    confetti.mesh.visible = fire.mesh.visible = active
    if (active) {
      const fade = Math.min(1, seconds, festivalSeconds - seconds)

      confetti.begin()
      fire.begin()
      for (let i = 0; i < 180; i++) {
        const phase = seconds * .22 + i * .618
        const height = 1 - (phase % 1)
        const angle = i * 2.4
        const r = 2 + 6 * (i % 17) / 17
        const scale = fade * Math.min(1, height * 6)

        confetti.put(Math.sin(angle) * r + .7 * Math.sin(seconds * 2 + i), .6 + height * 10,
          Math.cos(angle) * r + 2 + Math.cos(seconds + i), .11 * scale, .025 * scale, .21 * scale,
          petals[i % petals.length], phase * 9, angle, phase * 17)
      }
      for (let i = 0; i < fountains; i++) {
        const phase = (seconds + i * 1.37) % period
        const x = (i % 2 ? 1 : -1) * (10 + 6 * (i % 3))
        const z = -13 + i * 4

        if (phase < 1) {
          fire.put(x, 1 + 23 * phase - 6 * phase ** 2, z, .14, .9, .14, 0xffdc64)
        } else {
          const flight = phase - 1
          const size = fade * .21 * (1 - flight / (period - 1))

          for (let j = 0; j < rays; j++) {
            const angle = j * 2.4 + i
            const vertical = (j + .5) * 2 / rays - 1
            const speed = 6 + 2 * Math.sin(j * 7)
            const reach = speed * Math.sqrt(1 - vertical ** 2) * flight
            const y = 18 + (vertical * speed + 2) * flight - 4.9 * flight ** 2

            if (y > 5) {
              fire.put(x + reach * Math.sin(angle), y, z + reach * Math.cos(angle),
                size, size, size * 3, sparks[j % sparks.length], angle, 0,
                Math.atan2(9.8 * flight - vertical * speed - 2, speed))
            }
          }
        }
      }
      confetti.finish()
      fire.finish()
    }
  }
  const film = (shoot, seconds, zoom, audience) => {
    const t = seconds / festivalSeconds

    if (t < .23) {
      const x = 3 * Math.sin(seconds * .38)

      shoot(x, 3.1 + zoom, 4 + 7 * zoom, 0, 1.15, 4)
    } else if (t < .59 && audience > 0) {
      const x = t < .41 || audience === 1 ? trackX : javelinX
      const angle = seconds * .22

      shoot(x + 8 * Math.sin(angle), 10 * zoom, 1 + 8 * Math.cos(angle), x, .6, 1)
    } else {
      const angle = (t - .79) * 2.8
      const distance = MathUtils.lerp(45, 76, MathUtils.smoothstep(t, .59, 1)) * zoom

      shoot(distance * Math.sin(angle), 13 + distance * .42, distance * Math.cos(angle), 0, 7, 0)
    }
  }

  return { draw, film }
}
