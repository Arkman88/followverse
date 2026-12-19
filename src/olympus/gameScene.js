import { BoxGeometry, CircleGeometry, Float32BufferAttribute, Group, MathUtils, MeshBasicMaterial, OctahedronGeometry } from 'three'

import { olympicCrowd } from './olympicCrowd.js'
import { festival } from './festival.js'
import { laurelGeometry } from './laurelGeometry.js'
import { batch } from '../valley/batch.js'
import { approachSeconds, flightSeconds, openingSeconds, raceStart, releaseSeconds, throwSeconds } from './gameSchedule.js'
import { finishZ, javelinX, laneWidth, podium, podiumZ, startZ, summit, trackX } from './layout.js'

const colors = [0xf84f47, 0x3097ff, 0x20cc8e, 0xffaf21]

export const gameScene = (root, camera, people) => {
  const group = new Group()
  const hall = new MeshBasicMaterial()
  const linen = new MeshBasicMaterial({ vertexColors: true })
  const footprint = new CircleGeometry(1, 16)
  const opacity = new Float32BufferAttribute(new Float32Array(footprint.attributes.position.count * 4).fill(1), 4)
  const shadows = batch(group, footprint, 12, new MeshBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false, opacity: .42
  }))
  const spears = batch(group, new BoxGeometry(), 8, hall)
  const pins = batch(group, new OctahedronGeometry(), 12, hall)
  const wreaths = batch(group, laurelGeometry(), 12, linen)
  const celebration = festival(group, hall)
  let stage
  let actors = []

  const floor = x => {
    if (stage.kind === 'awards') {
      return podium.find(place => Math.abs(place.x - x) < .5).height + .1
    }
    if (stage.kind === 'festival') {
      return .68
    }
    return stage.kind === 'opening' ? .13 : .26
  }
  const crown = (index, x, y, z, angle) => {
    const awarded = stage.kind === 'awards' || stage.kind === 'festival'
    const tint = awarded ? podium[index].metal : 0x89ce48

    wreaths.put(x, y, z, 1, 1, 1, tint, angle)
    if (awarded === false) {
      pins.put(x + Math.sin(angle) * .249, y, z + Math.cos(angle) * .249,
        .049, .042, .034, colors[index % colors.length], angle)
    }
  }
  const athletes = olympicCrowd(group, linen, floor, crown)
  const owner = hit => {
    const { object, instanceId } = hit
    const index = object === wreaths.mesh || object === pins.mesh ? instanceId : athletes.ownerIndex(hit)

    return people[actors[index].id]
  }
  const shoot = (x, y, z, tx, ty, tz) => {
    camera.position.set(x, summit.y + y, z)
    camera.up.set(0, 1, 0)
    camera.lookAt(tx, summit.y + ty, tz)
    camera.updateMatrixWorld()
  }
  const draw = (current, seconds, follow, travelers) => {
    const { athletes: entries, kind } = current
    const count = entries.length
    const zoom = Math.max(1, .95 / camera.aspect)
    const celebrating = kind === 'festival'
    const arena = kind === 'javelin' ? javelinX : trackX
    const running = seconds - raceStart
    const progress = MathUtils.clamp(running / 8, 0, 1)
    const parade = MathUtils.smoothstep(seconds, -approachSeconds, 0)
    const attempt = Math.min(count - 1, Math.floor(seconds / throwSeconds))
    const flight = MathUtils.clamp((seconds % throwSeconds - releaseSeconds) / flightSeconds, 0, 1)
    let leader = startZ

    if (stage !== current) {
      stage = current
      actors = entries.map(({ id }) => ({
        id, name: people[id].name, water: false, shiftX: 0, shiftZ: 0, angle: 0, wait: 1
      }))
    }
    group.visible = true
    celebration.draw(celebrating, seconds)
    shadows.begin(count)
    spears.begin()
    pins.begin(count)
    wreaths.begin(count)
    for (let i = 0; i < count; i++) {
      const actor = actors[i]
      const entry = entries[i]
      const lane = arena + (i - (count - 1) / 2) * laneWidth

      if (kind === 'opening') {
        actor.angle = Math.PI
        actor.x = (i % 3 - 1) * 1.15
        actor.z = 22 - 16.5 * parade + Math.floor(i / 3) * 1.35
        actor.wait = parade < 1 ? 0 : 1
        actor.rowingReach = parade < 1 ? undefined : 2.55 + .35 * Math.sin(seconds * 5 + i)
      } else if (celebrating) {
        const angle = podium[i].x * .24 + .09 * Math.sin(seconds * 3)

        actor.x = Math.sin(angle) * 4
        actor.z = Math.cos(angle) * 4
        actor.angle = angle
        actor.mood = '💃'
      } else if (kind === 'awards') {
        const { x } = podium[i]

        actor.x = x
        actor.z = podiumZ
        actor.mood = '💃'
      } else if (kind === 'javelin') {
        const t = i < attempt ? 1 : i === attempt ? flight : 0
        const distance = entry.javelin / 100
        const angle = Math.atan2(9 * (1 - 2 * t) - .72, distance)
        const y = .98 + 9 * t * (1 - t) - .72 * t
        const z = startZ + distance * t

        actor.x = lane
        actor.z = startZ - .35
        actor.rowingReach = t === 0 ? 2.35 : 1
        spears.put(lane + .16, y - .65 * Math.sin(angle), z - .65 * Math.cos(angle),
          .06, .06, 1.4, colors[i], 0, 0, -angle)
        spears.put(lane + .16, y, z, .1, .1, .17, 0x624331, 0, 0, -angle)
      } else {
        const t = MathUtils.clamp(running * 100 / entry[kind], 0, 1.08)
        const surge = .05 * Math.sin(Math.PI * Math.min(1, t)) * Math.sin(t * 6 + actor.id)
        const fraction = t + surge

        actor.x = lane
        actor.z = startZ + (finishZ - startZ) * fraction
        actor.wait = fraction > 0 && fraction < 1.08 ? 0 : 1
        leader = Math.max(leader, actor.z)
      }
      shadows.put(actor.x + .04, floor(actor.x) + .012, actor.z, .43, .32, 1, 0x321f33, 0, 0, -Math.PI / 2)
      if (travelers) {
        travelers[actor.id].position.set(actor.x, floor(actor.x), actor.z).add(summit)
      }
    }
    shadows.finish()
    spears.finish()
    athletes.draw(actors, seconds * 1.45)
    wreaths.finish()
    pins.finish()
    if (follow) {
      if (kind === 'opening') {
        const pan = MathUtils.smoothstep(seconds, 0, openingSeconds)
        const reveal = MathUtils.smoothstep(seconds, -4, 0)
        const front = actors[0].z

        shoot((pan - .5) * 3, (6 + reveal * 3) * zoom, front + 10 + reveal * 9 + (zoom - 1) * 5,
          0, 1 + reveal * 2.6, front + 1 - reveal * 4)
      } else if (kind === 'awards') {
        shoot(0, 6.5 + (zoom - 1) * 9, -2.9, 0, 1.25, podiumZ + .6)
      } else if (kind === 'javelin') {
        const z = startZ + entries[attempt].javelin / 100 * flight

        shoot(javelinX - 6 * zoom, 5 * zoom, z + 2, javelinX, 1.35, z)
      } else if (celebrating) {
        celebration.film(shoot, seconds, zoom, people.length - count)
      } else {
        shoot(trackX + 2.2 * (1 - progress), 5.7 * zoom, leader + 5, trackX, .56, leader - progress)
      }
    }
  }

  wreaths.mesh.name = 'Laurel wreaths'
  group.visible = false
  root.add(group)
  for (const mesh of group.children) {
    mesh.castShadow = false
    mesh.receiveShadow = false
  }
  for (let i = 1; i < opacity.count; i++) {
    opacity.setW(i, 0)
  }
  footprint.setAttribute('color', opacity)
  return {
    group, draw, athletes, owner,
    targets: [...athletes.targets, wreaths.mesh, pins.mesh],
    get actors() {
      return actors
    }
  }
}
