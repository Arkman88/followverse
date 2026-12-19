import { games } from './olympus/games.js'
import { olympus } from './olympus/olympus.js'
import { colosseum } from './valley/colosseum.js'
import { COLOSSEUM_BLOCKS, colosseumProgress } from './valley/colosseumProgress.js'
import { setupSelfie } from './app/setupSelfie.js'
import { visibleSettlement } from './world/visibleSettlement.js'
import { settleUnassigned } from './relocation/settleUnassigned.js'
import { epochClock } from './app/epochClock.js'
import { professionSummary } from './app/professionSummary.js'
import { assignProfession } from './valley/assignProfession.js'
import { setupProfession } from './app/setupProfession.js'
import { cityCoordinates } from './geography/cityCoordinates.js'
import { learnCrafts } from './trade/learnCrafts.js'
import { tradeJournal } from './trade/tradeJournal.js'
import { tradeRoute } from './trade/tradeRoute.js'
import { advanceTrade } from './trade/advanceTrade.js'
import { PCFSoftShadowMap, PerspectiveCamera, Raycaster, Scene, Vector2, Vector3, WebGLRenderer } from 'three'

import { moveRoutes } from './relocation/moveRoutes.js'
import { matchResidents } from './app/matchResidents.js'
import { setupNicknameSearch } from './app/setupNicknameSearch.js'
import { setupCityEditor } from './app/setupCityEditor.js'
import { describeSocial } from './app/describeSocial.js'
import { applyRemoteSocial } from './app/applyRemoteSocial.js'
import { cityPicker } from './app/cityPicker.js'
import { residentLabels } from './app/residentLabels.js'
import { settlementLabels } from './app/settlementLabels.js'
import { setupImport } from './app/setupImport.js'
import { pickTarget } from './app/pickTarget.js'
import { moves, people, replay, saveDevelopment, saveLocalMoves, settle, updateLocalConstruction } from './app/population.js'
import { requestWorld, shared, snapshot } from './app/sharedWorld.js'
import { createValley } from './app/valley.js'
import { cityName } from './geography/cityName.js'
import { plaza } from './valley/layout.js'
import { capacity } from './valley/crowd.js'
import { projectName } from './valley/projectName.js'
import { describeGrowth } from './valley/development.js'
import { DANCE_STEP_SECONDS, describeDance, spreadDance } from './valley/fireDance.js'
import { advanceSettlement } from './app/advanceSettlement.js'
import { frameClock } from './app/frameClock.js'
import { vegetation } from './world/vegetation.js'
import { planet } from './world/planet.js'
import { clockText } from './world/solarClock.js'
import { solarSystem } from './world/solarSystem.js'
import { caveFootprints } from './cave/caveFootprints.js'
import { caveEntrance } from './cave/caveEntrance.js'
import { caveWall } from './cave/caveWall.js'
import { orbit } from './world/orbit.js'
import { environment } from './world/environment.js'
import { directionOf, globeScale, regions } from './world/regions.js'

