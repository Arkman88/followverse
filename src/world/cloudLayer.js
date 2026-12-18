import { BufferGeometry, Float32BufferAttribute, MathUtils, Mesh, MeshStandardMaterial, Uint8BufferAttribute, Vector3 } from 'three'

import { globeScale, size } from './regions.js'

export const cloudHeight = 28

export const cloudLayer = () => {
  const geometry = new BufferGeometry()
  const material = new MeshStandardMaterial({
    color: 0xfffcfa,
    emissive: 0x070b14,
    vertexColors: true,
    transparent: true,
    depthWrite: false
  })
  const clouds = new Mesh(geometry, material)
  const vertices = []
  const colors = []
  const indices = []
  const center = new Vector3()
  const east = new Vector3()
  const north = new Vector3()
  const point = new Vector3()
  const up = new Vector3(0, 1, 0)
  const segments = 40
  const rings = 5
  const stride = segments + 1

  for (let patch = 0; patch < 145; patch++) {
    const radius = size + cloudHeight + Math.sin(patch * 8.7) * 1.5
    const length = (13 + 18 * Math.random()) * globeScale
    const width = (4 + 5 * Math.random()) * globeScale
    const start = vertices.length / 3
    const layer = (rings + 1) * stride

    center.randomDirection()
    east.crossVectors(up, center).normalize().applyAxisAngle(center, .32 * Math.sin(patch))
    north.crossVectors(center, east)
    for (let side = 0; side < 2; side++) {
      for (let ring = 0; ring <= rings; ring++) {
        const scale = ring / rings
        const density = 1 - MathUtils.smoothstep(scale, .12, 1)

        for (let j = 0; j <= segments; j++) {
          const angle = j * Math.PI * 2 / segments
          const x = scale * Math.cos(angle)
          const lobes = 1 + .17 * Math.sin(5 * angle + patch) + .09 * Math.cos(9 * angle)
          const y = scale * Math.sin(angle) * lobes + .28 * Math.sin(4 * x + patch)
          const index = vertices.length / 3
          const normal = point.copy(center).multiplyScalar(radius)
            .addScaledVector(east, length * x).addScaledVector(north, width * y).normalize()
          // Rotation around Y preserves latitude, so the polar fade can be baked once.
          const polar = MathUtils.smoothstep(Math.abs(normal.y), .84, .97)
          const alpha = density * (1 - .62 * polar)

          colors.push(255, 255, 255, Math.round(255 * alpha))
          normal.multiplyScalar(radius - side * .85)
          vertices.push(point.x, point.y, point.z)
          if (ring > 0 && j > 0) {
            const inner = index - stride

            if (side === 0) {
              indices.push(inner - 1, index - 1, index, inner - 1, index, inner)
            } else {
              indices.push(inner - 1, index, index - 1, inner - 1, inner, index)
            }
          }
        }
      }
    }
    for (let j = 0; j < segments; j++) {
      const edge = start + rings * stride + j

      indices.push(edge, edge + layer, edge + 1, edge + 1, edge + layer, edge + layer + 1)
    }
  }
  clouds.name = 'clouds'
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('color', new Uint8BufferAttribute(colors, 4, true))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return clouds
}
