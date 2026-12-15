import { BufferGeometry, Float32BufferAttribute } from 'three'

const SEGMENTS = 40

// Cross sections run from the skirt to the diagonal opening over one shoulder.
export const hideGeometry = () => {
  const geometry = new BufferGeometry()
  const positions = []
  const colors = []
  const indices = []
  const column = i => {
    const angle = i * Math.PI * 2 / SEGMENTS
    const side = Math.sin(angle)
    const front = Math.cos(angle)
    const fold = .009 * Math.cos(9 * angle) + .005 * Math.cos(13 * angle)
    const tooth = i % 2 * (.016 + .009 * Math.sin(7 * angle))
    const hem = .158 + .03 * side + .013 * Math.cos(5 * angle) - tooth
    const neckline = .45 + .095 * side
    const tuft = .009 * Math.sin(17 * angle)
    const vertex = (y, width, depth, value, warmth = 1) => {
      positions.push(side * width, y, front * depth)
      colors.push(value, value * warmth, value * warmth * warmth)
    }

    vertex(hem + .035, .125, .116, .18)
    vertex(hem, .215 + fold, .194 + fold, .46)
    vertex(hem + .018, .212 + fold, .19 + fold, 1.28, .91)
    vertex(.216 + .015 * side, .204 + fold, .18 + fold, 1)
    vertex(.292, .185 + fold * .4, .154 + fold * .4, .62)
    vertex(.296, .195, .164, .17)
    vertex(.313, .198, .165, .32)
    vertex(.319, .195, .164, .15)
    vertex(.322, .19, .156, .66)
    vertex(.328 + .054 * (side + 1), .201, .16, 1)
    vertex(neckline - .026, .201 - .016 * side, .159 - .018 * side, .84)
    vertex(neckline - .027 - tooth * .54, .214 + tuft, .173 + tuft, .72, .85)
    vertex(neckline - .012, .22 + tuft, .177 + tuft, 1.65, .92)
    vertex(neckline + .009 + tuft, .199, .156, 1.88, .96)
    vertex(neckline + .013, .132, .098, 1.1)
    vertex(neckline - .025, .099, .078, .42)
    return positions.length / 3
  }

  const rows = column(0)
  const fringe = (a, b, drop) => {
    const index = positions.length / 3

    for (const point of [a, b]) {
      const offset = point * 3

      positions.push(positions[offset] * 1.004, positions[offset + 1], positions[offset + 2] * 1.004)
      colors.push(1.42, 1.23, 1.04)
    }
    positions.push(
      (positions[a * 3] + positions[b * 3]) * .53,
      (positions[a * 3 + 1] + positions[b * 3 + 1]) * .5 - drop,
      (positions[a * 3 + 2] + positions[b * 3 + 2]) * .53
    )
    colors.push(.62, .49, .34)
    indices.push(index, index + 2, index + 1)
  }

  for (let i = 1; i < SEGMENTS; i++) {
    column(i)
  }

  for (let i = 0; i < SEGMENTS; i++) {
    const start = i * rows
    const next = (i + 1) % SEGMENTS * rows
    const drop = .042 + .013 * Math.cos(i * 17)

    fringe(start + 12, next + 12, drop)
    fringe(start + 2, next + 2, drop * .69)
    for (let row = 0; row < rows - 1; row++) {
      const a = start + row
      const b = next + row
      const shade = .9 + .1 * Math.sin(i * 31 + row)
      const patch = Math.sin(i * .81 + row * .76) + Math.cos(i * 1.31 - row * .64)
      const tint = shade * (patch > 1.07 && (row === 3 || row === 9) ? .29 : 1)

      for (let channel = 0; channel < 3; channel++) {
        colors[a * 3 + channel] *= tint
      }
      indices.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}