const canvas = document.querySelector('canvas')
const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true })
const camera = new PerspectiveCamera(43, 1, .08, 7000 * globeScale)
const navigation = orbit(camera, canvas)
const space = new Scene()
const island = olympus()
const olympusButton = document.querySelector('#olympus')
const monument = colosseum(space)
const monumentButton = document.querySelector('#colosseum')
const monumentBar = monumentButton.querySelector('progress')
const monumentStage = monumentButton.querySelector('small')
const monumentPercent = monumentButton.querySelector('strong')
const updateSun = solarSystem(space)
const pointer = new Vector2()
const start = new Vector2()
const ray = new Raycaster()
const settlements = new Map()
const sky = environment(space)
const focusPoint = new Vector3()
const target = new Vector3()
const nicknames = residentLabels(document.querySelector('#resident-labels'), camera)
const card = document.querySelector('article')
const editCity = document.querySelector('#edit-city')
const title = document.querySelector('h1')
const showMastery = professionSummary(document.querySelector('#profession-rank'), document.querySelector('#city-professions'))
const growthLabel = document.querySelector('#growth')
const stageCount = document.querySelector('#stages')
const progressTitle = document.querySelector('#progress-title')
const residents = document.querySelector('#residents')
const epochBar = document.querySelector('.epoch-progress progress')
const input = document.querySelector('#nickname')
const city = document.querySelector('#city')
const world = document.querySelector('#world')
const admin = document.querySelector('#admin')
const openImport = document.querySelector('#open-import')
const submit = document.querySelector('#submit')
const hint = document.querySelector('#hint')
const info = document.querySelector('p')
const profile = document.querySelector('#profile')
const memories = document.querySelector('#memories')
const historyList = document.querySelector('article section')
const form = document.querySelector('form')
const picker = cityPicker(city, document.querySelector('#cities'), hint)
const tradeKey = 'newearth.trade.v1'
const epoch = document.querySelector('#epoch')
const epochGoal = document.querySelector('#epoch-goal')
const epochEvent = document.querySelector('#epoch-event')
const clock = epochClock()
let epochProgress = clock.update(Date.now())
const olympics = games({ root: island.root, camera, navigation, people, regions, clock, olympusButton })
const route = tradeRoute(space, camera, settlements)
const resettle = shared ? null : settleUnassigned(people)
const journeys = moveRoutes(space, camera, settlements)
let commerce = shared ? snapshot.trade ?? {} : JSON.parse(localStorage.getItem(tradeKey) ?? '{}')
let traveler
let destination
let nextTrade = 0
let localWrites = shared === false
let dragged = false
let selected = null
let visited = null
let managing = false
const frames = frameClock(performance.now())
let time = 0
let refreshAt = 0
let nextSave = 0
let nextDance = 0
let nextStatus = 0
const showSearchHint = () => {
  hint.textContent = people.length > 0 ? 'Выберите золотую метку или найдите жителя по нику' : 'На Земле пока нет жителей'
}
const clearSelection = () => {
  selected = null
  visited = null
  card.hidden = true
}
const overview = () => {
  clearSelection()
  navigation.overview()
  showSearchHint()
}
const showSettlementHint = ({ name, residents }) => {
  hint.textContent = name + ' · Жителей: ' + residents.length
}
const visitSettlement = ({ region, details, terrain }) => {
  const center = details.localToWorld(focusPoint.set(plaza.x, terrain.level(plaza.x, plaza.z), plaza.z))


  clearSelection()
  visited = region
  navigation.fly(center, Math.max(8, 38 * terrain.scale))
  showSettlementHint(region)
}
const cave = caveEntrance()
const wall = caveWall(people, () => navigation.fly(cave.root.position, 38))
const enterCave = () => {
  wall.prepare()
  clearSelection()
  navigation.fly(cave.target, 1.85, cave.target, wall.open, cave.approach)
}
const labels = settlementLabels(canvas.parentElement, camera, visitSettlement)
const resize = () => {
  const { clientWidth, clientHeight } = canvas

  if (clientWidth > 0 && clientHeight > 0) {
    nicknames.resize(clientWidth, clientHeight)
    labels.resize(clientWidth, clientHeight)
    navigation.resize(clientWidth / clientHeight)
    renderer.setSize(clientWidth, clientHeight, false)
  }
}
const locate = (point, person, height) => {
  const { region, x, z, fromX = x, fromZ = z, shiftX, shiftZ, id } = person
  const { blend = 1 } = region
  const visitor = olympics.away ? olympics.visitor(id) : undefined
  const journey = journeys.routes.get(person)
  const { details, terrain } = settlements.get(region)
  const localX = fromX + (x - fromX) * blend + shiftX
  const localZ = fromZ + (z - fromZ) * blend + shiftZ

  if (visitor) {
    return point.copy(visitor.position).addScaledVector(visitor.up, height)
  }
  if (journey) {
    return point.copy(journey.position)
  }
  if (traveler?.id === id) {
    return point.copy(route.position)
  }
  return details.localToWorld(point.set(localX, terrain.walkHeight(localX, localZ) + height, localZ))
}
const professionBonus = document.querySelector('#profession-bonus')
const showProjects = ({ region, site }) => {
  const projects = region.growth.plan.filter(({ model }) => site.models.includes(model))
    .map(project => projectName(project, region, epochProgress))
  const label = 'Двойной вклад · ' + projects.join(', ')

  if (professionBonus.textContent !== label) {
    professionBonus.textContent = label
  }
}
const describeOrigin = person => {
  const { region, city, cityRevision, move, site, name } = person
  const { axis } = region
  const place = 'Полис'
  const point = city ? cityCoordinates(city) : null
  const coordinates = point ? ' · ≈ ' + point[1].toFixed(1) + '°, ' + point[0].toFixed(1) + '°' : ''
  const origin = city ? cityName(city) : region.name
  const grouped = point && axis.angleTo(directionOf(point)) > .001

  showMastery(person)
  card.querySelector('strong').textContent = '@' + name + ' · ' + site.role
  showProjects(person)
  document.querySelector('#profession').value = site.profession
  document.querySelector('#profession-status').textContent = ''
  editCity.disabled = Boolean(move)
  editCity.textContent = move ? 'В пути' : city ? 'Изменить город' : 'Указать город'
  document.querySelector('#origin').textContent = move ? origin + ' → ' + cityName(move.event.city)
    : cityRevision > 0 ? 'Город — ' + origin + ' · ' + place + ' «' + region.name + '»'
      : origin + coordinates + ' · ' + place + (grouped ? ' в соседнем районе' : '')
}
const showResident = person => {
  visited = null
  selected = person
  refreshAt = 0
  card.hidden = false
  describeOrigin(person)
  hint.textContent = person.region.name
}
const selectResident = person => {
  const switching = olympics.away === false && person.move === undefined && selected?.region === person.region

  navigation.selectResident(locate(focusPoint, person, .48), switching)
  showResident(person)
}
const refreshJournal = tradeJournal(regions, people, selectResident)
const chooseResident = setupNicknameSearch(input, document.querySelector('#names'), people, selectResident)
const track = () => {
  if (time >= refreshAt) {
    const { history, encounter } = selected
    const { mood, activity } = encounter ?? selected
    const social = describeSocial(selected, people)
    const visitor = olympics.visitor(selected.id)

    showMastery(selected)
    showProjects(selected)
    profile.textContent = social.profile
    memories.textContent = social.memories

    if (visitor) {
      info.textContent = visitor.status
    } else if (selected.move) {
      info.textContent = journeys.status(selected)
    } else if (selected === traveler) {
      const activity = route.boat.visible ? 'Спит в лодке' : 'Спит у походного костра'

      info.textContent = selected.mood === '😴' ? '😴 ' + activity
        : selected.mood === '🌅' ? '🌅 ' + selected.activity
        : (route.transport.visible ? 'Едет на повозке · ' : '🧺 ') + commerce.trip.offer + ' ⇄ ' + commerce.trip.payment + ' · ' + destination.name
    } else {
      info.textContent = clockText(selected.minutes) + ' · ' + mood + ' ' + activity
    }
    historyList.textContent = history.join(' ← ')
    refreshAt = time + .25
  }
}
const register = (region, added = false) => {
  if (settlements.has(region) === false) {
    const settlement = createValley(region, epochProgress)

    if (added) {
      sky.clearTrees(region.axis)
    }
    labels.add(settlement)
    settlements.set(region, settlement)
    space.add(settlement.root)
  }
}

