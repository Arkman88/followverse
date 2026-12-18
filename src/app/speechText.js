import { residentTiming } from '../valley/residentTiming.js'
import { speechSounds } from './speechSounds.js'

export const speechText = (encounter, id, progress) => {
  const stage = progress * 3 - residentTiming(id)

  if (stage >= 2) {
    return encounter.text
  }
  if (stage >= 1) {
    return encounter.phrase
  }
  if (stage >= 0) {
    return encounter.word
  }
  return speechSounds(encounter)
}
