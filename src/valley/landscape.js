import { Color, MathUtils } from 'three'

import { groundDryness } from '../world/groundDryness.js'
import { vegetation } from '../world/vegetation.js'
import { metersAt } from '../world/terrain.js'
import { terrainTint } from '../world/terrainPalette.js'
import { coastYaw } from './coastYaw.js'
import { pier } from './layout.js'

const landscapes = new WeakMap()

const createLandscape = (axis, coastAngle) => {
  const meters = metersAt(axis)
  const dry = groundDryness(Math.atan2(axis.x, axis.z) * 180 / Math.PI, Math.asin(axis.y) * 180 / Math.PI, meters)
  const { trees } = vegetation(axis)
  const base = terrainTint(meters, new Color(), dry, axis)
  const upland = MathUtils.smoothstep(meters, 800, 1900)
  const shore = 1 - MathUtils.smoothstep(meters, 0, 120)
  const stone = new Color(0x918879)
  const path = base.clone().lerp(new Color(0xe6c28b), .55).lerp(stone, upland * .55)
  const foliage = base.clone().lerp(new Color(0x719541), .44).lerp(stone, upland)
  const bank = path.clone().lerp(new Color(0xffdea1), .28 + .5 * shore)
  const bend = Math.sin(axis.x * 43 + axis.z * 31)
  const frequency = .24 + .09 * Math.cos(axis.y * 51)
  const yaw = coastAngle ?? (meters >= 0 ? coastYaw(axis) : undefined)
  const coastal = yaw !== undefined
  const width = 2.35 + .68 * bend + .32 * shore
  const start = coastal ? -11 : -2 + 6 * Math.sin(axis.y * 75 + axis.z * 56)
  const end = coastal ? 11 : 8
  const inlet = z => {
    const dz = z - pier.z

    return pier.bank + .32 * Math.sin(dz * frequency * 2) + .24 * bend * Math.sin(dz * .7)
  }
  const river = z => {
    const meander = 1.85 * Math.cos((z - pier.z) * frequency) + bend * Math.sin((z - pier.z) * .52)
    const upstream = MathUtils.smoothstep(-z, 2, 8)

    return pier.bank - width - 1.85 + MathUtils.lerp(meander, Math.min(meander, .2), upstream)
  }
  const bankX = z => coastal ? inlet(z) : river(z) + width
  const distanceToWater = (x, z) => {
    if (coastal) {
      return x - inlet(z)
    }
    return Math.hypot(x - river(z), Math.max(0, start - z, z - end)) - width
  }
  const water = new Color(0x239fa9).lerp(new Color(0x61d7ce), shore).lerp(new Color(0x487f99), upland)

  return {
    base, path, foliage, bank, water, trees, dry, river, yaw, coastal, width, start, end, bankX, distanceToWater,
    density: trees.length === 0 ? 0 : (1 - .65 * upland - .5 * shore) * (1 - .8 * dry)
  }
}

export const landscape = (axis, coastAngle) => {
  const cached = landscapes.get(axis)

  if (cached && (coastAngle === undefined || cached.yaw === coastAngle)) {
    return cached
  } else {
    const terrain = createLandscape(axis, coastAngle)

    landscapes.set(axis, terrain)
    return terrain
  }
}