const updateEpoch = () => {
  const goal = clock.countdown()

  if (epochProgress === 1) {
    epoch.textContent = 'Античность'
    epochGoal.hidden = true
    epochEvent.hidden = false
    setTimeout(() => {
      epochEvent.hidden = true
    }, 6000)
  } else if (epochGoal.textContent !== goal) {
    epochGoal.textContent = goal
  }
}

const updateColosseum = () => {
  const active = epochProgress === 1 && people.length > 0
  const count = colosseumProgress(regions)

  monumentButton.hidden = active === false
  monument.root.visible = active && camera.position.distanceToSquared(monument.target) < 130 ** 2
  renderer.localClippingEnabled = monument.root.visible
  monument.pit.show(monument.root.visible)
  if (active && (monumentBar.max !== COLOSSEUM_BLOCKS || monumentBar.value !== count)) {
    monumentStage.textContent = monument.update(count)
    monumentBar.max = COLOSSEUM_BLOCKS
    monumentBar.value = count
    monumentPercent.textContent = count === COLOSSEUM_BLOCKS ? 'Готов' : Math.floor(count * 100 / COLOSSEUM_BLOCKS) + '%'
    monumentButton.title = 'К Колизею · ' + count + ' из ' + COLOSSEUM_BLOCKS + ' блоков'
  }
}

