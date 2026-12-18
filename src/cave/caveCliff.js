import {
  BoxGeometry, BufferGeometry, Color, DoubleSide, Float32BufferAttribute,
  Mesh, MeshBasicMaterial, Vector3
} from 'three'

import { rockGrain } from './rockGrain.js'

export const caveCliff = (torchX, torchY, torchZ) => {
  const sides = 40
  const rings = 24
  const lastRing = rings * (sides + 1)
  const vertices = []
  const colors = []
  const uv = []
  const indices = []
  const geometry = new BufferGeometry()
  const material = new MeshBasicMaterial({ vertexColors: true, map: rockGrain(), side: DoubleSide })
  const stone = new BoxGeometry(2, 2, 2, 6, 6, 6)
  const { attributes: { position }, index } = stone
  const p = new Vector3()
  const slate = new Color(0x7095a7)
  const moss = new Color(0x597333)
  const fire = new Color(0xff8a2b)
  const blue = new Color(0x61caf6)
  const tint = new Color()
  const vertex = (x, y, z, u, v, brightness, green = 0) => {
    const warm = (Math.abs(x) - torchX) ** 2 + (y - torchY) ** 2 + (z - torchZ) ** 2
    const cold = (x - 1.7) ** 2 + (y - 1.25) ** 2 + (z + 4.5) ** 2
    const flame = 1.85 / (1 + warm * 2.6) ** 1.6
    const glow = .85 / (1 + cold * .65) ** 1.8

    tint.copy(slate).lerp(moss, green).multiplyScalar(brightness)
    vertices.push(x, y, z)
    uv.push(u, v)
    colors.push(tint.r + fire.r * flame + blue.r * glow,
      tint.g + fire.g * flame + blue.g * glow, tint.b + fire.b * flame + blue.b * glow)
  }
  const boulder = (cx, cy, cz, w, h, d, angle) => {
    const start = vertices.length / 3
    const phase = cx * 7 + cy * 11 + cz
    const sin = Math.sin(angle)
    const cos = Math.cos(angle)

    for (let i = 0; i < position.count; i++) {
      const { x, y, z } = p.fromBufferAttribute(position, i)
      const layer = Math.sin(phase + y * 8 + x * 1.6 + z * 2)
      const rough = Math.sin(x * 7 + phase + z * 4) * Math.cos(y * 5 - phase)
      const scale = .58 + .42 / p.length() + .043 * layer + .065 * rough
      const a = x * w * scale
      const b = y * h * scale
      const depth = cz + z * d * scale
      const exposure = .56 + .44 * Math.sin(phase * 3 + .6) ** 2
      const light = (.48 + .32 * y + .13 * z - .12 * x) * (.82 + .14 * layer + .18 * rough) * exposure
      const lichen = Math.max(0, Math.min(1, (y + rough * .4 + Math.sin(phase) * .35 - .8) * 3))

      vertex(cx + a * cos - b * sin, cy + a * sin + b * cos, depth,
        (a + depth * .48) * .74, (b + depth * .62) * .87, Math.max(.025, light), lichen)
    }
    for (const id of index.array) {
      indices.push(start + id)
    }
  }

  // A continuous bent passage closes the gaps between the fractured blocks.
  for (let row = 0; row <= rings; row++) {
    const t = row / rings
    const z = 3.2 - t * 10
    const bend = 2.1 * t * t

    for (let col = 0; col <= sides; col++) {
      const theta = col * Math.PI * 2 / sides
      const ripple = .09 * Math.sin(theta * 7 + row * .65) + .05 * Math.sin(theta * 11 - row)
      const x = bend + Math.cos(theta) * (2.55 - t + ripple)
      const floor = -.38 - 1.6 * Math.max(0, 1 - t * 4)
      const vault = 1.22 + Math.sin(theta) * (3.54 - 1.4 * t + ripple)
      const y = Math.max(floor, vault) - .24 * Math.cos(theta * 2)
      const i = vertices.length / 3
      const light = .014 + .34 * Math.exp(-t * 11) * (1 + ripple * 3)

      vertex(x, y, z, col / 8, z * .64, light)
      if (col > 0 && row > 0) {
        indices.push(i, i - 1, i - sides - 1, i - 1, i - sides - 2, i - sides - 1)
      }
    }
  }
  for (let i = 0; i < sides; i++) {
    indices.push(lastRing + i, lastRing + i + 1, lastRing + sides + 1)
  }
  vertex(2.1, 1.3, -6.82, 0, 0, .005)
  boulder(0, 2, -8.9, 6, 4.5, 1.9, .08)
  for (const side of [-1, 1]) {
    for (let row = 0; row < 3; row++) {
      const z = 2.25 - row * 3.6

      boulder(side * 4.65, .15, z, 2.75, 2.8, 2.45, side * .15)
      boulder(side * 4.25, 3.05, z, 2.18, 2, 2.38, side * .34)
      boulder(side * 2.85, 4.98, z, 2.28, 1.48, 2.42, -side * .58)
      boulder(side * 5.95, 1.5, z - 1, 2.3, 2.9, 2.55, -side * .37)
      boulder(side * .86, 6.25, z - .48, 1.85, 1.52, 2.72, side * .29)
    }
    for (let i = 0; i < 12; i++) {
      const scale = .35 + .5 * (1 + Math.sin(i * 8 + side))

      boulder(side * (2.98 + i * .36), -1.21 + scale * .36, 4.7 + Math.cos(i * 2),
        scale, scale * 1.23, scale * .8, Math.sin(i * 3))
    }
    boulder(side * 2.86, .38, 3.46, .91, 1.39, .88, side * .16)
    boulder(side * 3.08, 2.25, 3.19, .79, 1.13, .83, side * .38)
    boulder(side * 1.97, 4.35, 3.13, 1.18, .72, 1.15, -side * .69)
  }
  stone.dispose()
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  return new Mesh(geometry, material)
}
