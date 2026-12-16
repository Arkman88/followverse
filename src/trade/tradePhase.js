import { travelClock } from './travelClock.js'

export const tradePhase = (trip, now) => {
  const { progress, asleep, waiting } = travelClock(trip, now)

  if (asleep) {
    return 'Ночёвка'
  }
  if (waiting) {
    return 'Ждёт рассвета на маршруте'
  }
  return progress < .45 ? 'В пути' : progress < .55 ? 'Обмен на площади' : 'Возвращение'
}
