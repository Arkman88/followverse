import { Color, Float32BufferAttribute, MathUtils, Mesh, MeshStandardMaterial, PlaneGeometry, Vector3 } from 'three'

import { surface } from '../world/regions.js'
import { metersAt } from '../world/terrain.js'
import { terrainTint } from '../world/terrainPalette.js'
import { groundRadius } from './layout.js'

export const ground = (scene, { position: center, quaternion }, { base, bank, width, water, dry, river, coastal, start, end, distanceToWater }) => {
  const geometry = new PlaneGeometry(groundRadius * 2, groundRadius * 2, 144, 144)
  const { attributes: { position } } = geometry
  const colors = new Float32Array(position.count * 4)
  const color = new Color()
  const direction = new Vector3()
  const radius = center.length()
  const land = new Mesh(geometry, new MeshStandardMaterial({ vertexColors: true, transparent: true, alphaTest: .001, roughness: .88 }))

  geometry.rotateX(-Math.PI / 2)
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const z = position.getZ(i)
    const distance = Math.hypot(x, z)
    const boundary = 17.8 + .65 * Math.sin(x * .58) + .5 * Math.cos(z * .85)
    const edge = MathUtils.smoothstep(distance, 12.8, boundary)
    const stream = distanceToWater(x, z)
    const depth = MathUtils.clamp(stream * .58, coastal ? -.25 : -2, 0)
    const shade = 1 + (.05 * Math.sin(x * .9 + z * .43) + .04 * Math.cos(z * .85 - x * .25)) * (1 - edge)
    const axis = direction.set(x, 0, z).applyQuaternion(quaternion).add(center).normalize()
    const localRadius = surface(axis)
    const slope = Math.sqrt(localRadius * localRadius - distance * distance) - radius

    // Fade onto the shared globe before the local mesh reaches the next settlement.
    position.setY(i, MathUtils.lerp(depth, slope + .25, edge))
    terrainTint(metersAt(axis), color, dry, axis)
    color.lerp(base, 1 - edge).multiplyScalar(shade)
    color.lerp(bank, (1 - MathUtils.smoothstep(stream, -.3, .65)) * (1 - edge))
    if (coastal) {
      color.lerp(water, (1 - MathUtils.smoothstep(stream, -1, 0)) * (1 - edge))
    }
    color.toArray(colors, i * 4)
    colors[i * 4 + 3] = 1 - edge
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 4))
  geometry.computeVertexNormals()
  land.receiveShadow = true
  scene.add(land)
  if (coastal === false) {
    const channel = new Mesh(new PlaneGeometry(width * 2, end - start + 2 * width, 1, 80),
      new MeshStandardMaterial({ color: water, roughness: .35 }))
    const waves = channel.geometry.getAttribute('position')

    channel.geometry.rotateX(-Math.PI / 2)
    channel.geometry.translate(0, 0, (start + end) / 2)
    for (let i = 0; i < waves.count; i++) {
      const z = waves.getZ(i)
      const cap = Math.max(0, start - z, z - end) / width

      waves.setX(i, river(z) + waves.getX(i) * Math.sqrt(Math.max(0, 1 - cap * cap)))
    }
    channel.position.y = -.25
    channel.receiveShadow = true
    scene.add(channel)
  }
  return land
}
