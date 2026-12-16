import { DodecahedronGeometry, Group, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, Vector3 } from 'three'

import { directionOf, surface } from '../world/regions.js'

export const caveEntrance = () => {
  const axis = directionOf([141, 69])
  const east = new Vector3(axis.z, 0, -axis.x).normalize()
  const south = new Vector3().crossVectors(east, axis)
  const root = new Group()
  const stone = new DodecahedronGeometry(1)
  const rock = new MeshStandardMaterial({ color: 0x92634c, flatShading: true, emissive: 0x24130e })
  const shade = new MeshBasicMaterial({ color: 0x130b0a })
  const amber = new MeshBasicMaterial({ color: 0xffb049 })
  const add = (material, x, y, z, width, height, depth, angle) => {
    const mesh = new Mesh(stone, material)

    mesh.position.set(x, y, z)
    mesh.scale.set(width, height, depth)
    mesh.rotation.z = angle
    root.add(mesh)
  }

  root.position.copy(axis).multiplyScalar(surface(axis))
  root.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(east, axis, south))
  add(rock, 0, 1, -2, 8, 6, 5, .12)
  add(shade, 0, 1, 2, 3.6, 3.8, 1.8, 0)
  for (const side of [-1, 1]) {
    add(rock, side * 4, 1, 2, 2, 4.4, 2, side * .28)
    add(rock, side * 6, 0, 3, 2.6, 2.4, 2.4, side)
    add(amber, side * 2.55, 1.6, 3.75, .24, .6, .25, side * .18)
  }
  add(rock, 0, 5, 1, 4, 1.6, 2.4, -.12)
  return { root, axis, target: root.localToWorld(new Vector3(0, 2, 3)) }
}
