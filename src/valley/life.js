import { canBuild, contribute, festival } from './development.js'
import { fire, huts, marineSites, sites } from './layout.js'
import { evening, schedule, sleeping } from './schedule.js'

export const DANCE_MOOD = '🕺'
export const rest = { activity: 'Отдыхает у огня', mood: '😊' }
const solo = { activity: 'Греется у костра', mood: '🔥' }
const chores = [
  { x: 2, z: -3, activity: 'Плетёт корзину', mood: '🧺' },
  { x: 6, z: 3, activity: 'Сортирует припасы', mood: '📦' }
]
const leisure = [
  { x: 1, z: 2, activity: 'Играет на свирели', mood: '🎶' },
  { x: 5, z: -2, activity: 'Танцует у костра', mood: '💃' },
  { x: -1, z: 3, activity: 'Любуется звёздами', mood: '✨' }
]

const arrive = person => {
  const { destination, site, id, period, region } = person
  const resting = destination === fire
  const atFire = period === evening && region?.residents.length === 1 ? solo : period ?? rest
  const event = resting && period === null && region ? festival(region.growth) : undefined
  const task = resting ? event ?? atFire : sleeping(period) ? period : destination

  if (period === null && destination === sites[2]) {
    person.deliveries++
  }
  if (period === null && resting && region && region.remote !== true) {
    if (person.carrying || canBuild(region.residents, region.growth) === false) {
      contribute(region)
    }
  }
  person.carrying = false
  person.wait = period ? Infinity : 3 + Math.random() * 6
  person.activity = task.activity
  person.mood = task.mood
  person.angle = Math.atan2(destination.x - person.x, destination.z - person.z)
  person.history.unshift(person.activity)
  person.history.length = Math.min(5, person.history.length)
  if (period === evening) {
    person.wait = 40 + id % 21
    person.destination = resting ? leisure[(id + person.outings++) % leisure.length] : fire
    person.phase = id + Math.random() * 6
  } else if (period === null) {
    const growth = region?.growth

    if (resting) {
      const visit = person.trips++
      const options = growth?.level > 0 ? growth.plan : chores
      const count = growth?.level || chores.length

      if (visit % 2 === 0) {
        const task = options[(id + visit / 2) % count]

        person.destination = task === chores[0] && growth ? growth.chore : task
      } else {
        person.destination = site
      }
    } else {
      person.destination = fire
      person.carrying = Boolean(growth && canBuild(region.residents, growth))
    }
    person.phase = id + Math.random() * 6
  }
}

export const addResident = (people, name, water = false) => {
  const id = people.length
  const tasks = water ? marineSites : sites
  const site = tasks[id % tasks.length]
  const t = Math.random()
  const person = {
    id, name, site, home: huts[id % huts.length], period: undefined, deliveries: 0, destination: site,
    x: fire.x + (site.x - fire.x) * t + Math.random() * 2 - 1,
    z: fire.z + (site.z - fire.z) * t + Math.random() * 2 - 1,
    carrying: false, trips: 0, outings: 0, phase: id, angle: 0, wait: 0, activity: 'Осматривается', mood: '👋', history: ['Прибыл в долину']
  }

  people.push(person)
  return person
}

export const advance = (people, dt, minutes, resumed = false) => {
  const period = schedule(minutes)
  const night = sleeping(period)

  for (const person of people) {
    const { id, home, site, x, z } = person
    const initial = person.period === undefined || resumed

    person.minutes = minutes

    if (initial || person.period !== period) {
      person.carrying = false
      person.period = period
      person.wait = 0
      if (night) {
        person.destination = home
        person.phase = Math.atan2(fire.z - home.z, fire.x - home.x) + (Math.floor(id / huts.length) * 2.4 % 2.8) - 1.4
      } else if (period) {
        person.destination = fire
        person.phase = id * 2.4
      } else {
        person.destination = site
        person.phase = id
      }
    }
    if (person.wait > 0) {
      person.wait = Math.max(0, person.wait - dt)
    } else {
      const { destination, phase } = person
      const nearCenter = destination === fire || destination === sites[2]
      const spread = night ? 1.97 : nearCenter ? 1.6 + id % 7 * .24 : .45 + id % 5 * .27
      const goalX = destination.x + Math.cos(phase) * spread
      const goalZ = destination.z + Math.sin(phase) * spread
      const dx = goalX - x
      const dz = goalZ - z
      const distance = Math.hypot(dx, dz)
      const step = (.65 + id % 9 * .052) * dt

      if ((initial && period) || distance <= step) {
        person.x = goalX
        person.z = goalZ
        arrive(person)
      } else {
        person.angle = Math.atan2(dx, dz)
        person.x += dx * step / distance
        person.z += dz * step / distance
        if (person.carrying) {
          person.activity = 'Несёт материалы к костру'
          person.mood = '📦'
        } else {
          const away = period === evening ? 'Идёт гулять' : 'Идёт на работу'

          person.activity = night ? 'Идёт спать' : destination === fire ? 'Идёт к костру' : away
          person.mood = '👣'
        }
      }
    }
  }
}
