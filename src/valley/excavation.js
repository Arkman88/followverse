import { BoxGeometry, BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, IcosahedronGeometry, Mesh, MeshStandardMaterial, Plane, Vector3 } from 'three'

import { batch } from './batch.js'

const SEGMENTS = 96
const STEP = 2 * Math.PI / SEGMENTS
const CUT_RADIUS = 6.35
const RINGS = [
  // Radius, fraction of the cut depth, surface offset and exposed stratum.
  [0, 1, 0, 0x69422c], [3.7, 1, 0, 0x895638],
  [4.25, .96, 0, 0x70402a], [4.6, .68, 0, 0x995534],
  [4.95, .67, 0, 0xb37b4e], [5.25, .38, 0, 0x8d492e],
  [5.58, .36, 0, 0xc58a56], [5.97, .1, 0, 0x855035],
  [6.17, 0, .02, 0x785036], [6.75, 0, .035, 0xb98a55],
  [7.35, 0, .04, 0x947047], [8.7, 0, -.35, 0x786343]
]

export const excavation = (arena, bays, height) => {
  const geometry = new BufferGeometry()
  const ground = new Mesh(geometry, new MeshStandardMaterial({ vertexColors: true }))
  const stakes = batch(arena, new CylinderGeometry(.76, 1, 1, 8), 32)
  const timber = batch(arena, new BoxGeometry(), 48)
  const debris = batch(arena, new IcosahedronGeometry(1, 0), 180)
  const positions = new Float32BufferAttribute(new Float32Array(SEGMENTS * RINGS.length * 3), 3)
  const colors = new Float32BufferAttribute(new Float32Array(positions.count * 3), 3)
  const rim = new Float32Array(positions.count)
  const triangles = []
  const color = new Color()
  const planes = [new Plane(new Vector3(0, -1, 0), -5)]
  const materials = new Set()
  let visible = false
  let last = -1

  const cut = ({ material }) => {
    materials.add(material)
    material.clipIntersection = true
    material.clipShadows = true
    material.clippingPlanes = visible ? planes : null
  }
  const show = enabled => {
    if (enabled !== visible) {
      visible = enabled
      for (const material of materials) {
        material.clippingPlanes = visible ? planes : null
        material.needsUpdate = true
      }
    }
  }
  const update = built => {
    const step = Math.min(built, 2 * bays)
    const depth = .84 + (step / (2 * bays)) * 1.16
    const surveying = step < 2 * bays

    if (step !== last) {
      last = step
      stakes.begin()
      timber.begin()
      debris.begin()
      for (let i = 0; i < SEGMENTS; i++) {
        const angle = i * STEP
        const x = Math.sin(angle)
        const z = Math.cos(angle)
        const noise = Math.sin(i * 41) * .06 + Math.cos(i * 7) * .045
        const sector = Math.floor(i * bays / SEGMENTS)
        const dug = Number(step > sector) + Number(step > sector + bays)
        const sideDepth = .84 + dug * .58

        for (const [ring, [radius, scale, offset]] of RINGS.entries()) {
          const index = ring * SEGMENTS + i
          const r = radius + (ring > 0 ? noise : 0)
          const y = rim[index] + offset - scale * (ring < 2 ? depth : sideDepth) + (ring > 0 ? noise * .45 : 0)

          positions.setXYZ(index, x * r, y, z * r)
        }
        if (surveying && i % 3 === 0 && i > 3 && i < SEGMENTS - 3) {
          const size = .16 + Math.abs(noise) * 2 + dug * .08

          debris.put(x * 6.56, .06, z * 6.56, size * 1.6, size, size, 0x9d633b, angle)
          debris.put(x * 6.82, .08, z * 6.82, .22, size * .67, .24, 0xc58d55, angle + 1)
          debris.put(x * 3.62, -depth + .035, z * 3.62, .13, .1, .09, 0x76533c, angle)
        }
      }
      if (surveying) {
        const pitch = Math.atan2(2.85, depth + .18)
        const length = Math.hypot(2.85, depth + .18)

        for (let i = -1; i <= 1; i++) {
          for (let j = -1; j <= 1; j++) {
            stakes.put(i * 1.55, .59 - depth, j * 1.55, .085, 1.36, .085, 0x593523)
            stakes.put(i * 1.55, 1.2 - depth, j * 1.55, .083, .14, .083, 0xeac799)
          }
          timber.put(0, 1.02 - depth, i * 1.55, 3.1, .026, .026, 0xffdc88)
          timber.put(i * 1.55, 1.04 - depth, 0, .026, .026, 3.1, 0xffdc88)
        }
        for (const x of [-.38, .38]) {
          timber.put(x, .09 - depth / 2, 4.8, .1, length, .1, 0x653b23, 0, 0, pitch)
        }
        for (let i = 0; i < 10; i++) {
          const t = (i + .5) / 10

          timber.put(0, -depth + t * (depth + .18), 3.375 + t * 2.85, .92, .085, .12, 0xd2a268, 0, 0, pitch)
        }
      }
      stakes.finish()
      timber.finish()
      debris.finish()
      positions.needsUpdate = true
      geometry.computeVertexNormals()
      geometry.computeBoundingSphere()
    }
  }

  arena.updateWorldMatrix(true, false)
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6

    planes.push(new Plane(new Vector3(Math.sin(angle), 0, Math.cos(angle)), -CUT_RADIUS))
  }
  for (const plane of planes) {
    plane.applyMatrix4(arena.matrixWorld)
  }
  for (const [ring, [radius, , , tint]] of RINGS.entries()) {
    for (let i = 0; i < SEGMENTS; i++) {
      const index = ring * SEGMENTS + i
      const angle = i * STEP

      if (radius > 7) {
        const x = arena.position.x + Math.sin(angle) * radius
        const z = arena.position.z + Math.cos(angle) * radius * arena.scale.z

        rim[index] = height(x, z) - arena.position.y
      }
      color.setHex(tint).multiplyScalar(1 + Math.sin(index * 41) * .12)
      colors.setXYZ(index, color.r, color.g, color.b)
    }
  }
  for (let ring = 1; ring < RINGS.length; ring++) {
    for (let i = 0; i < SEGMENTS; i++) {
      const a = (ring - 1) * SEGMENTS + i
      const b = (ring - 1) * SEGMENTS + (i + 1) % SEGMENTS

      triangles.push(a, a + SEGMENTS, b + SEGMENTS)
      if (ring > 1) {
        triangles.push(a, b + SEGMENTS, b)
      }
    }
  }
  geometry.setIndex(triangles)
  geometry.setAttribute('position', positions)
  geometry.setAttribute('color', colors)
  ground.receiveShadow = true
  arena.add(ground)
  return { update, cut, show }
}
