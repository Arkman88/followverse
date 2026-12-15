import { regions } from './regions.js'

const { axis } = regions[0]
const MOSCOW_MERIDIAN = Math.atan2(axis.x, axis.z)
const DAY_MS = 86400000
const TURN = 2 * Math.PI

export const solarLongitude = timestampMs =>
  MOSCOW_MERIDIAN + TURN * (9 / 24 - timestampMs % DAY_MS / DAY_MS)

export const solarMinutes = ({ x, z }, timestampMs) => {
  const angle = Math.atan2(x, z) - solarLongitude(timestampMs)

  return (2160 + angle * 1440 / TURN + 1e-8) % 1440
}

export const localMinutes = (direction, timestampMs) => Math.floor(solarMinutes(direction, timestampMs))

export const clockText = minutes => {
  const hours = String(Math.floor(minutes / 60)).padStart(2, '0')
  const remainder = String(minutes % 60).padStart(2, '0')

  return hours + ':' + remainder
}
