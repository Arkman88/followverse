export const ANTIQUITY_START_MS = Date.parse('2026-12-18T15:00:00+03:00')
export const TRANSITION_MS = 60 * 60 * 1000

// Append the completion time of each new transition in chronological order.
export const CONSTRUCTION_EPOCHS_MS = [ANTIQUITY_START_MS + TRANSITION_MS]

export const antiquityProgress = nowMs =>
  Math.max(0, Math.min(1, (nowMs - ANTIQUITY_START_MS) / TRANSITION_MS))
