import { MathUtils } from 'three'

// Visual transition between sparse scrub and woodland, not a formal climate classification.
export const dryness = ({ rainMm, soilC }) => {
  const threshold = 260 + Math.max(0, soilC) * 16

  return 1 - MathUtils.smoothstep(rainMm, threshold * .55, threshold * 1.35)
}
