import { Color, MathUtils } from 'three'

import { groundDryness } from '../world/groundDryness.js'
import { vegetation } from '../world/vegetation.js'
import { metersAt } from '../world/terrain.js'
import { terrainTint } from '../world/terrainPalette.js'
import { coastYaw } from './coastYaw.js'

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
  const yaw = coastAngle ?? (meters >= 0 ? coastYaw(axis) : undefined)

  return {
    base, path, foliage, bank, trees, dry, yaw,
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
