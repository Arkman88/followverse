import { finishZ, javelinX, startZ, trackX } from './layout.js'

export const stands = []
const centerZ = (startZ + finishZ) / 2

for (const center of [trackX, javelinX]) {
  for (let row = 0; row < 4; row++) {
    const w = 6 + row * .64
    const d = 10.45 + row * .64
    const height = .5 + row * .46

    for (let i = 0; i < 48; i++) {
      const a = Math.PI * i / 24
      const x = Math.sin(a)
      const z = Math.cos(a)

      if (Math.abs(x) > .28) {
        stands.push({
          x: center + x * w, z: centerZ + z * d, height,
          length: Math.hypot(w * z, d * x) * .136, yaw: Math.atan2(d * x, w * z),
          trim: row === 3
        })
      }
    }
  }
}

// Fill both stadiums at higher populations before making each bench more crowded.
export const seats = []
for (const offset of [-.13, .13, -.39, .39]) {
  for (const { x, z, height, length, yaw } of stands) {
    seats.push({
      x: x + Math.cos(yaw) * length * offset,
      z: z - Math.sin(yaw) * length * offset,
      y: height, angle: yaw + Math.PI
    })
  }
}
