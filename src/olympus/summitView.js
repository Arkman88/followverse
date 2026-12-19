import { CatmullRomCurve3, MathUtils, Quaternion, Vector3 } from 'three'

import { radius, rise, stairPoint, summit } from './layout.js'

const north = new Vector3(0, 1, 0)
const center = summit.clone().addScaledVector(north, 2)
const staging = new Vector3(-130, summit.y, 140)
const stairs = stairPoint(.53).add(summit)
const gaze = new CatmullRomCurve3([
  stairs, stairPoint(.7).add(summit), stairPoint(.91).add(summit), center, center.clone()
])
const duration = 3.8

export const summitView = (camera, proxy, controls) => {
  const { minDistance, maxDistance, rotateSpeed } = controls
  const position = new Vector3()
  const target = new Vector3()
  const orientation = new Quaternion()
  let path = null
  let elapsed = 0
  let leaving = 0
  let active = false

  const begin = () => {
    const distance = Math.max(102, 86 / camera.aspect)
    const finish = new Vector3().setFromSphericalCoords(distance, .94, -.24).add(center)

    path = new CatmullRomCurve3([
      camera.position.clone(),
      summit.clone().add(new Vector3(-83, -22, 50)),
      summit.clone().add(new Vector3(-29, -6, 75)),
      summit.clone().add(new Vector3(-6, 17, 68)),
      finish
    ])
    orientation.copy(camera.quaternion)
    elapsed = 0
    active = true
    controls.enabled = false
    controls.minDistance = radius + 6
    controls.maxDistance = Math.max(350, distance)
    controls.minPolarAngle = .06
    controls.maxPolarAngle = 1.36
    controls.rotateSpeed = .55
    proxy.position.subVectors(finish, center)
    controls.update()
  }
  const release = () => {
    if (active) {
      position.copy(camera.position)
      orientation.copy(camera.quaternion)
      proxy.position.copy(position).setLength(position.length() - summit.y + rise)
      controls.minDistance = minDistance
      controls.maxDistance = maxDistance
      controls.minPolarAngle = 0
      controls.maxPolarAngle = Math.PI
      controls.rotateSpeed = rotateSpeed
      controls.enabled = true
      active = false
      leaving = 1
    }
  }
  const blendExit = dt => {
    if (leaving > 0) {
      leaving = Math.max(0, leaving - dt * 2)
      camera.position.lerp(position, leaving)
      camera.quaternion.slerp(orientation, leaving)
    }
  }
  const update = dt => {
    const t = Math.min(1, (elapsed + dt) / duration)
    const ease = MathUtils.smootherstep(t, 0, 1)

    elapsed += dt
    camera.up.copy(north)
    if (path) {
      path.getPoint(ease, camera.position)
      gaze.getPoint(ease, target)
      camera.lookAt(target)
      camera.quaternion.slerp(orientation, 1 - MathUtils.smoothstep(t, 0, .28))
      if (t === 1) {
        path = null
        controls.enabled = true
      }
    } else {
      controls.update(dt)
      camera.position.addVectors(center, proxy.position)
      camera.lookAt(center)
    }
    camera.updateMatrixWorld()
    return camera.position.distanceTo(center) + rise
  }

  return {
    staging, stairs, begin, release, blendExit, update,
    get active() {
      return active
    }
  }
}
