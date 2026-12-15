import { Color, MathUtils } from 'three'

import { groundDryness } from '../world/groundDryness.js'
import { vegetation } from '../world/vegetation.js'
import { metersAt } from '../world/terrain.js'
import { terrainTint } from '../world/terrainPalette.js'

export const landscape = axis => {
  const meters = metersAt(axis)
  const dry = groundDryness(Math.atan2(axis.x, axis.z) * 180 / Math.PI, Math.asin(axis.y) * 180 / Math.PI, meters)
  const { trees } = vegetation(axis)
  const base = terrainTint(meters, new Color(), dry)
  const upland = MathUtils.smoothstep(meters, 800, 1900)
  const shore = 1 - MathUtils.smoothstep(meters, 0, 120)
  const stone = new Color(0x918879)
  const path = base.clone().lerp(new Color(0xe6c28b), .55).lerp(stone, upland * .55)
  const foliage = base.clone().lerp(new Color(0x719541), .44).lerp(stone, upland)
  const bank = path.clone().lerp(new Color(0xffdea1), .28 + .5 * shore)
  const bend = Math.sin(axis.x * 43 + axis.z * 31)
  const frequency = .24 + .09 * Math.cos(axis.y * 51)
  // Keep the fishing pier at z = 6 on the same bank in every valley.
  const river = z => {
    const meander = 1.85 * Math.cos((z - 6) * frequency) + bend * Math.sin((z - 6) * .52)
    const upstream = MathUtils.smoothstep(-z, 2, 8)

    return -8 + MathUtils.lerp(meander, Math.min(meander, .2), upstream)
  }
  const water = new Color(0x239fa9).lerp(new Color(0x61d7ce), shore).lerp(new Color(0x487f99), upland)

  return {
    base, path, foliage, bank, water, trees, dry, river,
    density: (1 - .65 * upland - .5 * shore) * (1 - .8 * dry),
    width: 2.1 - .45 * upland + .23 * shore + .38 * bend
  }
}
