import { AdditiveBlending, Float32BufferAttribute, MathUtils, Mesh, MeshBasicMaterial, RingGeometry, Vector3 } from 'three'

import { size } from './regions.js'

export const atmosphere = scene => {
  const geometry = new RingGeometry(.97, 1.105, 128, 12)
  const { attributes: { position } } = geometry
  const colors = new Float32Array(position.count * 4)
  const material = new MeshBasicMaterial({
    vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false
  })
  const halo = new Mesh(geometry, material)
  const normal = new Vector3(0, 0, 1)

  for (let i = 0; i < position.count; i++) {
    const radius = Math.hypot(position.getX(i), position.getY(i))
    const fade = MathUtils.smoothstep(radius, .97, 1) * (1 - MathUtils.smoothstep(radius, 1, 1.105)) ** 3

    colors.set([.12, .58, 1, fade * .48], i * 4)
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 4))
  scene.add(halo)
  return (axis, distance, daylight) => {
    halo.visible = distance > size + 60
    if (halo.visible) {
      const ratio = size / distance

      // The apparent limb lies in the plane through the tangent points.
      halo.position.copy(axis).multiplyScalar(size * ratio)
      halo.scale.setScalar(size * Math.sqrt(1 - ratio * ratio))
      halo.quaternion.setFromUnitVectors(normal, axis)
      material.opacity = MathUtils.smoothstep(distance - size, 60, 165) * (.54 + daylight * .46)
    }
  }
}
