import { Color, MathUtils } from 'three'

import { metersAt } from '../world/terrain.js'
import { terrainTint } from '../world/terrainPalette.js'

export const landscape = axis => {
  const meters = metersAt(axis)
  const base = terrainTint(meters, new Color())
  const upland = MathUtils.smoothstep(meters, 800, 1900)
  const shore = 1 - MathUtils.smoothstep(meters, 0, 120)
  const stone = new Color(0x918879)
  const path = base.clone().lerp(new Color(0xe6c28b), .55).lerp(stone, upland * .55)
  const foliage = base.clone().lerp(new Color(0x719541), .44).lerp(stone, upland)
  const bank = path.clone().lerp(new Color(0xffdea1), .28 + .5 * shore)
  const water = new Color(0x239fa9).lerp(new Color(0x61d7ce), shore).lerp(new Color(0x487f99), upland)

  return { base, path, foliage, bank, water, density: 1 - .65 * upland - .5 * shore, width: 2.4 - .68 * upland + .34 * shore }
}
