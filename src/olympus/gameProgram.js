import { awardsSeconds, festivalSeconds, lanes, openingSeconds, raceSeconds, throwSeconds } from './gameSchedule.js'

export const gameProgram = ({ entrants }) => {
  const stages = []
  const participants = new Set(entrants.map(({ id }) => id))
  const procession = entrants.slice(0, 12)
  const fastest = [...entrants].sort((a, b) => a.heat - b.heat || a.id - b.id).slice(0, lanes)
  const sprint = [...fastest].sort((a, b) => a.sprint - b.sprint || a.id - b.id)
  const throws = [...fastest].sort((a, b) => b.javelin - a.javelin || a.id - b.id)
  const standings = sprint.map(person => ({
    ...person, points: 2 * fastest.length - sprint.indexOf(person) - throws.indexOf(person)
  })).sort((a, b) => b.points - a.points || a.sprint - b.sprint || a.id - b.id)
  let duration = 0

  const stage = (kind, title, athletes, seconds) => {
    stages.push({ kind, title, athletes, from: duration, until: duration + seconds })
    duration += seconds
  }

  stage('opening', 'Открытие · Полисов ' + entrants.length, procession, openingSeconds)
  if (entrants.length > lanes) {
    const count = Math.ceil(entrants.length / lanes)

    for (let i = 0; i < count; i++) {
      const begin = Math.floor(i * entrants.length / count)
      const end = Math.floor((i + 1) * entrants.length / count)

      stage('heat', 'Отбор · Забег ' + (i + 1) + ' из ' + count, entrants.slice(begin, end), raceSeconds)
    }
  }
  stage('javelin', 'Финал · Метание копья', fastest, fastest.length * throwSeconds)
  stage('sprint', 'Финал · Бег', fastest, raceSeconds)
  stage('awards', 'Награждение', standings.slice(0, 3), awardsSeconds)
  stage('festival', 'Праздник победителей', standings.slice(0, 3), festivalSeconds)
  return { stages, standings, duration, participants }
}
