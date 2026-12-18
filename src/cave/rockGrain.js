import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three'

export const rockGrain = () => {
  const size = 256
  const pixels = new Uint8Array(size * size * 4)
  const map = new DataTexture(pixels, size, size)
  const noise = new Float32Array(size * size)
  let seed = 14169

  for (let i = 0; i < noise.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    noise[i] = seed / 4294967296 - .5
  }
  for (let i = 0; i < noise.length; i++) {
    const x = i % size
    const y = Math.floor(i / size)
    let grain = .72

    for (let scale = 1; scale <= 32; scale *= 2) {
      const u = Math.floor(x / scale)
      const v = Math.floor(y / scale)
      const next = (u + 1) % (size / scale)
      const row = v * size
      const below = ((v + 1) % (size / scale)) * size
      const a = x / scale - u
      const b = y / scale - v
      const top = noise[row + u] * (1 - a) + noise[row + next] * a
      const bottom = noise[below + u] * (1 - a) + noise[below + next] * a

      grain += (top * (1 - b) + bottom * b) * (scale === 1 ? .47 : .26)
    }
    pixels.fill(Math.min(255, Math.max(25, grain * 255)), i * 4, i * 4 + 3)
    pixels[i * 4 + 3] = 255
  }
  map.wrapS = map.wrapT = RepeatWrapping
  map.generateMipmaps = true
  map.magFilter = LinearFilter
  map.minFilter = LinearMipmapLinearFilter
  map.needsUpdate = true
  return map
}
