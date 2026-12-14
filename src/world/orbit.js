import { MathUtils, PerspectiveCamera, Quaternion, Vector3 } from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

import { groundRadius } from './biomes.js'
import { plateau, size, surface } from './regions.js'

export const orbit = (camera, canvas) => {
  const proxy = new PerspectiveCamera()
  const controls = new OrbitControls(proxy, canvas)
  const heldPosition = new Vector3()
  const projected = new Vector3()
  const direction = new Vector3()
  const target = new Vector3()
  const origin = new Vector3()
  const facing = new Vector3()
  const rotation = new Quaternion()
  const turn = new Quaternion()
  const tangent = new Vector3(0, 1, 0)
  const previousDirection = new Vector3(0, 0, 1)
  const transport = new Quaternion()
  const east = new Vector3()
  const eye = new Vector3()
  const north = new Vector3(0, 1, 0)
  let elapsed = 0
  let duration = 0
  let from = 0
  let to = 0
  let tracking = null
  let held = false
  let home = 480

  const fly = (point, altitude, person = null) => {
    const angle = proxy.position.angleTo(point)

    held = false
    origin.copy(proxy.position).normalize()
    facing.copy(point).normalize()
    rotation.setFromUnitVectors(origin, facing)
    from = proxy.position.length()
    to = altitude
    duration = .85 + angle * .65 + Math.min(.95, Math.abs(Math.log(to / from)) * .2)
    elapsed = 0
    tracking = person
  }
  const hold = () => {
    heldPosition.copy(proxy.position)
    held = true
    duration = 0
    tracking = null
  }
  const selectResident = (point, switching) => {
    const { x, y, z } = projected.copy(point).project(camera)
    const inFrame = Math.abs(x) <= 1 && Math.abs(y) <= 1 && z >= -1 && z <= 1

    if (switching && inFrame) {
      hold()
    } else {
      fly(point, 8, point)
    }
  }
  const overview = () => {
    home = plateau * (Math.max(3.4, 3.2 / camera.aspect) - 1)
    fly(proxy.position, home)
  }
  const move = dt => {
    const active = elapsed < duration
    let altitude = proxy.position.length()
    let lift = 0

    if (active) {
      const t = Math.min(1, (elapsed + dt) / duration)
      const ease = t * t * (3 - 2 * t)

      elapsed += dt
      altitude = from * Math.pow(to / from, ease)
      lift = origin.angleTo(facing) * 105 * Math.sin(Math.PI * ease)
      proxy.position.copy(origin).applyQuaternion(turn.identity().slerp(rotation, ease)).multiplyScalar(altitude + lift)
    } else if (tracking) {
      proxy.position.copy(tracking).setLength(altitude)
    }
    // Flights set the latitude. Pointer and touch gestures can only change longitude.
    const polarAngle = proxy.position.angleTo(north)

    controls.minPolarAngle = polarAngle
    controls.maxPolarAngle = polarAngle
    controls.rotateSpeed = Math.min(.78, (altitude + lift) / 930)
    controls.update(dt)
    direction.copy(proxy.position).normalize()
    const distance = proxy.position.length()
    const close = Math.max(0, Math.min(1, (24 - distance) / 16))
    const base = surface(direction)
    const ground = close > 0 ? groundRadius(direction) : base
    const inside = Math.max(0, 1 - distance / 8)
    const overhead = MathUtils.smoothstep(distance, 38, 115)
    const sideAngle = MathUtils.lerp(66, 54, MathUtils.smoothstep(distance, 8, 38))
    const tilt = MathUtils.degToRad(MathUtils.lerp(34, sideAngle, MathUtils.smoothstep(distance, 2, 8))) * (1 - overhead)

    target.copy(direction).multiplyScalar(MathUtils.lerp(MathUtils.lerp(base, ground, close), size, overhead))
    if (tracking) {
      const progress = duration > 0 ? Math.min(1, elapsed / duration) : 1

      target.lerp(tracking, Math.max(0, (progress - .85) / .15))
    }
    if (active || tracking) {
      // Preserve the horizon through polar crossings during automatic flights.
      transport.setFromUnitVectors(previousDirection, direction)
      tangent.applyQuaternion(transport).projectOnPlane(direction).normalize()
      east.crossVectors(north, direction)
      if (east.lengthSq() > .01) {
        const correction = Math.atan2(tangent.dot(east), tangent.dot(north))
        const limit = dt * 1.5

        tangent.applyAxisAngle(direction, MathUtils.clamp(correction, -limit, limit))
      }
    } else {
      // Rotate the entire view around the world axis without a delayed roll correction.
      const yaw = Math.atan2(direction.x, direction.z) - Math.atan2(previousDirection.x, previousDirection.z)

      tangent.applyAxisAngle(north, yaw).projectOnPlane(direction).normalize()
    }
    previousDirection.copy(direction)
    camera.position.copy(target)
      .addScaledVector(direction, distance * Math.cos(tilt))
      .addScaledVector(tangent, -distance * Math.sin(tilt))
    if (inside > 0) {
      const floor = groundRadius(eye.copy(camera.position).normalize())
      const minimum = Math.max(floor, surface(eye)) + 1.55

      camera.position.setLength(Math.max(minimum, camera.position.length()))
      target.addScaledVector(tangent, inside * 10).addScaledVector(direction, inside * 1.65)
    }
    camera.up.copy(tangent)
    camera.lookAt(target)
    camera.updateMatrixWorld()
    return proxy.position.length()
  }

  const update = dt => {
    if (held && proxy.position.distanceToSquared(heldPosition) < 1e-10) {
      return proxy.position.length()
    }
    held = false
    return move(dt)
  }

  controls.enablePan = false
  controls.minDistance = 1.85
  controls.maxDistance = 2600
  controls.zoomSpeed = 1.65
  controls.addEventListener('start', hold)
  proxy.position.set(-.36, .12, 1).setLength(home)
  return { update, overview, fly, selectResident, controls, proxy }
}
