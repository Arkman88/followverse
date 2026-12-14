import { PCFSoftShadowMap, PerspectiveCamera, Raycaster, Scene, Vector2, Vector3, WebGLRenderer } from 'three'

import { cityPicker } from './app/cityPicker.js'
import { pickTarget } from './app/pickTarget.js'
import { people, place, saveDevelopment, settle } from './app/population.js'
import { requestWorld, shared, snapshot } from './app/sharedWorld.js'
import { createValley } from './app/valley.js'
import { capacity } from './valley/crowd.js'
import { describeGrowth } from './valley/development.js'
import { advance } from './valley/life.js'
import { biomeName } from './world/biomes.js'
import { planet, prepareSettlement } from './world/planet.js'
import { clockText, localMinutes } from './world/solarClock.js'
import { solarSystem } from './world/solarSystem.js'
import { orbit } from './world/orbit.js'
import { environment } from './world/environment.js'
import { directionOf, plateau, regions } from './world/regions.js'

const canvas = document.querySelector('canvas')
const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true })
const camera = new PerspectiveCamera(43, 1, .08, 7000)
const navigation = orbit(camera, canvas)
const space = new Scene()
const updateSun = solarSystem(space)
const pointer = new Vector2()
const start = new Vector2()
const ray = new Raycaster()
const settlements = regions.map(createValley)
const sky = environment(space)
const focusPoint = new Vector3()
const target = new Vector3()
const label = document.querySelector('output')
const card = document.querySelector('article')
const title = document.querySelector('h1')
const growthLabel = document.querySelector('#growth')
const count = document.querySelector('b')
const input = document.querySelector('#nickname')
const city = document.querySelector('#city')
const names = document.querySelector('datalist')
const film = document.querySelector('#film')
const world = document.querySelector('#world')
const admin = document.querySelector('#admin')
const submit = document.querySelector('#submit')
const hint = document.querySelector('#hint')
const info = document.querySelector('p')
const historyList = document.querySelector('section')
const form = document.querySelector('form')
const picker = cityPicker(city, document.querySelector('#cities'), hint)
let dragged = false
let selected = null
let initialized = false
let managing = false
let previous = performance.now()
let time = 0
let refreshAt = 0
let nextSave = 0
let nextStatus = 0
const clearSelection = () => {
  selected = null
  card.hidden = true
  label.hidden = true
}
const overview = () => {
  clearSelection()
  navigation.overview()
  hint.textContent = 'Выберите золотую метку поселения или жителя'
}
const resize = () => {
  const { clientWidth, clientHeight } = canvas

  camera.aspect = clientWidth / clientHeight
  camera.updateProjectionMatrix()
  renderer.setSize(clientWidth, clientHeight, false)
  if (initialized === false) {
    navigation.proxy.position.setLength(Math.max(455, 590 / camera.aspect - plateau))
    initialized = true
  }
}
const locate = (point, { region, x, z }, height) => {
  const { root } = settlements[regions.indexOf(region)]

  return point.set(x, height, z).applyQuaternion(root.quaternion).add(root.position)
}
const selectResident = person => {
  const { region: { name, water, axis }, city } = person
  const place = water ? 'Плавучее поселение' : 'Деревня'
  const coordinates = city ? ' · ≈ ' + city.ancient[1].toFixed(1) + '°, ' + city.ancient[0].toFixed(1) + '°' : ''
  const grouped = city && axis.angleTo(directionOf(city.ancient)) > .001

  navigation.selectResident(locate(focusPoint, person, .48), selected?.region === person.region)
  selected = person
  refreshAt = 0
  card.hidden = false
  document.querySelector('strong').textContent = '@' + person.name + ' · ' + person.site.role
  document.querySelector('#origin').textContent = (city?.label ?? name) + coordinates + ' · ' + place + (grouped ? ' в соседнем районе' : '')
  hint.textContent = name
}
const track = () => {
  const { name, mood, activity, history } = selected

  locate(target, selected, 1.23).project(camera)
  label.hidden = camera.position.distanceTo(focusPoint) > 35
  label.style.left = (target.x + 1) * 50 + '%'
  label.style.top = (1 - target.y) * 50 + '%'
  if (time >= refreshAt) {
    label.textContent = mood + ' @' + name
    info.textContent = clockText(selected.minutes) + ' · ' + mood + ' ' + activity
    historyList.textContent = history.join(' ← ')
    refreshAt = time + .25
  }
}
const register = ({ name }) => {
  const option = document.createElement('option')

  option.value = '@' + name
  names.append(option)
  count.textContent = people.length
}
const toggleFilm = () => {
  const active = document.body.classList.toggle('film')

  film.textContent = active ? 'Выйти' : '9∶16'
}

