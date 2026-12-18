import { Color, Float32BufferAttribute, PlaneGeometry } from 'three'

export const sailGeometry = () => {
  const geometry = new PlaneGeometry(1, 1, 12, 10)
  const { attributes: { position } } = geometry
  const linen = new Color(0xfff1cf)
  const stripe = new Color(0xb44b32)
  const colors = []

  for (let i = 0; i < position.count; i++) {
    const across = position.getX(i) * 2
    const down = .5 - position.getY(i)
    const curve = Math.sin(Math.PI * down)
    const belly = 1 - across * across
    const tint = Math.abs(across) > .8 || down > .85 ? stripe : linen

    position.setXYZ(i, across * (.73 - .12 * down), -down * (.93 + .08 * belly),
      curve * (.065 + .23 * belly) + down * .055)
    colors.push(tint.r, tint.g, tint.b)
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}
