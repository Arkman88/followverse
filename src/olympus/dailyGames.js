import { residentSeed } from '../valley/residentSeed.js'
import { dayMs, firstGamesMs, gameSchedule, journeySeconds } from './gameSchedule.js'

export const dailyGames = (regions, now, previous) => {
  const start = gameSchedule(now)
  const day = (start - firstGamesMs) / dayMs

  if (now >= start - journeySeconds * 1000 && start > (previous?.start ?? 0)) {
    const entrants = []

    for (const { residents, name, key } of regions) {
      if (residents.length > 0) {
        const { id } = residents[(day + residentSeed(key ?? name)) % residents.length]
        const seed = start + '/' + id

        entrants.push({
          id, city: name,
          heat: 650 + residentSeed(seed + '/heat') % 251,
          sprint: 630 + residentSeed(seed + '/sprint') % 241,
          javelin: 710 + residentSeed(seed + '/throw') % 451
        })
      }
    }
    if (entrants.length >= 2) {
      return { start, entrants }
    }
  }
  return previous
}
