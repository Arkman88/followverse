import { deliveryValue } from '../valley/deliveryValue.js'
import { sites } from '../valley/layout.js'
import { mastery } from '../valley/mastery.js'

export const professionSummary = (rankLabel, details) => {
  const list = details.querySelector('div')

  return ({ region: { growth: { trades, plan, level } }, site: { profession, models } }) => {
    const deliveries = trades[profession] ?? 0
    const rank = mastery(deliveries)
    const project = plan[level]
    const bonus = project ? ' · +' + deliveryValue(deliveries + 1, models, project) + ' к стройке' : ''
    const label = 'Мастерство в городе · ур. ' + rank.level + ' · доставок ' + deliveries + '/' + rank.next + bonus

    if (rankLabel.textContent !== label) {
      rankLabel.textContent = label
    }
    if (details.open) {
      const lines = sites.map(({ profession, role, mood }) => {
        const count = trades[profession] ?? 0
        const { level, next } = mastery(count)

        return mood + ' ' + role + ' · ур. ' + level + ' · ' + count + '/' + next
      }).join('\n')

      if (list.textContent !== lines) {
        list.textContent = lines
      }
    }
  }
}
