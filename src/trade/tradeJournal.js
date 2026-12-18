import { visibleSettlement } from '../world/visibleSettlement.js'
import { travelClock } from './travelClock.js'
import { tradePhase } from './tradePhase.js'
import { relationship } from './relationship.js'

export const tradeJournal = (regions, people, follow) => {
  const dialog = document.querySelector('#trade')
  const launch = document.querySelector('#exchange')
  const watch = dialog.querySelector('button:last-of-type')
  const current = dialog.querySelector('output')
  const log = dialog.querySelector('ol')
  const supplies = dialog.querySelector('ul')
  const names = new Map()
  const active = new Set()
  const row = (list, text) => {
    const item = document.createElement('li')

    item.textContent = text
    list.append(item)
  }
  let lastTotal
  let traveler
  const refresh = ({ trip, total = 0, history = [], stocks = {}, bonds = {} }, now) => {
    if (dialog.open) {
      if (lastTotal !== total || regions.some(region => region.key &&
          (names.get(region.key) !== region.name || active.has(region.key) !== visibleSettlement(region)))) {
        lastTotal = undefined
        active.clear()
        for (const region of regions) {
          names.set(region.key, region.name)
          if (visibleSettlement(region)) {
            active.add(region.key)
          }
        }
      }
      traveler = people[trip?.id]
      watch.hidden = traveler === undefined
      if (traveler) {
        const { from, to, offer, payment, amount } = trip
        const count = bonds[[from, to].sort().join('|')] ?? 0
        const phase = tradePhase(trip, now)
        const seconds = Math.ceil(travelClock(trip, now).remaining / 1000)
        const remaining = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')

        current.textContent = '@' + traveler.name + ' · ' + phase + ' · ' + remaining + '\n' +
          names.get(from) + ' → ' + names.get(to) + '\n' + offer + ' ⇄ ' + payment + ' × ' + amount +
          '\n' + relationship(count) + ' · Обменов — ' + count
      } else {
        current.textContent = regions.filter(({ residents }) => residents.length > 0).length >= 2
          ? 'Следующий рейс отправится с 06:00 до 18:00 по местному времени'
          : 'Для обмена нужны два населённых поселения'
      }
      if (lastTotal !== total) {
        lastTotal = total
        log.replaceChildren()
        supplies.replaceChildren()
        for (const [key, stock] of Object.entries(stocks)) {
          const items = Object.entries(stock).map(([item, quantity]) => item + ' × ' + quantity)

          if (active.has(key)) {
            row(supplies, names.get(key) + ' · ' + items.join(', '))
          }
        }
        for (const { id, host, from, to, end, offer, payment, count, amount } of history) {
          const date = new Date(end).toLocaleString('ru', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

          row(log, date + ' · @' + people[id].name + ' и @' + people[host].name + '\n' + names.get(from) + ' ⇄ ' + names.get(to) +
            '\n' + offer + ' ⇄ ' + payment + ' × ' + amount + ' · ' + relationship(count) + ' (' + count + ')')
        }
      }
    }
  }

  launch.onclick = () => {
    lastTotal = undefined
    dialog.showModal()
  }
  dialog.querySelector('button').onclick = () => dialog.close()
  watch.onclick = () => {
    dialog.close()
    if (traveler) {
      follow(traveler)
    }
  }
  return refresh
}
