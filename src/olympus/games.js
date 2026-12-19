import { shared, snapshot } from '../app/sharedWorld.js'
import { medalTable } from './medalTable.js'
import { pickVisitor } from './pickVisitor.js'
import { delegation } from './delegation.js'
import { dailyGames } from './dailyGames.js'
import { gameProgram } from './gameProgram.js'
import { gameScene } from './gameScene.js'
import { approachSeconds, flightSeconds, journeySeconds, lanes, raceStart, releaseSeconds, throwSeconds } from './gameSchedule.js'

const storageKey = 'newearth.olympics.v1'
const medals = ['🥇', '🥈', '🥉', '4.']
const bands = ['🔴', '🔵', '🟢', '🟠']
const date = new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'long', timeZone: 'Europe/Moscow' })

export const games = ({ root, camera, navigation, people, regions, clock, olympusButton }) => {
  const panel = document.querySelector('#games')
  const action = panel.querySelector('button')
  const message = panel.querySelector('output')
  const board = panel.querySelector('ol')
  const updateMedals = medalTable(panel, people)
  const guests = delegation(root, camera, people)
  const scene = gameScene(root, camera, people)
  const visitors = { root, guests, scene }
  const rows = Array.from({ length: lanes }, () => document.createElement('li'))
  let saved = shared ? undefined : JSON.parse(localStorage.getItem(storageKey) ?? 'null')
  let official
  let program
  let away = false
  let watching = false
  let ready = false
  let nextCheck = 0
  let nextText = 0
  let storageWarning = false

  const sync = now => {
    const record = shared ? snapshot.olympics : dailyGames(regions, now, saved)

    if (record && record.start > (official?.start ?? 0) && record.entrants.every(({ id }) => people[id])) {
      if (shared === false && saved !== record) {
        saved = record
        try {
          localStorage.setItem(storageKey, JSON.stringify(record))
          storageWarning = false
        } catch {
          storageWarning = true
        }
      }
      official = record
      program = gameProgram(record)
      nextText = 0
    }
  }
  const renderBoard = (stage, seconds) => {
    const finished = official && away === false
    const results = stage?.kind === 'awards' || stage?.kind === 'festival' || finished
    const entries = results ? program.standings : stage?.athletes ?? []
    const remaining = Math.ceil(raceStart - seconds)
    const countdown = (stage?.kind === 'sprint' || stage?.kind === 'heat') && remaining > 0
    const status = results ? 'При равенстве очков решает бег' : 'По одному атлету от каждого полиса'
    const journey = seconds < 0
    const clockText = Math.floor(Math.ceil(-seconds) / 60) + ':' + String(Math.ceil(-seconds) % 60).padStart(2, '0')
    const caption = journey ? 'В эфире · До игр ' + clockText : stage
      ? 'В эфире · ' + stage.title + (countdown ? ' · ' + remaining : '')
      : finished ? 'Итоги · ' + date.format(official.start) : people.length ? status : 'Пока нет участников'
    const button = watching ? 'Общий план' : 'Следить за играми'
    const text = storageWarning ? caption + ' · Не удалось сохранить игры' : caption

    updateMedals(official, program, results)
    action.hidden = away === false
    if (action.textContent !== button) {
      action.textContent = button
    }
    if (message.textContent !== text) {
      message.textContent = text
    }
    action.title = results ? status : ''
    for (const [i, row] of rows.entries()) {
      const entry = entries[i]

      row.hidden = entry === undefined || stage?.kind === 'opening'
      if (row.hidden === false) {
        const { id, city, points } = entry
        const { name } = people[id]
        const attempt = Math.floor(seconds / throwSeconds)
        const landed = seconds >= i * throwSeconds + releaseSeconds + flightSeconds
        const running = stage?.kind === 'sprint' || stage?.kind === 'heat'
        const time = running ? entry[stage.kind] / 100 : 0
        const sprint = running && seconds - raceStart >= time ? time.toFixed(2) + ' с · ' : ''
        const distance = landed ? (entry.javelin / 100).toFixed(2) + ' м · ' : i === attempt ? 'Бросок · ' : ''
        const score = results ? points + ' очк. · ' : running ? sprint : distance
        const label = (results ? medals[i] : bands[i]) + ' ' + score + '@' + name + ' · ' + city

        if (row.textContent !== label) {
          row.textContent = label
          row.title = label
        }
      }
    }
  }
  const advance = () => {
    const { timestampMs } = clock
    const wasAway = away

    if (timestampMs >= nextCheck) {
      sync(timestampMs)
      nextCheck = timestampMs + 500
    }
    away = Boolean(official && timestampMs >= official.start - journeySeconds * 1000 &&
      timestampMs < official.start + program.duration * 1000)
    if (away !== wasAway) {
      watching = ready && away
      nextText = 0
    }
  }
  const display = () => {
    const { timestampMs } = clock
    const onIsland = navigation.olympus.active && navigation.controls.enabled

    if (ready !== onIsland) {
      ready = onIsland
      panel.hidden = ready === false
      watching = ready && away
      nextText = 0
    }
    return draw(timestampMs)
  }
  const draw = now => {
    const seconds = away ? (now - official.start) / 1000 : 0
    const stage = away && seconds >= -approachSeconds ? program.stages.find(item => seconds < item.until) : undefined
    const time = stage ? seconds - stage.from : seconds

    guests.draw(seconds + journeySeconds, stage, away, ready && watching && stage === undefined, program?.participants, now / 1000)
    if (stage) {
      scene.draw(stage, time, ready && watching, guests.travelers)
    } else {
      scene.group.visible = false
      if (away && ready && watching) {
        guests.follow()
      }
    }
    if (now >= nextText) {
      const live = stage?.kind === 'festival' ? '● Праздник на Олимпе' : '● Игры идут · На Олимп'
      const label = away ? now < official.start ? '● Все идут на Олимп' : live
        : '♛ Олимп · Поход в 18:50 МСК'

      if (olympusButton.textContent !== label) {
        olympusButton.textContent = label
      }
      if (ready) {
        renderBoard(stage, time)
      }
      nextText = now + (away ? 100 : 1000)
    }
    return away ? seconds : undefined
  }

  board.append(...rows)
  action.onclick = () => {
    if (ready && away) {
      watching = watching === false
      nextText = 0
    }
  }
  navigation.controls.addEventListener('change', () => {
    watching = false
  })
  return {
    advance, display,
    scene,
    pick: ray => guests.group.visible ? pickVisitor(ray, visitors) : null,
    get away() {
      return away
    },
    visitor: id => guests.group.visible ? guests.travelers[id] : undefined
  }
}
