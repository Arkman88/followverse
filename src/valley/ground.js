import { fitDistrict } from './fitDistrict.js'
import { pier } from './layout.js'
import { terrainFrame } from './terrainFrame.js'

export const ground = (region, { yaw }) => {
  const { height, elevation, center, rotation } = terrainFrame(region, yaw)
  const { scale, offsetX, offsetZ, dockStart } = fitDistrict(elevation, yaw !== undefined)
  const level = (x, z) => height(offsetX + x * scale, offsetZ + z * scale) / scale
  const land = (x, z) => elevation(offsetX + x * scale, offsetZ + z * scale) >= 0
  const coastal = dockStart !== undefined
  const deck = level(pier.edge, pier.z) + pier.radius + pier.y
  const onPier = (x, z) => coastal && x >= dockStart - pier.radius && x <= pier.edge && Math.abs(z - pier.z) <= pier.length / 2
  const walkHeight = (x, z) => {
    const y = level(x, z)

    if (coastal && x >= dockStart - pier.radius && x < pier.edge + .5 && Math.abs(z - pier.z) <= pier.length / 2) {
      return y + (deck - y) * Math.min(1, (pier.edge + .5 - x) * 2)
    }
    return y
  }

  return { center, rotation, scale, offsetX, offsetZ, level, land, coastal, dockStart, deck, onPier, walkHeight }
}
