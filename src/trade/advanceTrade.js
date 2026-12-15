import { localMinutes } from '../world/solarClock.js'
import { sunrise } from '../valley/schedule.js'
import { planNights } from './planNights.js'
import { tradeNeighbor } from './tradeNeighbor.js'
import { learnCrafts } from './learnCrafts.js'
import { recordExchange } from './recordExchange.js'
import { goods } from './goods.js'

export const advanceTrade = (state, regions, now) => {
  const { trip, total = 0, history = [], bonds = {}, stocks = {}, next = 0 } = state

  if (trip && trip.pauses === undefined && now < trip.end) {
    const source = regions.find(({ key }) => key === trip.from)
    const target = regions.find(({ key }) => key === trip.to)

    Object.assign(trip, planNights(source.axis, target.axis, trip.start, trip.end - trip.start, Math.max(0, now - trip.start)))
    return true
  }
  if (trip && now >= trip.end) {
    const { from, to, offer, payment, end, amount } = trip
    const pair = [from, to].sort().join('|')
    const count = (bonds[pair] ?? 0) + 1

    recordExchange(regions, trip, count)
    for (const [key, item] of [[from, payment], [to, offer]]) {
      const stock = stocks[key] ??= {}

      stock[item] = (stock[item] ?? 0) + amount
    }
    if (count >= 30) {
      const teachers = state.teachers ??= {}

      teachers[from] = to
      teachers[to] = from
      learnCrafts(regions, teachers)
    }
    bonds[pair] = count
    history.unshift({ ...trip, count })
    history.length = Math.min(history.length, 40)
    Object.assign(state, { trip: null, total: total + 1, history, bonds, stocks, next: end + 15000 })
    return true
  }
  if (trip == null && now >= next) {
    const active = regions.filter(({ residents }) => residents.length > 0)
    const { length } = active

    const first = state.cursor ?? total
    const offset = active.findIndex((_, index) => {
      const minutes = localMinutes(active[(first + index) % length].axis, now)

      return minutes >= sunrise && minutes < 1080
    })

    if (length >= 2 && offset >= 0) {
      const round = Math.floor(total / length)
      const index = (first + offset) % length
      const source = active[index]
      const target = source.water
        ? active[(index + 1 + round % (length - 1)) % length]
        : tradeNeighbor(source, active, round)
      const traveler = source.residents[round % source.residents.length]
      const pair = [source.key, target.key].sort().join('|')
      const allied = (bonds[pair] ?? 0) >= 30
      const amount = source.growth.level >= 14 && target.growth.level >= 14 ? 2 : 1
      const { pauses, end } = planNights(source.axis, target.axis, now, 20 * 60_000)

      state.cursor = index + 1
      state.trip = {
        pauses,
        from: source.key, to: target.key, id: traveler.id, host: target.residents[round % target.residents.length].id, start: now, end, amount, allied,
        offer: goods[source.growth.specialty][round % 2],
        payment: goods[target.growth.specialty][1 - round % 2]
      }
      return true
    }
  }
  return false
}