const updateDevelopmentBar = local => {
  const { parentElement } = epochBar

  if (local && local.growth.plan.length > 0) {
    const { growth: { level, plan } } = local
    const label = epochProgress === 1 ? 'Этапы полиса' : 'Этапы поселения'

    if (parentElement.hidden || progressTitle.textContent !== label || epochBar.max !== plan.length || epochBar.value !== level) {
      progressTitle.textContent = label
      stageCount.textContent = level + ' / ' + plan.length
      epochBar.max = plan.length
      epochBar.value = level
      parentElement.hidden = false
    }
  } else if (parentElement.hidden === false) {
    parentElement.hidden = true
  }
}

epoch.textContent = epochProgress === 1 ? 'Античность' : 'Каменный век'
epochGoal.hidden = epochProgress === 1
sky.clearTrees(cave.axis)
sky.clearTrees(monument.target.clone().normalize())
monument.pit.cut(planet)
space.add(planet, island.root, cave.root, caveFootprints(cave.root))
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = PCFSoftShadowMap
canvas.addEventListener('wheel', clearSelection)
resize()
new ResizeObserver(resize).observe(canvas)
for (const region of regions) {
  if (region.key && visibleSettlement(region)) {
    register(region)
  }
}
for (const person of moves.active.values()) {
  register(person.region)
  journeys.sync(person)
}
residents.textContent = people.length
showSearchHint()
window.addEventListener('pagehide', saveDevelopment)
world.onclick = overview
olympusButton.onclick = () => {
  clearSelection()
  navigation.visitOlympus()
  hint.textContent = 'Олимп · Северный полюс'
}
monumentButton.onclick = () => {
  clearSelection()
  navigation.fly(monument.target, Math.max(25, 20 / camera.aspect))
  hint.textContent = monumentBar.value === COLOSSEUM_BLOCKS
    ? 'Колизей построен всем миром'
    : monumentBar.value + ' из ' + COLOSSEUM_BLOCKS + ' блоков · каждая доставка в любом городе добавляет один блок'
}
document.querySelector('#close').onclick = () => {
  const region = selected?.region

  navigation.hold()
  clearSelection()
  if (navigation.olympus.active) {
    hint.textContent = 'Олимп · Северный полюс'
  } else if (region && visibleSettlement(region)) {
    visited = region
    showSettlementHint(region)
  }
}
if (location.pathname === '/admin' || location.pathname === '/admin/') {
  document.querySelector('#exchange').hidden = false
  admin.hidden = false
  admin.onclick = () => {
    managing = !managing
    city.hidden = !managing
    openImport.hidden = !managing
    city.value = ''
    admin.textContent = managing ? 'К поиску' : 'Управление'
    submit.textContent = managing ? 'Заселить' : 'Найти'
    input.placeholder = managing ? '@ник подписчика' : 'Найти себя по @нику'
    input.value = ''
    if (managing) {
      hint.textContent = shared ? 'Ник и выбранный город будут видны всем' : 'Новые жители сохраняются в этом браузере'
      picker.open()
    } else {
      showSearchHint()
    }
  }
}
window.onkeydown = ({ key }) => {
  if (key === 'Escape' && document.querySelector('dialog[open]') === null) {
    overview()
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
    const hit = pickTarget(ray, settlements.values(), route, traveler, journeys.routes, olympics.pick(ray))

    if (camera.position.dot(cave.axis) > cave.root.position.length() && ray.intersectObject(cave.root).length) {
      enterCave()
    } else if (hit?.olympic) {
      showResident(hit.resident)
    } else if (hit?.resident) {
      selectResident(hit.resident)
    } else if (hit?.settlement) {
      visitSettlement(hit.settlement)
    }
  }
}
const showArrival = person => {
  const { region } = person

  register(region, true)
  residents.textContent = people.length
  if (selected?.region === region) {
    describeOrigin(selected)
    hint.textContent = region.name
  } else if (visited === region && managing === false) {
    showSettlementHint(region)
  }
  if (people.length === 1 && managing === false) {
    showSearchHint()
  }
}

