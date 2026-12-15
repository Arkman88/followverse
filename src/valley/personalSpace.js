import { sleeping } from './schedule.js'

const GAP = .62
const STRIDE = 64
const MAX_NEIGHBORS = 6
const cellAt = (x, z) => (Math.floor(z / GAP) + STRIDE / 2) * STRIDE + Math.floor(x / GAP) + STRIDE / 2

export const personalSpace = () => {
  const cells = new Int32Array(STRIDE * STRIDE)
  let next = new Int32Array(0)
  let previous = 0

  return (people, time) => {
    const blend = Math.min(1, Math.max(0, time - previous) * 7)

    previous = time
    cells.fill(-1)
    if (next.length < people.length) {
      next = new Int32Array(people.length)
    }
    for (let i = 0; i < people.length; i++) {
      const { x, z } = people[i]
      const cell = cellAt(x, z)

      next[i] = cells[cell]
      cells[cell] = i
    }
    for (const person of people) {
      const { x, z, id, map, period, wait, angle, encounter } = person
      const cell = cellAt(x, z)
      let dx = 0
      let dz = 0

      if (map && sleeping(period) === false) {
        for (let row = -1; row <= 1; row++) {
          for (let column = -1; column <= 1; column++) {
            let index = cells[cell + row * STRIDE + column]

            for (let count = 0; index >= 0 && count < MAX_NEIGHBORS; count++) {
              const other = people[index]
              const ax = x - other.x
              const az = z - other.z
              const squared = ax * ax + az * az

              if (person !== other && squared < GAP * GAP) {
                const distance = Math.sqrt(squared)
                const push = (GAP - distance) * .5

                if (wait === 0 && encounter === null && (other.wait > 0 || Math.cos(angle - other.angle) < -.5)) {
                  // Passing on the right gives head-on walkers opposite lateral offsets.
                  dx += Math.cos(angle) * push * 1.8
                  dz -= Math.sin(angle) * push * 1.8
                } else {
                  dx += distance > .01 ? ax * push / distance : Math.cos(id * 2.4) * push
                  dz += distance > .01 ? az * push / distance : Math.sin(id * 2.4) * push
                }
              }
              index = next[index]
            }
          }
        }
      }
      const scale = .4 / Math.max(.4, Math.sqrt(dx * dx + dz * dz))
      const shiftX = person.shiftX + (dx * scale - person.shiftX) * blend
      const shiftZ = person.shiftZ + (dz * scale - person.shiftZ) * blend
      const clear = map?.canStand(x + shiftX, z + shiftZ)

      person.shiftX = clear ? shiftX : 0
      person.shiftZ = clear ? shiftZ : 0
    }
  }
}
