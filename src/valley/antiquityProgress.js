export const ANTIQUITY_START_MS = Date.parse('2026-12-18T15:00:00+03:00')
export const TRANSITION_MS = 60 * 60 * 1000

export const antiquityProgress = nowMs =>
  Math.max(0, Math.min(1, (nowMs - ANTIQUITY_START_MS) / TRANSITION_MS))