const applyGrowth = ({ growth, social, trade, professions = {} }) => {
  for (const [id, choice] of Object.entries(professions)) {
    const person = people[id]

    if (choice.revision > person.professionRevision) {
      assignProfession(person, choice)
      if (person === selected) {
        describeOrigin(person)
      }
    }
  }
  commerce = trade ?? {}
  if (commerce.teachers) {
    learnCrafts(regions, commerce.teachers)
  }
  nextTrade = 0
  applyRemoteSocial(regions, social)
  for (const [index, region] of regions.entries()) {
    region.remote = true
    Object.assign(region.growth, growth[index])
  }
}

const refreshMove = person => {
  register(person.move?.target ?? person.region, true)
  journeys.sync(person)
  refreshAt = 0
  if (selected === person && person.move) {
    journeys.update(Date.now(), time)
    navigation.selectResident(locate(focusPoint, person, .48), false)
  }
  if (selected) {
    describeOrigin(selected)
    hint.textContent = selected.region.name
  } else if (visited && visibleSettlement(visited)) {
    showSettlementHint(visited)
  } else if (visited) {
    visited = null
    showSearchHint()
  }
}
const synchronize = async record => {
  const offset = people.length
  const result = await requestWorld(offset, record)
  const changes = result.moves ?? []

  if (result.total >= people.length && changes.length >= moves.events.length) {
    replay(result.records.slice(people.length - offset), changes.slice(moves.events.length), showArrival, refreshMove)
    applyGrowth(result)
  }
  return result.added
}

if (admin.hidden === false) {
  setupImport(openImport, synchronize, showArrival)
  setupCityEditor(editCity, () => selected, synchronize, refreshMove, () => commerce.trip)
}

if (shared === false || admin.hidden === false) {
  setupProfession(() => selected, synchronize, describeOrigin)
}

setupSelfie(renderer, () => selected, settlements, clock, { scene: space, camera, olympics })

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
} else if (commerce.teachers) {
  learnCrafts(regions, commerce.teachers)
}

