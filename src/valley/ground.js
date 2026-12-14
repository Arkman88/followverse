import { Color, Float32BufferAttribute, MathUtils, Mesh, MeshStandardMaterial, PlaneGeometry, Vector3 } from 'three'

import { surface } from '../world/regions.js'
import { metersAt } from '../world/terrain.js'
import { terrainTint } from '../world/terrainPalette.js'
import { river } from './layout.js'

export const ground = (scene, { position: center, quaternion }, { base, bank, width, water, dry }) => {
  const geometry = new PlaneGeometry(42, 42, 144, 144)
  const { attributes: { position } } = geometry
  const colors = new Float32Array(position.count * 3)
  const color = new Color()
  const direction = new Vector3()
  const radius = center.length()
  const land = new Mesh(geometry, new MeshStandardMaterial({ vertexColors: true }))
  const channel = new Mesh(new PlaneGeometry(width * 2, 22, 1, 80), new MeshStandardMaterial({ color: water, roughness: .35 }))
  const waves = channel.geometry.getAttribute('position')

  channel.geometry.rotateX(-Math.PI / 2)
  for (let i = 0; i < waves.count; i++) {
    const z = waves.getZ(i)

    waves.setX(i, waves.getX(i) + river(z))
  }
  geometry.rotateX(-Math.PI / 2)
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const z = position.getZ(i)
    const distance = Math.hypot(x, z)
    const edge = MathUtils.smoothstep(distance, 13, 18.8)
    const stream = Math.hypot(x - river(z), Math.max(0, Math.abs(z) - 8))
    const depth = Math.min(0, (stream - width) * .58)
    const shade = 1 + (.05 * Math.sin(x * .9 + z * .43) + .04 * Math.cos(z * .85 - x * .25)) * (1 - edge)
    const axis = direction.set(x, 0, z).applyQuaternion(quaternion).add(center).normalize()
    const localRadius = surface(axis)
    const slope = Math.sqrt(localRadius * localRadius - distance * distance) - radius

    position.setY(i, MathUtils.lerp(depth, slope - .6, edge) - Math.max(0, distance - 19))
    terrainTint(metersAt(axis), color, dry)
    color.lerp(base, 1 - edge).multiplyScalar(shade)
    color.lerp(bank, (1 - MathUtils.smoothstep(stream, width - .3, width + .65)) * (1 - edge))
    color.toArray(colors, i * 3)
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  land.receiveShadow = true
  channel.position.y = -.25
  channel.receiveShadow = true
  scene.add(land, channel)
}