space.add(planet, ...settlements.map(({ root }) => root))
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = PCFSoftShadowMap
canvas.addEventListener('wheel', clearSelection)
resize()
new ResizeObserver(resize).observe(canvas)
people.forEach(register)
hint.textContent = 'Выберите золотую метку или найдите @' + people[0].name
film.onclick = toggleFilm
window.addEventListener('pagehide', saveDevelopment)
world.onclick = overview
document.querySelector('#close').onclick = overview
if (location.pathname === '/admin' || location.pathname === '/admin/') {
  admin.hidden = false
  admin.onclick = () => {
    managing = !managing
    city.hidden = !managing
    city.value = ''
    admin.textContent = managing ? 'К поиску' : 'Управление'
    submit.textContent = managing ? 'Заселить' : 'Найти'
    input.placeholder = managing ? '@ник подписчика' : 'Найти себя по @нику'
    hint.textContent = managing ? shared ? 'Ник и выбранный город будут видны всем' : 'Новые жители сохраняются в этом браузере' : 'Выберите жителя на карте или по нику'
    input.value = ''
    if (managing) {
      picker.open()
    }
  }
}
window.onkeydown = ({ key }) => {
  if (key === 'Escape') {
    if (document.body.classList.contains('film')) {
      toggleFilm()
    } else {
      overview()
    }
  }
}
canvas.onpointerdown = ({ clientX, clientY, isPrimary }) => {
  dragged = isPrimary === false
  start.set(clientX, clientY)
}
canvas.onpointermove = ({ clientX, clientY, buttons }) => {
  if (buttons > 0 && pointer.set(clientX, clientY).distanceToSquared(start) >= 25) {
    dragged = true
    clearSelection()
  }
}
canvas.onclick = ({ clientX, clientY }) => {
  const { left, top, width, height } = canvas.getBoundingClientRect()

  if (dragged === false && pointer.set(clientX, clientY).distanceToSquared(start) < 25) {
    pointer.set((clientX - left) * 2 / width - 1, 1 - (clientY - top) * 2 / height)
    ray.setFromCamera(pointer, camera)
    const hit = pickTarget(ray, settlements)

    if (hit?.resident) {
      selectResident(hit.resident)
    } else if (hit?.settlement) {
      const { settlement: { root, name, residents } } = hit

      clearSelection()
      navigation.fly(root.position, 38)
      hint.textContent = name + ' · Жителей: ' + residents.length
    }
  }
}
const showArrival = person => {
  if (regions.length > settlements.length) {
    const settlement = createValley(person.region)

    prepareSettlement(person.region.axis)
    sky.clearTrees(person.region.axis)
    settlements.push(settlement)
    space.add(settlement.root)
  }
  register(person)
}

const applyGrowth = ({ growth }) => {
  for (const [index, region] of regions.entries()) {
    region.remote = true
    Object.assign(region.growth, growth[index])
  }
}

const synchronize = async record => {
  const offset = people.length
  const result = await requestWorld(offset, record)

  for (const entry of result.records.slice(people.length - offset)) {
    showArrival(place(entry))
  }
  if (people.length === result.total) {
    applyGrowth(result)
  }
}

const poll = async () => {
  try {
    await synchronize()
  } catch {
    hint.textContent = 'Нет связи с миром. Повторяем подключение…'
  } finally {
    setTimeout(poll, 10000)
  }
}

if (shared) {
  applyGrowth(snapshot)
  setTimeout(poll, 10000)
}

form.onsubmit = async event => {
  const name = input.value.replace(/^@/, '')
  const existing = people.find(person => person.name.toLowerCase() === name.toLowerCase())

  event.preventDefault()
  if (existing) {
    selectResident(existing)
    if (managing) {
      hint.textContent = 'Этот ник уже заселён. Место жительства сохранено.'
    }
  } else if (managing && people.length < capacity) {
    const origin = picker.read()
    let person

    if (origin === undefined) {
      city.focus()
      return
    }
    if (shared) {
      const publicInfo = '@' + name + (origin ? ' · ' + origin.label : '')

      if (window.confirm('Опубликовать в общем мире ' + publicInfo + '? Данные будут видны всем.') === false) {
        return
      }
      submit.disabled = true
      try {
        await synchronize({ name, cityId: origin?.id })
        person = people.find(resident => resident.name === name)
      } catch (error) {
        hint.textContent = error.message
        return
      } finally {
        submit.disabled = false
      }
    } else {
      person = settle(name, origin)
      showArrival(person)
    }

    city.value = ''

    selectResident(person)
    input.value = ''
    hint.textContent = '@' + name + ' · ' + person.region.name + ' · Жителей: ' + person.region.residents.length
  } else {
    hint.textContent = managing ? 'Достигнут лимит жителей' : 'Такого жителя пока нет'
  }
}
const renderWorld = (altitude, timestampMs) => {
  let closest = 65
  let local = null
  let regionName = altitude < 70 ? biomeName(target.copy(camera.position).normalize()) : 'Земля'

  updateSun(altitude, time, camera.position, timestampMs)
  sky.update(altitude, time, camera.position)
  for (let index = 0; index < settlements.length; index++) {
    const settlement = settlements[index]
    const distance = settlement.root.position.distanceTo(camera.position)

    settlement.update(camera.position, time)
    if (distance < closest) {
      local = regions[index]
      closest = distance
      regionName = settlement.name
    }
  }
  if (time >= nextStatus || title.textContent !== regionName) {
    const status = local ? describeGrowth(local) : ''

    nextStatus = time + .5
    if (growthLabel.textContent !== status) {
      growthLabel.textContent = status
    }
  }
  if (title.textContent !== regionName) {
    title.textContent = regionName
  }
  renderer.render(space, camera)
}

renderer.setAnimationLoop(now => {
  const timestampMs = Date.now()
  const elapsed = (now - previous) / 1000
  const dt = Math.min(.1, elapsed)

  previous = now
  time += dt
  for (const { residents, axis } of regions) {
    advance(residents, dt, localMinutes(axis, timestampMs), elapsed > 30)
  }
  if (time >= nextSave) {
    saveDevelopment()
    nextSave = time + 5
  }
  if (selected) {
    locate(focusPoint, selected, .48)
  }
  renderWorld(navigation.update(dt), timestampMs)
  if (selected) {
    track()
  }
})
