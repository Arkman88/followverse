import { pier } from '../valley/layout.js'

export const sampleVillage = (sample, local, radius, geometry, { distanceToWater }) => {
  const { attributes: { position, color }, parameters: { width, widthSegments } } = geometry
  const stride = widthSegments + 1
  let distance = radius / local.y

  // Reproject onto the sloping edge of the local patch.
  for (let pass = 0; pass < 3; pass++) {
    const x = distance * local.x
    const z = distance * local.z
    const u = (x / width + .5) * widthSegments
    const v = (z / width + .5) * widthSegments
    const col = Math.floor(u)
    const row = Math.floor(v)
    const index = row * stride + col
    const right = u - col
    const down = v - row
    const diagonal = right + down
    const height = diagonal <= 1
      ? position.getY(index) * (1 - diagonal) + position.getY(index + 1) * right + position.getY(index + stride) * down
      : position.getY(index + stride + 1) * (diagonal - 1) + position.getY(index + 1) * (1 - down) + position.getY(index + stride) * (1 - right)
    const bridge = x >= pier.start - pier.radius && x <= pier.edge && Math.abs(z - pier.z) <= pier.length / 2
    const stream = distanceToWater(x, z) < 0
    const floor = bridge ? pier.y + pier.radius : stream ? Math.max(height, -.25) : height

    distance = (radius + floor) / local.y
    if (pass === 2 && color.getW(index) > .001) {
      sample.radius = Math.max(sample.radius, distance)
      if (color.getW(index) > .5 || stream) {
        sample.water = stream && bridge === false
      }
    }
  }
}