form.onsubmit = async event => {
  const name = input.value.replace(/^@/, '')
  const existing = managing
    ? people.find(person => person.name.toLowerCase() === name.toLowerCase())
    : matchResidents(people, name)[0]

  event.preventDefault()
  if (existing) {
    chooseResident(existing)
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
      const publicInfo = '@' + name + ' · ' + (origin ? origin.label : 'случайный крупный город')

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
    input.blur()
    input.value = ''
    hint.textContent = '@' + name + ' · ' + person.region.name + ' · Жителей: ' + person.region.residents.length
  } else {
    hint.textContent = managing ? 'Достигнут лимит жителей' : 'Такого жителя пока нет'
  }
}
const renderWorld = (altitude, timestampMs) => {
  const gameSeconds = olympics.display()
  let closest = 65
  let local = null
  let regionName = altitude < 70 ? vegetation(target.copy(camera.position).normalize()).name : 'Земля'

  updateSun(altitude, time, camera.position, timestampMs)
  sky.update(altitude, time, camera.position)
  island.root.visible = epochProgress === 1
  if (island.root.visible) {
    island.update(time, gameSeconds)
  }
  if (navigation.olympus.active) {
    regionName = 'Олимп'
  }
  cave.update(camera, time)
  for (const [region, settlement] of settlements) {
    const distance = settlement.root.position.distanceTo(camera.position)

    settlement.update(camera.position, time, traveler, commerce.stocks?.[region.key], epochProgress, olympics.away)
    if (navigation.olympus.active === false && settlement.root.visible && distance < closest) {
      local = region
      closest = distance
      regionName = region.name
    }
  }
  if (time >= nextStatus || title.textContent !== regionName) {
    const status = local ? describeGrowth(local, epochProgress) + describeDance(local, epochProgress) : ''

    olympusButton.hidden = epochProgress < 1
    olympusButton.parentElement.classList.toggle('on-olympus', navigation.olympus.active)

    if (epochGoal.hidden === false) {
      updateEpoch()
    }
    updateDevelopmentBar(local)
    updateColosseum()
    nextStatus = time + .5
    if (growthLabel.textContent !== status) {
      growthLabel.textContent = status
    }
  }
  if (title.textContent !== regionName) {
    title.textContent = regionName
  }
  labels.update()
  renderer.render(space, camera)
  nicknames.update(settlements, selected, epochProgress, olympics)
}

const renderFrame = elapsed => {
  const timestampMs = Date.now()
  const dt = Math.min(.1, elapsed)

  time += dt
  if (time >= nextTrade) {
    if (localWrites) {
      const changes = resettle(commerce.trip, timestampMs)

      updateLocalConstruction(timestampMs)

      if (moves.active.size) {
        changes.push(...moves.arrivals(timestampMs))
      }

      if (changes.length) {
        try {
          saveLocalMoves(changes)
          for (const { id } of changes) {
            refreshMove(people[id])
          }
        } catch (error) {
          hint.textContent = error.message
          localWrites = false
          window.removeEventListener('pagehide', saveDevelopment)
        }
      }
    }
    if (localWrites && advanceTrade(commerce, regions, timestampMs)) {
      localStorage.setItem(tradeKey, JSON.stringify(commerce))
    }
    traveler = people[commerce.trip?.id]
    destination = traveler && regions.find(({ key }) => key === commerce.trip.to)
    refreshJournal(commerce, timestampMs)
    nextTrade = time + .25
  }
  epochProgress = clock.update(timestampMs)
  olympics.advance()
  journeys.update(timestampMs, time, epochProgress, olympics.away)
  route.update(commerce.trip, olympics.away ? null : traveler, destination, timestampMs, time, false, epochProgress)
  if (olympics.away === false) {
    for (const settlement of settlements.values()) {
      advanceSettlement(settlement, dt, elapsed > 30, commerce.trip, timestampMs)
    }
  }
  if (olympics.away === false && time >= nextDance) {
    nextDance = time + DANCE_STEP_SECONDS
    spreadDance(regions, time, true).catch(console.error)
  }
  if (localWrites && time >= nextSave) {
    saveDevelopment()
    nextSave = time + 5
  }
  if (selected) {
    locate(focusPoint, selected, .48)
  }
  if (wall.render(renderer, camera.aspect, time) === false) {
    renderWorld(navigation.update(dt), timestampMs)
  }
  if (selected) {
    track()
  }
}

const wake = () => frames.wake(performance.now())

for (const event of ['pointermove', 'pointerdown', 'wheel', 'keydown', 'focus']) {
  window.addEventListener(event, wake, { passive: true, capture: true })
}

renderer.setAnimationLoop(now => {
  const elapsed = frames.tick(now)

  if (elapsed > 0) {
    renderFrame(elapsed)
  }
})
