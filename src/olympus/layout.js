import { Vector3 } from 'three'

import { size } from '../world/regions.js'

export const rise = 82
export const radius = 29
export const waterfallAngle = .89
export const summit = new Vector3(0, size + rise, 0)
export const stairCount = 256

// The first flight crosses the ice, then wraps around the rock to the south gate.
export const stairPoint = (t, target = new Vector3()) => {
  // Round the corner between the straight approach and the rising arc.
  const bend = Math.min(1, Math.max(0, (t - .16) / .12))
  const curved = .06 * bend ** 2 + Math.max(0, t - .28)
  const turn = curved / .78
  const angle = Math.PI * (1 + turn)
  const distance = (t - curved) / .22 * (radius + 9) - 10 * turn ** 6

  return target.set(distance * Math.sin(angle), (t - 1) * rise, distance * Math.cos(angle))
}

export const trackX = -13
export const javelinX = 13
export const startZ = -5
export const finishZ = 7
export const laneWidth = .88
export const podiumZ = -6.4
export const podium = [
  { x: 0, height: 1.5, metal: 0xffbb38 },
  { x: -1.9, height: 1, metal: 0xc5d4e8 },
  { x: 1.9, height: .65, metal: 0xce7745 }
]
