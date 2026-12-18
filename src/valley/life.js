import { antiquityProgress } from './antiquityProgress.js'
import { projectName } from './projectName.js'
import { tradePhase } from '../trade/tradePhase.js'
import { contribute, festival } from './development.js'
import { plaza, huts, sites } from './layout.js'
import { remember } from './remember.js'
import { personality } from './personality.js'
import { walkMap } from './walkMap.js'
import { walkTo } from './walkTo.js'
import { evening, schedule, sleeping } from './schedule.js'

export const DANCE_MOOD = '🕺'
export const rest = { activity: 'Отдыхает на площади', mood: '😊' }
const solo = { activity: 'Гуляет по площади', mood: '🌙' }
const chores = [
  { x: 2, z: -3, activity: 'Плетёт корзину', mood: '🧺' },
  { x: 6, z: 3, activity: 'Сортирует припасы', mood: '📦' }
]
const leisure = [
  { x: 1, z: 2, activity: 'Играет на свирели', mood: '🎶' },
  { x: 5, z: -2, activity: 'Танцует на площади', mood: '💃' },
  { x: -1, z: 3, activity: 'Любуется звёздами', mood: '✨' }
]

const arrive = (person, now) => {
  const { destination, site, id, period, region } = person
  const resting = destination === plaza
  const atFire = period === evening && region?.residents.length === 1 ? solo : period ?? rest
  const event = resting && period === null && region ? festival(region.growth) : undefined
  const task = resting ? event ?? atFire : sleeping(period) ? period : destination

  if (period === null && destination.buildsHomes) {
    person.deliveries += 2
  }
  if (period === null && resting && person.carrying && region && region.remote !== true) {
    const { level, plan } = region.growth

    contribute(region, person.deliverySite)
    if (region.social && region.growth.level > level) {
      remember(region, [person.id], '@' + person.name + ' завершает строительство · ' + projectName(plan[level], region, antiquityProgress(now ?? Date.now())))
    }
  }
  person.carrying = false
  person.wait = period ? Infinity : 3 + Math.random() * 6
  person.work = task.model ?? task.models?.[0]
  person.activity = task === sites[0] && region?.hasPier === false ? 'Чинит рыболовные сети' : task.activity
  person.mood = task.mood
  person.angle = task === sites[0] && person.water === false
    ? -Math.PI / 2
    : Math.atan2(destination.x - person.x, destination.z - person.z)
  person.history.unshift(person.activity)
  person.history.length = Math.min(5, person.history.length)
  if (period === evening) {
    person.wait = 40 + id % 21
    if (resting) {
      const visit = person.outings++

      person.destination = person.trait.music && visit % 2 === 0 ? leisure[0] : leisure[(id + visit) % leisure.length]
    } else {
      person.destination = plaza
    }
    person.phase = id + Math.random() * 6
  } else if (period === null) {
    const growth = region?.growth

    if (resting) {
      const visit = person.trips++
      const options = growth?.level > 0 ? growth.plan : chores
      const count = growth?.level || chores.length

      if (visit % 2 === 0) {
        const task = options[(id + visit / 2) % count]
        const local = task === chores[0] && growth ? growth.chore : task

        person.destination = region?.learnedCraft && visit % 6 === 4 ? region.learnedCraft : local
      } else {
        const workplace = growth?.level > 0 ? growth.plan.findLast(({ model }, index) => index < count && site.models.includes(model)) : undefined

        person.destination = workplace ?? site
      }
    } else {
      person.destination = plaza
      person.carrying = Boolean(growth)
      person.deliverySite = site
    }
    person.phase = id + Math.random() * 6
  }
}

export const addResident = (people, name, water = false, site = sites[people.length % sites.length]) => {
  const id = people.length
  const t = Math.random()
  const person = {
    shiftX: 0, shiftZ: 0, trait: personality(name), contacts: new Map(), pendingGifts: new Set(), encounter: null, availableAt: 0,
    id, name, site, professionRevision: 0, water, path: [], home: huts[id % huts.length], period: undefined, deliveries: 0, destination: site,
    x: plaza.x + (site.x - plaza.x) * t + Math.random() * 2 - 1,
    z: plaza.z + (site.z - plaza.z) * t + Math.random() * 2 - 1,
    carrying: false, trips: 0, outings: 0, phase: id, angle: 0, wait: 0, activity: 'Осматривается', mood: '👋', history: ['Прибыл в долину']
  }

  people.push(person)
  return person
}

export const advance = (people, dt, minutes, resumed = false, trip, now) => {
  const period = schedule(minutes)
  const night = sleeping(period)
  const map = people.length > 0 ? walkMap(people, people[0].region, people[0].water) : null

  for (const person of people) {
    const phase = trip && (person.id === trip.host || person.id === trip.id) ? tradePhase(trip, now) : null
    const host = trip && person.id === trip.host && phase === 'Обмен на площади' && night === false
    const camping = phase === 'Ночёвка'
    const waiting = phase === 'Ждёт рассвета на маршруте'

    if (trip && (person.id === trip.id || host)) {
      person.encounter = null
      person.minutes = minutes
      person.x = plaza.x - 1.4
      person.z = host ? plaza.z + .84 : plaza.z
      person.angle = Math.PI
      person.wait = host || camping || waiting ? 1 : 0
      person.carrying = false
      person.work = undefined
      if (host) {
        person.activity = trip.allied ? 'Празднует встречу союзников' : 'Встречает гостя на площади'
        person.mood = trip.allied ? '💃' : '🎁'
      } else {
        person.activity = camping ? 'Спит в пути' : waiting ? phase : 'В пути'
        person.mood = camping ? '😴' : waiting ? '🌅' : '🧺'
      }
      person.period = undefined
    } else {
      advanceResident(person, map, dt, minutes, resumed, period, night, now)
    }
  }
}

const advanceResident = (person, map, dt, minutes, resumed, period, night, now) => {
  const { id, home, site } = person
  const initial = person.period === undefined || resumed

  person.minutes = minutes
  if (person.map !== map) {
    map.settle(person)
    person.map = map
  }

  if (initial || person.period !== period) {
    person.encounter = null
    person.carrying = false
    person.work = undefined
    person.target = null
    person.period = period
    person.wait = 0
    if (night) {
      person.destination = home
      person.phase = Math.PI / 2 - home.yaw + (Math.floor(id / huts.length) % 5 - 2) * .15
    } else if (period) {
      person.destination = plaza
      person.phase = id * 2.4
    } else {
      person.destination = site
      person.phase = id
    }
  }
  if (person.encounter) {
    person.encounter.remaining -= dt
    if (person.encounter.remaining <= 0) {
      person.angle = person.encounter.angle
      person.encounter = null
    }
  } else if (person.wait > 0) {
    person.wait = Math.max(0, person.wait - dt)
  } else {
    const { destination } = person
    const step = (.65 + id % 9 * .052) * dt

    if (walkTo(person, map, step, night, initial && period)) {
      arrive(person, now)
    } else {
      if (person.carrying) {
        person.activity = 'Несёт материалы на площадь'
        person.mood = '📦'
      } else {
        const away = period === evening ? 'Идёт гулять' : 'Идёт на работу'

        person.activity = night ? 'Идёт спать' : destination === plaza ? 'Идёт на площадь' : away
        person.mood = '👣'
      }
    }
  }
}
