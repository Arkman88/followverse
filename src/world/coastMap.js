import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, SRGBColorSpace } from 'three'

import { heightAt } from '../geography/heightAt.js'

import { groundDryness } from './groundDryness.js'
import { mapPixel } from './terrainPalette.js'

export const coastMap = () => {
  const width = 2160
  const height = width / 2
  const data = new Uint8Array(width * height * 4)
  const map = new DataTexture(data, width, height)
  const pixels = new Uint32Array(data.buffer)

  // Three's polyhedron UV seam is at +X, 90° east of the map origin.
  for (let y = 0; y < height; y++) {
    const latitude = (y + .5) * 180 / height - 90

    for (let x = 0; x < width; x++) {
      const longitude = (x + .5) * 360 / width - 270
      const meters = heightAt(longitude, latitude)

      pixels[y * width + x] = mapPixel(meters, groundDryness(longitude, latitude, meters), longitude, latitude)
    }
  }
  map.colorSpace = SRGBColorSpace
  map.wrapS = RepeatWrapping
  map.generateMipmaps = true
  map.minFilter = LinearMipmapLinearFilter
  map.magFilter = LinearFilter
  map.needsUpdate = true
  return map
}
