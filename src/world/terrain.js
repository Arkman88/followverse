import { heightAt, legacyHeightAt } from '../geography/heightAt.js'

const sample = ({ x, y, z }, grid) => {
  const longitude = Math.atan2(x, z) * 180 / Math.PI
  const latitude = Math.asin(Math.min(1, Math.max(-1, y))) * 180 / Math.PI

  return grid(longitude, latitude)
}

export const metersAt = direction => sample(direction, heightAt)
export const legacyWater = direction => sample(direction, legacyHeightAt) < 0

export const elevation = direction => {
  const meters = metersAt(direction)

  return meters < 0 ? meters / 1800 : .04 + Math.sqrt(meters / 3200)
}

export const relief = height => Math.max(0, height) * 11.7
