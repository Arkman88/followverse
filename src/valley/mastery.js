const DELIVERIES_PER_STEP = 10

// Invert the triangular sum of the successive promotion requirements.
export const mastery = deliveries => {
  const level = 1 + Math.floor((Math.sqrt(1 + 8 * deliveries / DELIVERIES_PER_STEP) - 1) / 2)
  const next = DELIVERIES_PER_STEP * level * (level + 1) / 2

  return { level, next }
}
