import { Euler, IcosahedronGeometry, MeshStandardMaterial, Quaternion, Vector3 } from 'three'

import { batch } from '../valley/batch.js'
import { nearby } from './biomes.js'
import { globeScale, regions, size } from './regions.js'
import { frondGeometry } from './frondGeometry.js'
import { metersAt } from './terrain.js'
import { treeGeometry } from './treeGeometry.js'
import { scatterPlants } from './scatterPlants.js'

export const understory = scene => {
  const stones = batch(scene, new IcosahedronGeometry(1, 0), 3500)
  const ferns = batch(scene, frondGeometry(6, 1, .2, .72, .44), 3500)
  const saplings = new Map()
  const leaves = new MeshStandardMaterial({ vertexColors: true })
  const areaScale = globeScale ** 2
  const up = new Vector3(0, 1, 0)
  const rotation = new Quaternion()
  const angles = new Euler(0, 0, 0, 'YXZ')
  const anchor = new Vector3()
  const pos = new Vector3()
  const groveFor = species => {
    if (saplings.has(species) === false) {
      saplings.set(species, batch(scene, treeGeometry(species), 256, leaves))
    }
    return saplings.get(species)
  }
  const plantTree = (base, normal, species, height) => {
    const grove = groveFor(species)

    if (grove.mesh.count < grove.mesh.instanceMatrix.count) {
      rotation.setFromUnitVectors(up, normal)
      angles.setFromQuaternion(rotation)
      grove.put(base.x, base.y, base.z, height, height, height, 0xffffff, angles.y, angles.z, angles.x)
    }
  }
  const scatter = scatterPlants(plantTree, anchor, (base, normal, j, scale, density) => {
    if (j < 2 * areaScale && stones.mesh.count < stones.mesh.instanceMatrix.count) {
      stones.put(base.x, base.y, base.z, scale, scale, scale, density < .1 ? 0xb79c74 : 0x849364)
    } else if (ferns.mesh.count < ferns.mesh.instanceMatrix.count && metersAt(normal) >= 0) {
      rotation.setFromUnitVectors(up, normal)
      angles.setFromQuaternion(rotation)
      ferns.put(base.x, base.y, base.z, scale, scale, scale, j % 2 ? 0x60953e : 0x89b847,
        angles.y, angles.z, angles.x)
    }
  })
  let regionCount = 0

  stones.mesh.visible = false
  ferns.mesh.visible = false
  return (direction, altitude) => {
    const visible = altitude < 36
    const moved = visible && anchor.distanceToSquared(pos.copy(direction).multiplyScalar(size)) > 25

    stones.mesh.visible = visible
    ferns.mesh.visible = visible
    for (const { mesh } of saplings.values()) {
      mesh.visible = visible
    }
    if (visible && (regionCount !== regions.length || moved)) {
      regionCount = regions.length
      for (const grove of saplings.values()) {
        grove.begin()
      }
      anchor.copy(pos)
      stones.begin()
      ferns.begin()
      nearby(direction, 4, scatter)
      for (const grove of saplings.values()) {
        grove.finish()
      }
      stones.finish()
      ferns.finish()
    }
  }
}
