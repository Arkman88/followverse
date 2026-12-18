import { BoxGeometry } from 'three'

import { batch } from './batch.js'
import { avenues, plaza, streets } from './layout.js'

export const cityStreets = (scene, { accent }, coastal) => {
  const paving = batch(scene, new BoxGeometry(), 128)
  const stone = 0xe8c99b
  const width = coastal ? 14.05 : 13.5
  const center = 11.25 - width / 2
  const { x, z } = plaza

  if (coastal) {
    paving.put(-2.8, .004, 0, 1.05, .016, 20.5, stone)
    paving.put(-3.3, .01, 0, .08, .016, 20.5, 0xb68158)
  }
  for (const avenue of avenues) {
    paving.put(avenue, .004, 0, .93, .016, 19.8, stone)
  }
  for (const street of streets) {
    const main = street === z

    paving.put(center, .006, street, width, .018, main ? 1.32 : .83, stone)
    for (const side of [-1, 1]) {
      paving.put(center, .01, street + side * (main ? .6 : .36), width, .016, .07, 0xb68158)
    }
  }

  // A walkable limestone square with a terracotta border and a two-tone mosaic.
  paving.put(x, .014, z, 4.9, .02, 5.4, 0xb86442)
  for (let row = -4; row <= 4; row++) {
    for (let col = -4; col <= 4; col++) {
      const distance = Math.abs(row) + Math.abs(col)
      const tint = distance === 3 || distance === 0 ? accent : distance === 2 ? 0xd99b4e
        : (row + col) % 2 ? 0xffebc5 : 0xf4dcb2

      paving.put(x + col * .52, .026, z + row * .57, .512, .012, .562, tint)
    }
  }
  paving.mesh.castShadow = false
  paving.finish()
}
