import { MathUtils, PerspectiveCamera, Quaternion, Vector3 } from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'

import { summitView } from '../olympus/summitView.js'
import { groundRadius } from './biomes.js'
import { globeScale, plateau, size, surface } from './regions.js'

export const orbit = (camera, canvas) => {
  const proxy = new PerspectiveCamera()
  const controls = Object.assign(new OrbitControls(proxy, canvas), {
    enablePan: false, minDistance: 1.85, maxDistance: 2600 * globeScale, zoomSpeed: 1.65
  })
  const olympus = summitView(camera, proxy, controls)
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
  const initialDirection = new Vector3(-.36, .12, 1).normalize()
  const homePolar = initialDirection.angleTo(north)
  const overviewPoint = new Vector3()
  let elapsed = 0
  let duration = 0
  let from = 0
  let to = 0
  let tracking = null
  let arrival = null
  let approach = null
  let held = false
  let home = 480 * globeScale

  const fly = (point, altitude, person = null, onArrival = null, entrance = null) => {
    let angle = 0

    olympus.release()
    angle = proxy.position.angleTo(point)

    held = false
    origin.copy(proxy.position).normalize()
    facing.copy(point).normalize()
    rotation.setFromUnitVectors(origin, facing)
    from = proxy.position.length()
    to = altitude
    duration = .85 + angle * .65 + Math.min(.95, Math.abs(Math.log(to / from)) * .2)
    elapsed = 0
    tracking = person
    arrival = onArrival
    approach = entrance
  }
  const visitOlympus = () => {
    fly(olympus.staging, 185, null, olympus.begin)
  }
  const hold = () => {
    heldPosition.copy(proxy.position)
    arrival = null
    approach = null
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
  const resize = aspect => {
    const flying = elapsed < duration
    const returning = flying && to === home
    const atHome = Math.abs(proxy.position.length() - home) < 1e-6

    camera.aspect = aspect
    camera.updateProjectionMatrix()
    home = Math.min(controls.maxDistance, plateau * (Math.max(3.4, 3.2 / aspect) - 1))
    if (returning) {
      to = home
    } else if (flying === false && atHome) {
      proxy.position.setLength(home)
    }
  }
  const overview = () => {
    const { x, z } = proxy.position

    overviewPoint.setFromSphericalCoords(1, homePolar, Math.atan2(x, z))
    fly(overviewPoint, home)
  }
  const move = dt => {
    const active = elapsed < duration || approach !== null
    let altitude = proxy.position.length()
    let lift = 0

    if (active) {
      const t = Math.min(1, (elapsed + dt) / duration)
      const ease = t * t * (3 - 2 * t)
      const destination = approach?.distance ?? to

      elapsed += dt
      altitude = from * Math.pow(destination / from, ease)
      lift = origin.angleTo(facing) * 105 * globeScale * Math.sin(Math.PI * ease)
      proxy.position.copy(origin).applyQuaternion(turn.identity().slerp(rotation, ease)).multiplyScalar(altitude + lift)
    } else if (tracking) {
      proxy.position.copy(tracking).setLength(altitude)
    }
    // Keep the full polar range until the last part of the zoom back to the globe.
    const manual = active === false && tracking === null
    const alignment = manual ? MathUtils.smoothstep(altitude / home, .65, 1) : 0
    const polar = proxy.position.angleTo(north)
    const step = dt * 2.5
    const turnScale = MathUtils.lerp(globeScale, 1, MathUtils.smoothstep(altitude, 38, 240))

    controls.minPolarAngle = Math.min(homePolar * alignment, polar + step)
    controls.maxPolarAngle = Math.max(MathUtils.lerp(Math.PI, homePolar, alignment), polar - step)
    controls.rotateSpeed = Math.min(.78, (altitude + lift) / (930 * turnScale))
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
    if (manual) {
      // Apply yaw first so even a large horizontal drag follows the same parallel.
      const yaw = Math.atan2(direction.x, direction.z) - Math.atan2(previousDirection.x, previousDirection.z)

      previousDirection.applyAxisAngle(north, yaw)
      tangent.applyAxisAngle(north, yaw)
    }
    transport.setFromUnitVectors(previousDirection, direction)
    tangent.applyQuaternion(transport).projectOnPlane(direction).normalize()
    if (active || tracking || alignment > 0) {
      east.crossVectors(north, direction)
      if (east.lengthSq() > .01) {
        const correction = Math.atan2(tangent.dot(east), tangent.dot(north))
        const limit = dt * 1.5

        tangent.applyAxisAngle(direction, MathUtils.clamp(correction, -limit, limit))
      }
    }
    previousDirection.copy(direction)
    camera.position.copy(target)
      .addScaledVector(direction, distance * Math.cos(tilt))
      .addScaledVector(tangent, -distance * Math.sin(tilt))
    if (inside > 0) {
      const floor = groundRadius(eye.copy(camera.position).normalize())
      const minimum = Math.max(floor, surface(eye)) + 1.55

      camera.position.setLength(Math.max(minimum, camera.position.length()))
      if (arrival === null) {
        target.addScaledVector(tangent, inside * 10).addScaledVector(direction, inside * 1.65)
      }
    }
    camera.up.copy(tangent)
    if (approach) {
      const progress = MathUtils.smoothstep(elapsed, duration * .84, duration)
      const entry = MathUtils.smoothstep(elapsed, duration, duration + approach.seconds)

      camera.position.lerp(eye.copy(tracking).addScaledVector(approach.outward,
        MathUtils.lerp(approach.distance, to, entry)), progress)
      camera.up.lerp(facing, progress).normalize()
      target.lerp(tracking, progress)
    }
    if (arrival === olympus.begin) {
      target.lerp(olympus.stairs, MathUtils.smoothstep(elapsed / duration, .24, .88))
    }
    camera.lookAt(target)
    olympus.blendExit(dt)
    camera.updateMatrixWorld()
    if (arrival && elapsed >= duration + (approach?.seconds ?? 0)) {
      const complete = arrival

      hold()
      complete()
    }
    return proxy.position.length()
  }

  const update = dt => {
    if (olympus.active) {
      return olympus.update(dt)
    }
    if (held && proxy.position.distanceToSquared(heldPosition) < 1e-10) {
      return proxy.position.length()
    }
    held = false
    return move(dt)
  }

  controls.addEventListener('start', hold)
  proxy.position.copy(initialDirection).multiplyScalar(home)
  return { update, resize, overview, fly, hold, selectResident, controls, proxy, olympus, visitOlympus }
}
