import {
  BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshStandardMaterial,
  Shape, ShapeGeometry, Vector2
} from 'three'

export const EXIT_DISTANCE = 4.98
export const PASSAGE_LENGTH = 3.6

const opening = [
  [-.84, 0], [-.92, .44], [-.78, .8], [-.81, 1.24], [-.74, 1.7],
  [-.59, 2.04], [-.47, 2.28], [-.16, 2.48], [.09, 2.59], [.38, 2.39],
  [.66, 2.13], [.71, 1.83], [.86, 1.46], [.79, 1.12], [.92, .78], [.8, .38], [.88, 0]
]

export const exitArch = grain => {
  const geometry = new BufferGeometry()
  const material = new MeshStandardMaterial({
    map: grain, bumpMap: grain, bumpScale: .58, flatShading: true, vertexColors: true, side: DoubleSide
  })
  const vertices = []
  const colors = []
  const uv = []
  const indices = []
  const contour = new Shape(opening.map(([x, y]) => new Vector2(x, y)))
  const aperture = new ShapeGeometry(contour)
  const sections = [
    // Width, rise, depth and exposed stone brightness from the outer lip to daylight.
    [2.42, 1.58, -1.12, .36], [1.88, 1.39, -.22, .56],
    [1.49, 1.24, .07, .82], [1.21, 1.1, .04, .67], [1, 1, 0, .78],
    [.95, .97, -.43, .42], [1.08, 1.04, -1.12, .32],
    [.93, .94, -1.83, .44], [1.04, .98, -2.7, .58],
    [.96, .96, -PASSAGE_LENGTH, .88]
  ]
  const count = opening.length

  for (const [row, [width, rise, z, brightness]] of sections.entries()) {
    for (const [i, [x, y]] of opening.entries()) {
      const phase = i * 8.31 + row * 12.97
      const edge = row === 4 || row === sections.length - 1
      const rough = edge ? 0 : Math.sin(phase) * .09
      const depth = z + rough * (row === 3 ? .7 : 1.8)
      const shade = brightness * (.88 + .12 * Math.cos(phase))
      const id = vertices.length / 3
      const next = row * count + (i + 1) % count

      vertices.push(x * width + rough, y > 0 ? y * rise + rough : Math.max(0, -z - .2) * .045, depth)
      colors.push(shade, shade * .81, shade * .62)
      uv.push(i * .38, row * .52)
      if (row > 0 && (i < count - 1 || row > 4)) {
        indices.push(id - count, next - count, id, next - count, next, id)
      }
    }
  }
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return { arch: new Mesh(geometry, material), aperture }
}
