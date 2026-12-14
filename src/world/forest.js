import { Color, InstancedMesh, MathUtils, MeshStandardMaterial, Object3D, Vector3 } from 'three'

import { planet } from './planet.js'
import { regions, size } from './regions.js'
import { elevation } from './terrain.js'
import { treeGeometry } from './treeGeometry.js'

const clearance = 23
const up = new Vector3(0, 1, 0)

export const forest = scene => {
  const { geometry: { attributes: { position } } } = planet
  const trees = [[], []]
  const point = new Vector3()
  const axis = new Vector3()
  const pose = new Object3D()
  const material = new MeshStandardMaterial({ vertexColors: true })
  const tint = new Color()
  const meshes = []

  for (let i = 0; i < position.count; i += 3) {
    const u = .17 + Math.random() * .44
    const v = (.28 + Math.random() * .44) * (1 - u)
    const height = elevation(axis.fromBufferAttribute(position, i).multiplyScalar(1 - u - v)
      .addScaledVector(point.fromBufferAttribute(position, i + 1), u)
      .addScaledVector(point.fromBufferAttribute(position, i + 2), v).normalize())
    const density = height > .32 && height < .65 ? .48 : .095

    if (height > .08 && height < .76 && Math.random() < density) {
      const evergreen = height > .5 || Math.abs(axis.y) > .65 || Math.random() < .22

      let distance = Infinity

      for (const region of regions) {
        distance = Math.min(distance, region.axis.distanceToSquared(axis))
      }
      if (Math.random() < MathUtils.smoothstep(Math.sqrt(distance) * size, clearance, 39)) {
        trees[Number(evergreen)].push({ i, u, v })
      }
    }
  }
  trees.forEach((entries, type) => {
    const mesh = new InstancedMesh(treeGeometry(type === 1), material, entries.length)

    entries.forEach(({ i, u, v }, index) => {
      const scale = .63 + Math.random() * .74

      pose.position.fromBufferAttribute(position, i).multiplyScalar(1 - u - v)
        .addScaledVector(point.fromBufferAttribute(position, i + 1), u)
        .addScaledVector(point.fromBufferAttribute(position, i + 2), v)
      axis.copy(pose.position).normalize()
      pose.quaternion.setFromUnitVectors(up, axis)
      pose.rotateY(Math.random() * Math.PI * 2)
      pose.scale.set(scale, scale * (.85 + Math.random() * .33), scale)
      pose.updateMatrix()
      mesh.setMatrixAt(index, pose.matrix)
      mesh.setColorAt(index, tint.setRGB(.82 + Math.random() * .38, .8 + Math.random() * .28, .74 + Math.random() * .4))
    })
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
