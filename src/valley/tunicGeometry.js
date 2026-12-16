import { BufferGeometry, Float32BufferAttribute } from 'three'

const SEGMENTS = 40

// Cross sections run from the skirt to the diagonal opening over one shoulder.
export const tunicGeometry = () => {
  const geometry = new BufferGeometry()
  const positions = []
  const colors = []
  const indices = []
  const column = i => {
    const angle = i * Math.PI * 2 / SEGMENTS
    const side = Math.sin(angle)
    const front = Math.cos(angle)
    const fold = .009 * Math.cos(9 * angle) + .005 * Math.cos(13 * angle)
    const hem = .145 + .006 * Math.cos(5 * angle)
    const neckline = .51 + .026 * side
    const vertex = (y, width, depth, r, g = r, b = r) => {
      positions.push(side * width, y, front * depth)
      colors.push(r, g, b)
    }

    vertex(hem + .025, .13, .12, .35)
    vertex(hem, .215 + fold, .194 + fold, 1)
    vertex(hem + .012, .214 + fold, .193 + fold, .52, .045, .06)
    vertex(hem + .032, .211 + fold, .19 + fold, .52, .045, .06)
    vertex(hem + .038, .21 + fold, .189 + fold, 1)
    vertex(.292, .185 + fold * .4, .154 + fold * .4, .85)
    vertex(.296, .195, .164, .32, .12, .04)
    vertex(.319, .195, .164, .55, .23, .07)
    vertex(.322, .19, .156, 1)
    vertex(.39 + .045 * side, .209, .17, .91)
    vertex(.405 + .045 * side, .212, .173, .52, .045, .06)
    vertex(.438 + .045 * side, .211, .172, .52, .045, .06)
    vertex(.444 + .045 * side, .208, .17, 1)
    vertex(neckline, .19, .15, 1)
    vertex(neckline + .025, .132, .098, .95)
    vertex(neckline, .099, .078, .45)
    return positions.length / 3
  }
  const rows = column(0)

  for (let i = 1; i < SEGMENTS; i++) {
    column(i)
  }

  for (let i = 0; i < SEGMENTS; i++) {
    const start = i * rows
    const next = (i + 1) % SEGMENTS * rows

    for (let row = 0; row < rows - 1; row++) {
      const a = start + row
      const b = next + row

      indices.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}
