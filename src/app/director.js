import { DANCE_MOOD } from '../valley/life.js'
import { sleeping } from '../valley/schedule.js'

export const director = (button, people, select) => {
  let active = false
  let next = 0
  let last = null
  let priority = 0
  let review = 0
  let cursor = 0

  const stop = () => {
    if (active) {
      active = false
      button.setAttribute('aria-pressed', 'false')
      button.title = 'Включить авторежиссёра'
    }
  }
  const update = time => {
    if (active && time >= review) {
      let best
      let highest = 0

      for (let i = 0; i < people.length; i++) {
        const person = people[(cursor + i) % people.length]
        const { mood, encounter, period, carrying } = person
        const score = encounter?.mood === '🎁' ? 6 : encounter ? 5 : mood === DANCE_MOOD ? 4
          : mood === '🎶' || mood === '💃' ? 3 : carrying ? 2 : sleeping(period) ? 0 : 1

        if (score > highest && person !== last && (last === null || encounter?.partner !== last.id)) {
          highest = score
          best = person
        }
      }
      review = time + .5
      if (best && (time >= next || (highest > priority && time >= next - 5))) {
        select(best)
        cursor = best.id + 1
        last = best
        priority = highest
        next = time + 9
      }
    }
  }

  button.onclick = () => {
    if (active) {
      stop()
    } else {
      active = true
      next = 0
      review = 0
      last = null
      button.setAttribute('aria-pressed', 'true')
      button.title = 'Остановить авторежиссёра'
    }
  }
  return { update, stop }
}
