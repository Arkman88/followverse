import { socialMemory } from '../valley/socialMemory.js'

// Node and Chrome can round the same trigonometric result differently.
const AXIS_TOLERANCE = 1e-12

export const applyRemoteSocial = (regions, social = {}) => {
  const byKey = new Map()
  const updates = new Map()

  for (const region of regions) {
    if (region.key) {
      byKey.set(region.key, region)
    }
  }
  for (const [key, memory] of Object.entries(social)) {
    let region = byKey.get(key)

    if (region === undefined) {
      const parts = key.split(',')
      const [x, y, z] = parts.map(Number)

      if (parts.length === 3 && parts.every(part => part.trim().length > 0)) {
        const matches = [...byKey.values()].filter(({ legacyAxis }) =>
          Math.hypot(legacyAxis.x - x, legacyAxis.y - y, legacyAxis.z - z) <= AXIS_TOLERANCE)

        if (matches.length === 1) {
          region = matches[0]
        }
      }
    }
    if (region && updates.has(region) === false) {
      updates.set(region, memory)
    } else {
      throw new Error('Unknown or duplicate settlement in social history')
    }
  }
  for (const [region, memory] of updates) {
    socialMemory(region, memory)
  }
}
