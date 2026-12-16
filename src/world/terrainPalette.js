const palette = [
  [-5000, 0x084479], [-1100, 0x0776a7], [-230, 0x119dc1],
  [-55, 0x28c6c6], [-12, 0x78e3d2], [-2, 0xd5fff0],
  [0, 0xffdea1], [25, 0xf7d582], [80, 0x9cc857],
  [320, 0x62ae56], [750, 0x37845d], [1300, 0x8d9967],
  [1950, 0xa78161], [2600, 0xe7d4ad], [3400, 0xfff4df]
]

const createPalette = dry => {
  const ramp = new Uint8Array(8401 * 4)
  const colors = new Uint32Array(ramp.buffer)

  for (let i = 1; i < palette.length; i++) {
    const [low, a] = palette[i - 1]
    const [high, b] = palette[i]

    for (let meters = low; meters <= high; meters++) {
      const t = (meters - low) / (high - low)
      const offset = (meters + 5000) * 4

      for (let channel = 0; channel < 3; channel++) {
        const shift = 16 - channel * 8
        const original = ((a >> shift) & 255) * (1 - t) + ((b >> shift) & 255) * t
        const ochre = (0xe4ae69 >> shift) & 255

        ramp[offset + channel] = original * (1 - dry) + ochre * dry
      }
      ramp[offset + 3] = 255
    }
  }
  return { colors, ramp }
}

const levels = 16
const shades = Array.from({ length: levels + 1 }, (_, i) => createPalette(.8 * i / levels))

const paletteIndex = meters => Math.max(0, Math.min(8400, Math.round(meters) + 5000))

export const mapPixel = (meters, dry) => shades[Math.round(dry * levels)].colors[paletteIndex(meters)]

export const terrainTint = (meters, color, dry) => {
  const offset = paletteIndex(meters) * 4
  const { ramp } = shades[Math.round(dry * levels)]

  return color.setRGB(ramp[offset] / 255, ramp[offset + 1] / 255, ramp[offset + 2] / 255).convertSRGBToLinear()
}
