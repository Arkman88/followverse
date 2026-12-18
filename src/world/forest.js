import { visibleSettlement } from './visibleSettlement.js'
import { Color, InstancedMesh, MathUtils, MeshStandardMaterial, Object3D, Vector3 } from 'three'

import { planet } from './planet.js'
import { regions, size } from './regions.js'
import { vegetation } from './vegetation.js'
import { treeGeometry } from './treeGeometry.js'

const clearance = 23
const up = new Vector3(0, 1, 0)

export const forest = scene => {
  const { geometry: { attributes: { position } } } = planet
  const settlements = regions.filter(visibleSettlement)
  const stands = new Map()
  const point = new Vector3()
  const axis = new Vector3()
  const pose = new Object3D()
  const material = new MeshStandardMaterial({ vertexColors: true })
  const tint = new Color()
  const meshes = []

  for (let i = 0; i < position.count; i += 3) {
    const u = .17 + Math.random() * .44
    const v = (.28 + Math.random() * .44) * (1 - u)
    const candidate = axis.fromBufferAttribute(position, i).multiplyScalar(1 - u - v)
      .addScaledVector(point.fromBufferAttribute(position, i + 1), u)
      .addScaledVector(point.fromBufferAttribute(position, i + 2), v).normalize()
    const { density, trees } = vegetation(candidate)

    if (Math.random() < density) {
      let distance = Infinity

      for (const region of settlements) {
        distance = Math.min(distance, region.axis.distanceToSquared(axis))
      }
      if (Math.random() < MathUtils.smoothstep(Math.sqrt(distance) * size, clearance, 39)) {
        const species = trees[Math.floor(Math.random() * trees.length)]

        if (stands.has(species) === false) {
          stands.set(species, [])
        }
        stands.get(species).push({ i, u, v })
      }
    }
  }
  stands.forEach((entries, species) => {
    const mesh = new InstancedMesh(treeGeometry(species), material, entries.length)

    entries.forEach(({ i, u, v }, index) => {
      const scale = .63 + Math.random() * .74
      const breadth = .82 + .36 * v
      const golden = species === 'ginkgo' && u > .55

      pose.position.fromBufferAttribute(position, i).multiplyScalar(1 - u - v)
        .addScaledVector(point.fromBufferAttribute(position, i + 1), u)
        .addScaledVector(point.fromBufferAttribute(position, i + 2), v)
      axis.copy(pose.position).normalize()
      pose.quaternion.setFromUnitVectors(up, axis)
      pose.rotateY(Math.random() * Math.PI * 2)
      pose.scale.set(scale * breadth, scale * (.79 + Math.random() * .49), scale)
      pose.updateMatrix()
      mesh.setMatrixAt(index, pose.matrix)
      if (golden) {
        tint.setRGB(1.75, .94, .51)
      } else {
        tint.setRGB(.78 + Math.random() * .46, .84 + Math.random() * .3, .78 + Math.random() * .46)
      }
      mesh.setColorAt(index, tint)
    })
    mesh.userData.trunks = true
    mesh.name = species
    mesh.receiveShadow = true
    meshes.push(mesh)
    scene.add(mesh)
  })
  return direction => {
    for (const mesh of meshes) {
      const { instanceMatrix } = mesh

      for (let i = 0; i < mesh.count; i++) {
        const offset = i * 16

        point.fromArray(instanceMatrix.array, offset + 12).normalize()
        if (point.distanceToSquared(direction) < (clearance / size) ** 2) {
          instanceMatrix.array.fill(0, offset + 12, offset + 15)
        }
      }
      instanceMatrix.needsUpdate = true
    }
  }
}
