import { ExtrudeGeometry, Shape } from 'three'

// A horizontal slice of one half of a semicircular opening, mirrored at the keystone.
export const archCourse = (halfBay, radius, row, height) => {
  const shape = new Shape()
  const bottom = row * height
  const top = bottom + height - .012

  shape.moveTo(halfBay, 0)
  shape.lineTo(halfBay, top - bottom)
  for (let step = 8; step >= 0; step--) {
    const y = bottom + (top - bottom) * step / 8
    const x = Math.sqrt(Math.max(0, radius ** 2 - y ** 2))

    shape.lineTo(x, y - bottom)
  }
  shape.closePath()
  return new ExtrudeGeometry(shape, { depth: .42, bevelEnabled: false })
}
