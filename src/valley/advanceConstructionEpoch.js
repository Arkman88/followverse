import { CONSTRUCTION_EPOCHS_MS } from './antiquityProgress.js'

export const advanceConstructionEpoch = (state, regions, nowMs) => {
  const { growth, constructionEpochMs = 0 } = state
  const epoch = CONSTRUCTION_EPOCHS_MS.findLast(start => start <= nowMs)

  if (epoch > constructionEpochMs) {
    const counters = { level: 0, progress: 0, experience: 0 }

    // Include former settlements without current residents.
    for (const saved of Object.values(growth)) {
      Object.assign(saved, counters)
    }
    for (const region of regions) {
      Object.assign(region.growth, counters)
    }
    state.constructionEpochMs = epoch
    return true
  }
  return false
}
