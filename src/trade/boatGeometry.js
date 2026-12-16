import { BufferGeometry, Color, Float32BufferAttribute } from 'three'

// Longitudinal stations: distance from centre, width factor, rise of the ends.
const stations = [
  [0, 1, 0], [.42, .96, 0], [.7, .83, .025], [.92, .6, .095],
  [1.09, .32, .19], [1.13, .24, .22], [1.23, 0, .42]
]

// Half-section from keel to gunwale and back to the centre of the floor.
// Each colour belongs to the plank starting at that point.
const section = [
  [0, -.29, 0x593322],
  [.24, -.25, 0x81432a],
  [.39, -.115, 0xa95d34],
  [.46, .025, 0x66341f],
  [.467, .042, 0xc17a42],
  [.5, .15, 0x8c4929],
  [.515, .16, 0xe1a75f],
  [.515, .21, 0xffd08a],
  [.425, .21, 0xb16c39],
  [.415, .15, 0x884528],
  [.35, .005, 0x603621],
  [.325, 0, 0xbd7941],
  [.115, 0, 0x724328],
  [.1, 0, 0xd59755],
  [0, 0]
]

export const boatGeometry = () => {
  const geometry = new BufferGeometry()
  const positions = []
  const colors = []
  const indices = []
  const tint = new Color()

  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      for (let i = 1; i < stations.length; i++) {
        const tip = i === stations.length - 1
        const band = i === stations.length - 2

        for (let j = 1; j < section.length; j++) {
          const [, , wood] = section[j - 1]
          const base = positions.length / 3
          const wrapped = band && j >= 3 && j <= 9
          const a = side === end ? base + 1 : base + 2
          const b = side === end ? base + 2 : base + 1

          tint.setHex(wrapped ? 0xf4c47b : wood)
          for (const station of [i - 1, i]) {
            const [z, width, rise] = stations[station]

            if (width === 0) {
              positions.push(0, rise, end * z)
              colors.push(tint.r, tint.g, tint.b)
            } else {
              for (const row of [j - 1, j]) {
                const [x, y] = section[row]

                positions.push(side * x * width, y + rise, end * z)
                colors.push(tint.r, tint.g, tint.b)
              }
            }
          }
          indices.push(base, a, b)
          if (tip === false) {
            indices.push(b, a, base + 3)
          }
        }
      }
    }
  }
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}
