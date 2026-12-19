import { Group, IcosahedronGeometry, MathUtils, Matrix4, MeshBasicMaterial, Vector3 } from 'three'

import { boatGeometry } from '../trade/boatGeometry.js'
import { batch } from '../valley/batch.js'
import { awardAudience } from './awardAudience.js'
import { festivalDance, fieldDancers } from './festivalDance.js'
import { journeySeconds } from './gameSchedule.js'
import { podiumZ, summit } from './layout.js'
import { olympicCrowd } from './olympicCrowd.js'
import { stands } from './stands.js'
import { ascending, firstArrival, procession, sailing, seated } from './procession.js'

export const delegation = (root, camera, people) => {
  const group = new Group()
  const frame = new Matrix4()
  const linen = new MeshBasicMaterial({ vertexColors: true })
  const figures = olympicCrowd(group, linen, undefined, undefined, frame)
  const boats = batch(group, boatGeometry(), 1, linen, frame)
  const markers = batch(group, new IcosahedronGeometry(1), 1, new MeshBasicMaterial())
  const offset = new Vector3()
  const previousEye = new Vector3()
  const travelers = []
  const actors = []
  const competing = new Set()
  const passengers = []
  const distant = []
  let lastStage
  let elapsed = 0
  let next = 0
  let following = false

  const build = () => {
    travelers.length = 0
    for (const person of people) {
      const { id, name } = person
      const actor = { id, name, water: false, x: 0, z: 0, shiftX: 0, shiftZ: 0, angle: 0, frame: new Matrix4() }

      travelers.push({ ...procession(person, people.length), actor })
    }
  }
  const draw = (seconds, stage, active, followCamera = false, participants, motion = seconds) => {
    const arrived = seconds >= journeySeconds
    const celebrating = stage?.kind === 'festival'
    const awarding = stage?.kind === 'awards'
    const throwing = stage?.kind === 'javelin'
    const festivalTime = celebrating ? seconds - journeySeconds - stage.from : 0
    const guests = people.length - (stage?.athletes.length ?? 0)
    const scale = people.length <= stands.length ? 1 : people.length > 600 ? .43 : .68
    const eye = followCamera && following ? previousEye : camera.position
    const changed = lastStage !== stage || travelers.length !== people.length || following !== followCamera || group.visible !== active
    let audience = 0

    group.visible = active
    if (active && (changed || seconds >= next || seconds < elapsed)) {
      following = followCamera
      if (travelers.length !== people.length || seconds < elapsed) {
        build()
      }
      if (changed) {
        competing.clear()
        for (const { id } of stage?.athletes ?? []) {
          competing.add(id)
        }
        lastStage = stage
      }
      elapsed = seconds
      next = arrived && celebrating === false && awarding === false ? seconds + .12 : seconds
      actors.length = 0
      passengers.length = 0
      distant.length = 0
      markers.begin(people.length)
      boats.begin(people.length)
      for (let id = 0; id < travelers.length; id++) {
        const member = travelers[id]
        const { position, up, forward, right, actor } = member
        const status = member.update(seconds, eye)
        const dancing = celebrating && audience < fieldDancers
        const place = awarding ? awardAudience[audience] : undefined
        const sitting = status === seated && dancing === false && place === undefined
        const boat = status === sailing
        const distance = eye.distanceTo(position)
        const performing = competing.has(id)
        const role = performing || participants?.has(id) ? 'Участник' : 'Зритель'
        const activity = performing ? stage.title : celebrating ? 'Празднует на Олимпе' : place ? 'У олимпийского огня' : status

        member.competing = performing
        member.status = role + ' · ' + activity
        member.ascending = status === ascending
        member.labelHeight = sitting && performing === false ? .85 * scale : 1.08
        if (performing === false) {
          if (dancing) {
            festivalDance(member, audience, Math.min(guests, fieldDancers), festivalTime)
          } else if (place) {
            position.copy(place).add(summit)
            forward.set(-place.x, 0, podiumZ - place.z).normalize()
            right.crossVectors(up, forward)
          } else if (throwing) {
            position.x = -position.x
            forward.x = -forward.x
            right.crossVectors(up, forward)
          }
          audience++
          offset.subVectors(position, summit)
          if (distance > 130 && arrived === false && (followCamera === false || id > 0)) {
            const r = Math.min(3, distance * .0028)

            member.labelHeight = 2 * r
            offset.addScaledVector(up, r)
            markers.put(offset.x, offset.y, offset.z, r, r, r, 0xffdb68)
            distant.push(people[id])
          } else {
            actor.frame.makeBasis(right, up, forward).setPosition(offset)
            actor.seated = sitting
            actor.wait = sitting || boat || place || dancing ? 1 : 0
            actor.mood = dancing ? '💃' : undefined
            actor.rowingReach = place || (sitting && celebrating) ? 2.45 + .42 * Math.sin(motion * 6 + id)
              : sitting || boat ? 1.12 + .28 * Math.sin(motion * 4 + id) : undefined
            if (sitting) {
              actor.frame.scale(offset.setScalar(scale))
            }
            if (boat) {
              frame.copy(actor.frame)
              boats.put(0, 0, 0, 1, 1, 1, 0xffffff)
              passengers.push(people[id])
            }
            actors.push(actor)
          }
        }
      }
      markers.finish()
      boats.finish()
      figures.draw(actors, motion)
    }
  }

  const follow = () => {
    const { position, up, forward, right } = travelers[0]
    const zoom = Math.max(1, .75 / camera.aspect)
    const blend = MathUtils.smoothstep(elapsed, firstArrival - 14, firstArrival - 1)
    const pan = MathUtils.smoothstep(elapsed, firstArrival - 5, journeySeconds)

    // Keep one continuous shot as the rest of the procession reaches the gate.
    camera.position.copy(position).addScaledVector(up, 5 * zoom)
      .addScaledVector(right, -6 * zoom).addScaledVector(forward, 4)
      .lerp(offset.set(-16 + pan * 20, summit.y + 12 * zoom, 41 + zoom * 5), blend)
    previousEye.copy(camera.position)
    camera.up.copy(up)
    offset.set(-7 + pan * 7, summit.y - 3 + pan * 4, 30 - pan * 17).lerp(position, 1 - blend)
    camera.lookAt(offset)
    camera.updateMatrixWorld()
  }
  const owner = hit => {
    const { object, instanceId } = hit

    if (object === markers.mesh || object === boats.mesh) {
      return object === markers.mesh ? distant[instanceId] : passengers[instanceId]
    }
    return people[actors[figures.ownerIndex(hit)].id]
  }

  group.visible = false
  for (const mesh of group.children) {
    mesh.castShadow = false
    mesh.receiveShadow = false
  }
  root.add(group)
  return { draw, travelers, group, follow, owner }
}
