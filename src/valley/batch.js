import { Color, InstancedBufferAttribute, InstancedMesh, MeshStandardMaterial, Object3D } from 'three'

const pose = new Object3D()
const color = new Color()

export const batch = (scene, geometry, limit, material = new MeshStandardMaterial(), frame) => {
  const mesh = new InstancedMesh(geometry, material, limit)
  let base = 0
  let updateColors = true

  const setBase = height => {
    base = height
  }
  const put = (x, y, z, w, h, d, tint, yaw = 0, tilt = 0, pitch = 0) => {
    const index = mesh.count++

    pose.position.set(x, base + y, z)
    pose.rotation.set(pitch, yaw, tilt, 'YXZ')
    pose.scale.set(w, h, d)
    pose.updateMatrix()
    if (frame) {
      pose.matrix.premultiply(frame)
    }
    mesh.setMatrixAt(index, pose.matrix)
    if (updateColors) {
      mesh.setColorAt(index, color.set(tint))
    }
  }
  const begin = (required = 0, colorsChanged = true) => {
    const { instanceMatrix } = mesh

    if (required > instanceMatrix.count) {
      const capacity = Math.max(required, instanceMatrix.count * 2)

      // All instances are rebuilt below. Release the previous GPU buffers before replacing them.
      mesh.dispose()
      mesh.instanceMatrix = new InstancedBufferAttribute(new Float32Array(capacity * 16), 16)
      mesh.instanceColor = null
    }
    updateColors = colorsChanged || mesh.instanceColor === null
    mesh.count = 0
    mesh.frustumCulled = false
    mesh.instanceMatrix.needsUpdate = true
  }
  const finish = () => {
    const { count, instanceMatrix, instanceColor } = mesh

    instanceMatrix.clearUpdateRanges()
    if (count > 0) {
      instanceMatrix.addUpdateRange(0, count * instanceMatrix.itemSize)
      if (updateColors) {
        instanceColor.clearUpdateRanges()
        instanceColor.addUpdateRange(0, count * instanceColor.itemSize)
        instanceColor.needsUpdate = true
      }
    }
    mesh.boundingSphere = null
  }

  mesh.count = 0
  mesh.castShadow = true
  mesh.receiveShadow = true
  scene.add(mesh)
  return { mesh, setBase, put, begin, finish }
}
