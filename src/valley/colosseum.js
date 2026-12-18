import { BoxGeometry, CylinderGeometry, Group, Vector3 } from 'three'

import { cityCoordinates } from '../geography/cityCoordinates.js'
import { directionOf, projectRegion, settlementRadius } from '../world/regions.js'
import { archCourse } from './archCourse.js'
import { excavation } from './excavation.js'
import { batch } from './batch.js'
import { COLOSSEUM_BLOCKS } from './colosseumProgress.js'

const BAYS = 32
const TIERS = 3
const RADIUS = 5.6
const STEP = 2 * Math.PI / BAYS
const HALF = RADIUS * Math.tan(STEP / 2)
const OPENING = .36
const HEIGHT = .18
const PIER_ROWS = 4
const ARCH_ROWS = 3
const ROWS = PIER_ROWS + ARCH_ROWS + 1
const DIG = 2 * BAYS
const BASE = DIG + 3 * BAYS
const WALLS = BASE + TIERS * ROWS * BAYS
const FINISH = WALLS + BAYS / 2

export const colosseum = scene => {
  // Project Madrid independently of population order without adding a settlement.
  const madrid = directionOf(cityCoordinates({ id: 3117735 }))
  const region = projectRegion('Madrid', madrid, madrid, [])
  const { axis, coastAngle } = region
  const root = new Group()
  const arena = new Group()
  const stone = 0xffdfa9
  const trim = 0xb87549
  const blocks = batch(arena, new BoxGeometry(), BAYS * 40)
  const soil = batch(arena, new CylinderGeometry(1, 1, 1, 1, 1, false, -STEP / 2, STEP), BAYS)
  const courses = Array.from({ length: ARCH_ROWS }, (_, row) =>
    batch(arena, archCourse(HALF, OPENING, row, HEIGHT), BAYS * TIERS * 2))
  const groups = [blocks, soil, ...courses]
  const target = new Vector3()
  let stage = -1
  let label = ''

  root.position.copy(axis).multiplyScalar(settlementRadius(region))
  root.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), axis)
  root.rotateY(coastAngle ?? 0)
  arena.position.set(2, .12, 15.6)
  arena.scale.z = .69
  root.add(arena)
  scene.add(root)
  arena.getWorldPosition(target)

  const pit = excavation(arena, BAYS)
  const update = count => {
    const built = Math.floor(count / COLOSSEUM_BLOCKS * FINISH)
    const row = Math.floor((built - BASE) / BAYS)

    if (stage !== built) {
      stage = built
      pit.update(built)
      if (built < DIG) {
        label = 'Котлован · слой ' + (1 + Math.floor(built / BAYS)) + ' из 2'
      } else if (built < BASE) {
        label = 'Фундамент · ряд ' + (1 + Math.floor((built - DIG) / BAYS)) + ' из 3'
      } else if (built < WALLS) {
        label = 'Ярус ' + (1 + Math.floor(row / ROWS)) + ' · ряд ' + (1 + row % ROWS) + ' из ' + ROWS
      } else {
        label = built === FINISH ? 'Строительство завершено' : 'Установка знамён'
      }
      for (const group of groups) {
        group.begin()
      }
      for (let i = 0; i < BAYS; i++) {
        const angle = i * STEP
        const x = Math.sin(angle)
        const z = Math.cos(angle)

        if (built > DIG + i) {
          soil.put(0, -.855, 0, 6.02, 2.33, 6.02, 0xd3a879, angle)
        }
        for (let layer = 1; layer <= 2; layer++) {
          if (built > DIG + layer * BAYS + i) {
            blocks.put(x * RADIUS, .18 + layer * .26, z * RADIUS, 1.16, .255, .84, layer === 1 ? trim : stone, angle)
          }
        }
        for (let tier = 0; tier < TIERS; tier++) {
          const rows = Math.min(ROWS, Math.ceil((built - BASE - i) / BAYS) - tier * ROWS)
          const y = .83 + tier * ROWS * HEIGHT
          const radius = 3.1 + tier * .76

          if (rows > 0) {
            const height = .65 + tier * .78

            blocks.put(x * radius, .31 + height / 2, z * radius, radius * .2, height, .79, 0xe0b282, angle)
          }
          for (let course = 0; course < rows; course++) {
            const bottom = y + course * HEIGHT
            const tint = (course + i) % 2 ? stone : 0xf1c995

            if (course < PIER_ROWS) {
              const offset = (HALF + OPENING) / 2

              blocks.put(x * RADIUS + z * offset, bottom + HEIGHT / 2, z * RADIUS - x * offset, HALF - OPENING, HEIGHT - .012, .42, tint, angle)
              blocks.put(x * RADIUS - z * offset, bottom + HEIGHT / 2, z * RADIUS + x * offset, HALF - OPENING, HEIGHT - .012, .42, tint, angle)
            } else if (course < ROWS - 1) {
              const arch = courses[course - PIER_ROWS]

              arch.put(x * (RADIUS - .21), bottom, z * (RADIUS - .21), 1, 1, 1, tint, angle)
              arch.put(x * (RADIUS + .21), bottom, z * (RADIUS + .21), 1, 1, 1, tint, angle + Math.PI)
            } else {
              blocks.put(x * RADIUS, bottom + HEIGHT / 2, z * RADIUS, 1.16, HEIGHT, .67, trim, angle)
            }
          }
        }
        if (i % 2 === 0 && built > WALLS + i / 2) {
          const top = .83 + TIERS * ROWS * HEIGHT

          blocks.put(x * RADIUS, top + .66, z * RADIUS, .06, 1.32, .06, trim)
          blocks.put(x * RADIUS + .29, top + .99, z * RADIUS, .58, .45, .05, i % 4 ? 0xad2636 : 0xffbf35)
        }
      }
      for (const group of groups) {
        group.finish()
      }
    }
    return label
  }

  return { root, target, update, pit }
}
