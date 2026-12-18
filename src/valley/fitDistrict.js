import { pier } from './layout.js'

// Keep simulation coordinates and saved plot identities fixed. Fit the visible
// district on dry land, preferring a short jetty over a long one.
export const fitDistrict = (elevation, coast) => {
  const fits = (x, z, scale) => {
    for (let row = -11.5; row <= 11.5; row++) {
      for (let col = -3.5; col <= 13.5; col++) {
        if (elevation(x + col * scale, z + row * scale) < 0) {
          return false
        }
      }
    }
    return true
  }
  let fallback

  for (let scale = 1; scale >= .015; scale *= .82) {
    for (const slide of [0, -2, 2, -4, 4, -7, 7]) {
      const offsetZ = slide * scale

      for (const shift of [0, .5, 1, 2, 3, 4, -1, -2, -3, -4, -5]) {
        const offsetX = shift * scale

        if (fits(offsetX, offsetZ, scale)) {
          const site = { offsetX, offsetZ, scale }

          if (coast === false) {
            return site
          }
          fallback ??= site
          for (let x = pier.start; x * scale >= -20; x -= pier.spacing) {
            if (elevation(offsetX + x * scale, offsetZ + pier.z * scale) < 0) {
              return { ...site, dockStart: x }
            }
          }
        }
      }
    }
    if (fallback) {
      return fallback
    }
  }
  return { offsetX: 0, offsetZ: 0, scale: .01 }
}
