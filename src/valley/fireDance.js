import { createFlow } from 'slapflow'

import { DANCE_MOOD, rest } from './life.js'
import { evening } from './schedule.js'

const traditions = new WeakMap()
export const DANCE_STEP_SECONDS = 1
const BREAK_SECONDS = 45

const gather = ({ context: { regions, time, groups } }) => {
  for (const { residents } of regions) {
    const tradition = traditions.get(residents)

    if (residents.length >= 2 && time >= (tradition?.next ?? 0)) {
      const audience = []
      let dancers = 0
      let leader

      for (const person of residents) {
        const { wait, mood, activity } = person

        if (wait > 0 && mood === DANCE_MOOD) {
          dancers++
        } else if (wait > DANCE_STEP_SECONDS && (activity === rest.activity || activity === evening.activity)) {
          audience.push(person)
          if (tradition?.learned.has(person)) {
            leader = person
          }
        }
      }
      if (dancers > 0 || audience.length >= 2) {
        groups.push({ residents, tradition, audience, dancers, leader })
      }
    }
  }
}

const dance = ({ context: { groups, time } }) => {
  for (const { residents, tradition, audience, dancers, leader } of groups) {
    const author = tradition?.author ?? audience[Math.floor(Math.random() * audience.length)]
    const state = tradition ?? { author, learned: new WeakSet(), count: 0 }
    const starters = dancers > 0 ? audience.slice(0, dancers) : [leader ?? author]

    if (dancers > 0 || leader || tradition === undefined) {
      for (const person of starters) {
        const known = state.learned.has(person)
        const activity = person === author
          ? 'Начинает танец у огня'
          : (known ? 'Танцует как @' : 'Повторяет танец @') + author.name

        if (known === false) {
          state.learned.add(person)
          state.count++
        }
        person.mood = DANCE_MOOD
        person.activity = activity
        person.history.unshift(activity)
        person.history.length = Math.min(5, person.history.length)
      }
      state.next = time + (audience.length === starters.length ? BREAK_SECONDS : DANCE_STEP_SECONDS)
      traditions.set(residents, state)
    }
  }
}

const flow = createFlow({
  actions: { gather, dance },
  strategies: {
    gather: { fn: 'gather', then: ['dance'] },
    dance: { fn: 'dance' }
  }
}, { context: {} })

flow.start()

export const spreadDance = async (regions, time) => {
  const { status } = await flow.runner.run('gather', { regions, time, groups: [] }, {})

  if (status === 'failed') {
    throw new Error('Не удалось обновить танец у костра')
  }
}

export const describeDance = ({ residents }) => {
  const tradition = traditions.get(residents)

  return tradition ? ' · Танец @' + tradition.author.name + ' · Освоили ' + tradition.count : ''
}
