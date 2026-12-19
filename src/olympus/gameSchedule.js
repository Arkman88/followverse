export const dayMs = 86400000
export const moscowOffsetMs = 3 * 3600000
export const firstGamesMs = Date.parse('2026-12-19T19:00:00+03:00')
export const lanes = 4
export const journeySeconds = 10 * 60
export const approachSeconds = 10
export const openingSeconds = 12
export const raceStart = 3
export const releaseSeconds = 1
export const flightSeconds = 2.3
export const raceSeconds = 14
export const throwSeconds = 5
export const awardsSeconds = 20
export const festivalSeconds = 60

export const gameSchedule = now => {
  const midnight = Math.floor((now + moscowOffsetMs) / dayMs) * dayMs - moscowOffsetMs
  const today = midnight + (firstGamesMs + moscowOffsetMs) % dayMs

  return Math.max(firstGamesMs, today)
}
