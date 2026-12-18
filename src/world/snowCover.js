import { MathUtils } from 'three'

// Stylized permanent cover. The relief and settlement water mask stay unchanged.
export const snowCover = (longitude, latitude, meters) => {
  const polar = Math.abs(latitude)

  if (meters < 0) {
    if (polar > 65) {
      const angle = longitude * Math.PI / 180
      const edge = latitude > 0 ? 77 + 3 * Math.cos(angle) : 71 + 2 * Math.sin(3 * angle)
      const drift = 1.65 * Math.sin(7 * angle + polar * .3) + .85 * Math.cos(17 * angle) +
        .48 * Math.sin(39 * angle + polar) + .28 * Math.cos(83 * angle - polar * 2)

      return MathUtils.smoothstep(polar + drift, edge - 1.2, edge + 1.2)
    }
    return 0
  }

  const snowline = 4600 - 4400 * MathUtils.smoothstep(polar, 20, 80)
  const mountain = MathUtils.smoothstep(meters, snowline - 450, snowline + 350)

  if (latitude < -60) {
    return Math.max(mountain, MathUtils.smoothstep(-latitude, 60, 65))
  }
  if (latitude > 59 && longitude > -74 && longitude < -11) {
    const interior = MathUtils.smoothstep(meters, 200, 1000)
    const south = MathUtils.smoothstep(latitude, 59, 63)
    const spread = MathUtils.smoothstep(latitude, 60, 78)
    const west = MathUtils.smoothstep(longitude, -53 - 21 * spread, -49 - 19 * spread)
    const east = 1 - MathUtils.smoothstep(longitude, -39 + 23 * spread, -33 + 22 * spread)

    return Math.max(mountain, interior * south * west * east)
  }
  return Math.max(mountain, MathUtils.smoothstep(latitude, 74, 81))
}
