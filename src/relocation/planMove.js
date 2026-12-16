import { placement } from '../geography/placement.js'
import { planNights } from '../trade/planNights.js'
import { regions, size } from '../world/regions.js'

const ACTIVE_MS = 9 * 60_000

export const planMove = ({ id, region, cityRevision, move }, city, offset, trip, start) => {
  const target = placement(regions, city, size)
  const event = { id, offset, city, revision: cityRevision + 1, placementRadius: size }

  if (move) {
    return { error: 'Житель уже в пути. Дождитесь прибытия.' }
  }
  if (target === region) {
    return { event }
  }
  if (trip && (trip.id === id || trip.host === id)) {
    return { error: 'Житель участвует в обмене. Повторите после окончания рейса.' }
  }
  return { event: { ...event, start, ...planNights(region.axis, target.axis, start, ACTIVE_MS, 0, true) } }
}
