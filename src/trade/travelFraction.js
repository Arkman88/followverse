export const travelFraction = progress => Math.min(1, Math.min(progress, 1 - progress) / .45)
