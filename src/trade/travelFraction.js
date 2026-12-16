export const travelFraction = (progress, oneWay = false) => oneWay ? progress : Math.min(1, Math.min(progress, 1 - progress) / .45)
