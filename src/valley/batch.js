import { Color, InstancedMesh, MeshStandardMaterial, Object3D } from 'three'

const pose = new Object3D()
const color = new Color()

export const batch = (scene, geometry, limit, material = new MeshStandardMaterial()) => {
  const mesh = new InstancedMesh(geometry, material, limit)
  const put = (x, y, z, w, h, d, tint, yaw = 0, tilt = 0, pitch = 0) => {
    const index = mesh.count++

    pose.position.set(x, y, z)
    pose.rotation.set(pitch, yaw, tilt, 'YXZ')
    pose.scale.set(w, h, d)
    pose.updateMatrix()
    mesh.setMatrixAt(index, pose.matrix)
    mesh.setColorAt(index, color.set(tint))
  }
  const begin = () => {
    mesh.count = 0
    mesh.instanceMatrix.needsUpdate = true
    mesh.frustumCulled = false
  }

  mesh.count = 0
  mesh.castShadow = true
  mesh.receiveShadow = true
  scene.add(mesh)
  return { mesh, put, begin }
}
