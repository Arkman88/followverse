import { horse } from './horse.js'
import { horseCart } from './horseCart.js'
import { residentTiming } from '../valley/residentTiming.js'
import { boatGeometry } from './boatGeometry.js'
import { boatRig, waterline } from './boatRig.js'
import { travelClock } from './travelClock.js'
import { travelFraction } from './travelFraction.js'
import { night } from '../valley/schedule.js'
import { batch } from '../valley/batch.js'
import { campfire, STONE_COUNT } from '../valley/campfire.js'
import { forestTrail } from './forestTrail.js'
import { BufferGeometry, CylinderGeometry, Float32BufferAttribute, Group, Line, LineDashedMaterial, Mesh, MeshStandardMaterial, Quaternion, SphereGeometry, Vector3 } from 'three'
import { plaza } from '../valley/layout.js'
import { crowd } from '../valley/crowd.js'
import { travelSurface } from './travelSurface.js'

const steps = 256
const hull = boatGeometry()
const timber = new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .9 })

export const tradeRoute = (space, camera, settlements) => {
  const sample = travelSurface(settlements)
  const geometry = new BufferGeometry()
  const vertices = new Float32BufferAttribute(new Float32Array((steps + 1) * 3), 3)
  const line = new Line(geometry, new LineDashedMaterial({ color: 0xffdc78, dashSize: 4, gapSize: 3 }))
  const party = new Group()
  const boat = new Mesh(hull, timber)
  const bivouac = new Group()
  const stones = batch(bivouac, new SphereGeometry(1, 6, 4), STONE_COUNT)
  const logs = batch(bivouac, new CylinderGeometry(1, 1, 1, 6), 10)
  const animateFire = campfire(bivouac, stones.put, logs.put, .55)
  const members = []
  const passenger = new Group()
  const transport = new Group()
  const model = crowd(passenger)
  let rig
  let trot
  let roll
  const up = new Vector3(0, 1, 0)
  const origin = new Vector3()
  const goal = new Vector3()
  const direction = new Vector3()
  const forward = new Vector3()
  let trail
  const inverse = new Quaternion()
  const camp = (point, region) => {
    const { root, details, terrain } = settlements.get(region)
    const x = plaza.x - 1.4

    if (terrain && details) {
      return details.localToWorld(point.set(x, terrain.level(x, plaza.z), plaza.z)).normalize()
    }

    return point.set(x, 0, plaza.z).applyQuaternion(root.quaternion).add(root.position).normalize()
  }
  const intersect = ray => {
    if (party.visible) {
      const [hit] = ray.intersectObjects(party.children.filter(child => child.visible))

      return hit?.distance
    }
  }
  let departure
  const update = (trip, traveler, destination, now, time, oneWay = false, epochProgress = 1) => {
    party.visible = Boolean(traveler && destination)
    transport.visible = false
    line.visible = party.visible
    if (party.visible) {
      const { start } = trip
      const { region, id, name, water } = traveler
      const { progress, asleep, waiting } = travelClock(trip, now)
      const fraction = travelFraction(progress, oneWay)
      const returning = oneWay === false && progress >= .5
      const resting = fraction === 1
      const equipped = epochProgress >= residentTiming(id)
      const moving = asleep === false && waiting === false && resting === false
      let ground

      if (departure !== start || members[0]?.id !== id) {
        departure = start
        trail = forestTrail(space, camp(origin, region), camp(goal, destination))
        members[0] = { id, name, water, x: 0, z: 0, shiftX: 0, shiftZ: 0, carrying: true }
        for (let i = 0; i <= steps; i++) {
          trail(direction, i / steps)
          direction.multiplyScalar(sample(direction).radius + 1.2)
          vertices.setXYZ(i, direction.x, direction.y, direction.z)
        }
        vertices.needsUpdate = true
        geometry.computeBoundingSphere()
        line.computeLineDistances()
      }
      trail(direction, fraction)
      ground = sample(direction)
      trail(forward, fraction < .999 ? fraction + .001 : fraction - .001)
      party.quaternion.setFromUnitVectors(up, direction)
      forward.applyQuaternion(inverse.copy(party.quaternion).invert())
      members[0].angle = resting ? 0 : Math.atan2(forward.x, forward.z) + (returning !== (fraction >= .999) ? Math.PI : 0)
      transport.visible = ground.water === false && moving && equipped
      passenger.position.y = 0
      passenger.rotation.y = 0
      members[0].mounted = transport.visible && oneWay
      members[0].driving = transport.visible && oneWay === false
      if (transport.visible) {
        const { angle } = members[0]

        trot ??= horse(transport, oneWay === false)
        transport.rotation.y = angle
        passenger.rotation.y = angle
        members[0].angle = 0
        if (oneWay) {
          passenger.position.y = .71 + trot(time)
        } else {
          roll ??= horseCart(transport)
          trot(time)
          roll(time)
          passenger.position.y = .46
        }
      }
      members[0].period = asleep ? night : null
      members[0].wait = asleep || waiting || resting || ground.water || transport.visible ? 1 : 0
      members[0].mood = asleep ? '😴' : waiting ? '🌅' : resting && trip.allied ? '💃' : transport.visible ? '🐎' : ground.water || resting ? '🎁' : '🧺'

      boat.visible = ground.water
      boat.rotation.y = asleep ? 0 : members[0].angle
      members[0].rowingReach = undefined
      if (boat.visible && (equipped || rig)) {
        rig ??= boatRig(boat)
        members[0].rowingReach = rig(time, equipped, moving)
      }
      party.position.copy(direction).multiplyScalar(ground.radius + (boat.visible ? waterline : .04))
      party.scale.setScalar(transport.visible ? 1 : Math.max(1, camera.position.distanceTo(party.position) * .025))
      boat.scale.setScalar(1 / party.scale.x)
      bivouac.visible = asleep && ground.water === false && party.scale.x === 1
      if (bivouac.visible) {
        animateFire(time)
      }
      model.draw(members, time, undefined, epochProgress)
    }
  }

  geometry.setAttribute('position', vertices)
  boat.castShadow = true
  boat.receiveShadow = true
  bivouac.position.x = .95
  party.add(passenger, transport, boat, bivouac)
  party.visible = line.visible = false
  space.add(line, party)
  return { update, intersect, position: party.position, boat, bivouac, transport }
}
