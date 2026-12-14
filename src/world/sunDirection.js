import { solarLongitude } from './solarClock.js'

const DAY_MS = 86400000
const YEAR_DAYS = 365.2422
const EQUINOX_MS = Date.UTC(2026, 2, 20, 15)
const TILT = 23.44 * Math.PI / 180
export const sunDirection = (timestampMs, direction) => {
  const season = (timestampMs - EQUINOX_MS) / DAY_MS / YEAR_DAYS
  const declination = Math.asin(Math.sin(TILT) * Math.sin(2 * Math.PI * season))
  return direction.setFromSphericalCoords(1, Math.PI / 2 - declination, solarLongitude(timestampMs))
}
