import { createFlow } from 'slapflow'

import { DANCE_MOOD, rest } from './life.js'
import { connect, converse, exchangeGifts, friendship, introduce, meetResidents, recordMeetings } from './meetResidents.js'
import { remember } from './remember.js'
import { evening } from './schedule.js'
import { socialMemory } from './socialMemory.js'

const nextDance = new WeakMap()
const learners = new WeakMap()
export const DANCE_STEP_SECONDS = 1
const BREAK_SECONDS = 45

const gather = ({ context: { regions, time, groups } }) => {
  for (const region of regions) {
    const { residents, remote, social } = region
    const tradition = social?.dance

    if (residents.length >= 2 && time >= (nextDance.get(residents) ?? 0) && (remote !== true || tradition)) {
      const audience = []
      const known = learners.get(tradition) ?? new Set(tradition?.learned)
      let dancers = 0
      let leader

      for (const person of residents) {
        const { wait, mood, activity, encounter, id } = person

        if (wait > 0 && mood === DANCE_MOOD && encounter === null) {
          dancers++
        } else if (wait > DANCE_STEP_SECONDS && encounter === null &&
          (activity === rest.activity || activity === evening.activity) && (remote !== true || known.has(id))) {
          audience.push(person)
          if (known.has(id)) {
            leader = person
          }
        }
      }
      if (audience.length && (dancers || (audience.length >= 2 && (leader || tradition === undefined)))) {
        groups.push({ region, audience, dancers, leader, known })
      }
    }
  }
}

const dance = ({ context: { groups, time } }) => {
  for (const { region, audience, dancers, leader, known } of groups) {
    const { residents, social } = region
    const author = social.dance
      ? residents.find(person => person.id === social.dance.author) ?? region.former?.get(social.dance.author)
      : audience[Math.floor(Math.random() * audience.length)]
    const starters = dancers > 0 ? audience.slice(0, dancers) : [leader ?? (audience.includes(author) ? author : audience[0])]

    if (social.dance === undefined) {
      social.dance = { author: author.id, learned: [] }
      remember(region, [author.id], '@' + author.name + ' придумывает танец на площади')
    }
    learners.set(social.dance, known)
    for (const person of starters) {
      const learned = known.has(person.id)
      const activity = person === author
        ? 'Начинает танец на площади'
        : (learned ? 'Танцует как @' : 'Повторяет танец @') + author.name

      if (learned === false) {
        known.add(person.id)
        social.dance.learned.push(person.id)
        region.socialDirty = true
      }
      person.mood = DANCE_MOOD
      person.activity = activity
      person.history.unshift(activity)
      person.history.length = Math.min(5, person.history.length)
    }
    nextDance.set(residents, time + (audience.length === starters.length ? BREAK_SECONDS : DANCE_STEP_SECONDS))
  }
}

const socialize = ({ context: { regions, time, meetings, pairs } }) => {
  for (const region of regions) {
    if (region.residents.length >= 2) {
      if (region.social === undefined) {
        socialMemory(region)
      }
      if (meetings) {
        meetResidents(region, time, pairs)
      }
    }
  }
}

const flow = createFlow({
  actions: { socialize, connect, friendship, exchangeGifts, introduce, converse, recordMeetings, gather, dance },
  strategies: {
    socialize: { fn: 'socialize', then: ['connect'] },
    connect: { fn: 'connect', then: ['friendship'] },
    friendship: { fn: 'friendship', then: ['exchangeGifts'] },
    exchangeGifts: { fn: 'exchangeGifts', then: ['introduce'] },
    introduce: { fn: 'introduce', then: ['converse'] },
    converse: { fn: 'converse', then: ['recordMeetings'] },
    recordMeetings: { fn: 'recordMeetings', then: ['gather'] },
    gather: { fn: 'gather', then: ['dance'] },
    dance: { fn: 'dance' }
  }
}, { context: {} })

flow.start()

export const spreadDance = async (regions, time, meetings = false) => {
  const { status, error } = await flow.runner.run('socialize', { regions, time, meetings, pairs: [], groups: [] }, {})

  if (status === 'failed') {
    throw new Error('Не удалось обновить жизнь поселения', { cause: error })
  }
}

export const describeDance = ({ residents, social, former }, progress = 1) => {
  const tradition = social?.dance

  if (tradition) {
    const author = residents.find(person => person.id === tradition.author) ?? former?.get(tradition.author)

    const title = progress === 1 ? 'Античный хоровод' : 'Танец'

    return ' · ' + title + ' @' + author.name + ' · Освоили ' + tradition.learned.length
  }
  return ''
}
