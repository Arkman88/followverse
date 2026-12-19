import { crowd } from '../valley/crowd.js'
import { bakeSkylight } from './bakeSkylight.js'

export const olympicCrowd = (group, linen, floor, crown, frame) => {
  const residents = crowd(group, {}, undefined, floor, crown, frame)

  bakeSkylight(residents.mesh.geometry)
  residents.mesh.material.dispose()
  residents.mesh.material = linen
  residents.garments.material = linen
  return residents
}
