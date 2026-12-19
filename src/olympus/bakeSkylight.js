import { Float32BufferAttribute } from 'three'

// Keep the summit and its residents lit even during polar night.
export const bakeSkylight = geometry => {
  const { attributes: { normal } } = geometry
  const colors = new Float32BufferAttribute(new Float32Array(normal.count * 3), 3)

  for (let i = 0; i < normal.count; i++) {
    const light = .66 + normal.getY(i) * .32 + normal.getZ(i) * .11 - normal.getX(i) * .19

    colors.setXYZ(i, light, light * .97, .32 + light * .69)
  }
  geometry.setAttribute('color', colors)
  return geometry
}
