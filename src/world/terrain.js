import { heightAt } from '../geography/heightAt.js'

export const metersAt = ({ x, y, z }) => {
  const longitude = Math.atan2(x, z) * 180 / Math.PI
  const latitude = Math.asin(Math.min(1, Math.max(-1, y))) * 180 / Math.PI

  return heightAt(longitude, latitude)
}

export const elevation = direction => {
  const meters = metersAt(direction)

  return meters < 0 ? meters / 1800 : .04 + Math.sqrt(meters / 3200)
}

export const radius = height => 1 + Math.max(0, height) * .065
