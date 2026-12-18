import { visibleSettlement } from './visibleSettlement.js'
import { Vector3 } from 'three'
import { globeScale, regions, size } from './regions.js'
import { metersAt } from './terrain.js'
import { vegetation } from './vegetation.js'

export const scatterPlants = (visitTree, anchor, visitGround) => {
  const base = new Vector3()
  const normal = new Vector3()
  const areaScale = globeScale ** 2

  return (index, a, b, c) => {
    const { density, trees } = vegetation(normal.copy(a).add(b).add(c).normalize())
    const count = Math.ceil((2 + density * 16) * areaScale)

    if (density > 0 && regions.every(region => region.axis.distanceTo(normal) * size > 19 || visibleSettlement(region) === false)) {
      for (let j = 0; j < (anchor ? count : areaScale - 1); j++) {
        const seed = index * 37 + j * 113
        const u = Math.abs(Math.sin(seed * 3.7))
        const v = Math.abs(Math.sin(seed * 1.7)) * (1 - u)
        const scale = .09 + .26 * Math.abs(Math.cos(seed))

        base.copy(a).multiplyScalar(1 - u - v).addScaledVector(b, u).addScaledVector(c, v)
        if (anchor === undefined || base.distanceToSquared(anchor) < 34 ** 2) {
          normal.copy(base).normalize()
          if (j < areaScale - 1 && Math.abs(Math.sin(seed * 2.13)) < density &&
              metersAt(normal) >= 0 && regions.every(region => region.axis.distanceTo(normal) * size > 23 || visibleSettlement(region) === false)) {
            visitTree(base, normal, trees[seed % trees.length], .52 + scale)
          } else if (visitGround) {
            visitGround(base, normal, j, scale, density)
          }
        }
      }
    }
  }
}
