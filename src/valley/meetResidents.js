import { dialogue } from './dialogue.js'
import { DANCE_MOOD, rest } from './life.js'
import { remember } from './remember.js'
import { evening } from './schedule.js'

export const FRIEND_AT = 3
const MAX_CONTACTS = 6
export const TALK_SECONDS = 5

const eligible = ({ period, encounter, availableAt, mood, activity, carrying }, time) =>
  (period === null || period === evening) && carrying === false && time >= availableAt && encounter === null &&
  (mood === '👣' || activity === rest.activity || activity === evening.activity || mood === DANCE_MOOD)

const face = (person, other, activity, mood, time, lines, reply = false) => {
  const { angle, trait } = person
  const speaker = Number(reply)
  const offset = speaker * 2

  person.encounter = {
    activity, mood, remaining: TALK_SECONDS, reply, angle, partner: other.id,
    symbol: lines[offset], text: lines[offset + 1], word: lines[4 + speaker], phrase: lines[6 + speaker]
  }
  person.angle = Math.atan2(other.x - person.x, other.z - person.z)
  person.availableAt = time + trait.pause
  person.history.unshift(activity)
  person.history.length = Math.min(5, person.history.length)
}

export const meetResidents = (region, time, pairs) => {
  const { residents } = region
  const available = new Uint8Array(residents.length)
  const offset = Math.floor(time / 5)
  const windowSize = Math.min(24, residents.length)

  for (let index = 0; index < residents.length; index++) {
    available[index] = Number(eligible(residents[index], time))
  }

  for (let index = 0; index < residents.length; index++) {
    const first = residents[index]

    if (available[index]) {
      let bestIndex
      let score = Infinity

      // Rotate the candidate window so large settlements avoid all-pairs searches.
      for (let i = 0; i < windowSize; i++) {
        const candidate = (index + i + offset) % residents.length
        const second = residents[candidate]
        const known = first.contacts.has(second.id)
        const room = first.contacts.size < MAX_CONTACTS && second.contacts.size < MAX_CONTACTS

        if (available[candidate] && first !== second && (known || (region.remote !== true && room))) {
          const distance = Math.hypot(first.x - second.x, first.z - second.z)
          const rank = distance * (known ? .65 : 1)

          if (distance >= .45 && distance <= first.trait.range && rank < score &&
            first.map.canStand((first.x + second.x) / 2, (first.z + second.z) / 2)) {
            bestIndex = candidate
            score = rank
          }
        }
      }
      if (bestIndex !== undefined) {
        available[index] = 0
        available[bestIndex] = 0
        pairs.push({ region, first, second: residents[bestIndex] })
      }
    }
  }
}

export const connect = ({ context: { pairs } }) => {
  for (const pair of pairs) {
    const { region, first, second } = pair
    const bond = first.contacts.get(second.id) ?? { a: first.id, b: second.id, meetings: 0, gifts: 0 }

    if (region.remote !== true) {
      if (bond.meetings === 0) {
        region.social.bonds.push(bond)
        first.contacts.set(second.id, bond)
        second.contacts.set(first.id, bond)
      }
      bond.meetings++
      region.socialDirty = true
    }
    pair.bond = bond
  }
}

export const friendship = ({ context: { pairs } }) => {
  for (const { first, second, bond } of pairs) {
    if (bond.meetings >= FRIEND_AT && first.activity === evening.activity && second.activity === evening.activity) {
      second.destination = first.destination
      second.phase = first.phase + Math.PI
      first.wait = 1
      second.wait = 1
    }
  }
}

export const exchangeGifts = ({ context: { pairs, time } }) => {
  for (const pair of pairs) {
    const { region, first, second, bond } = pair
    const { meetings } = bond
    const owner = first.id === bond.a ? first : second
    const peer = owner === first ? second : first
    const interval = Math.min(first.trait.giftEvery ?? 4, second.trait.giftEvery ?? 4)
    const gift = region.remote ? owner.pendingGifts.delete(peer.id) : meetings >= FRIEND_AT && (meetings - FRIEND_AT) % interval === 1

    if (gift) {
      const turn = bond.gifts + Number(region.remote !== true)
      const giver = turn % 2 ? owner : peer
      const receiver = giver === first ? second : first
      const { trait } = giver
      const lines = dialogue(giver, receiver.id, meetings, trait.icon)

      face(giver, receiver, 'Дарит ' + trait.gift + ' @' + receiver.name, '🎁', time, lines)
      face(receiver, giver, 'Принимает подарок от @' + giver.name, trait.icon, time, lines, true)
      if (region.remote !== true) {
        bond.gifts++
        pair.event = { ids: [giver.id, receiver.id], text: '@' + giver.name + ' → @' + receiver.name + ' · ' + trait.icon + ' ' + trait.gift }
      }
    }
  }
}

export const introduce = ({ context: { pairs, time } }) => {
  for (const pair of pairs) {
    const { region, first, second, bond } = pair

    if (first.encounter === null && bond.meetings <= 1) {
      const lines = dialogue(first, second.id, bond.meetings)

      face(first, second, 'Знакомится с @' + second.name, '👋', time, lines)
      face(second, first, 'Слушает @' + first.name, '😊', time, lines, true)
      if (region.remote !== true) {
        pair.event = { ids: [first.id, second.id], text: '@' + first.name + ' и @' + second.name + ' познакомились' }
      }
    }
  }
}

export const converse = ({ context: { pairs, time } }) => {
  for (const pair of pairs) {
    const { region, first, second, bond: { meetings } } = pair

    if (first.encounter === null) {
      const friends = meetings >= FRIEND_AT
      const lines = dialogue(first, second.id, meetings)
      const greeting = friends ? 'Беседует с другом @' : 'Общается с @'

      face(first, second, greeting + second.name, '💬', time, lines)
      face(second, first, 'Слушает @' + first.name, friends ? '🤗' : '😊', time, lines, true)
      if (region.remote !== true && meetings === FRIEND_AT) {
        pair.event = { ids: [first.id, second.id], text: '@' + first.name + ' и @' + second.name + ' теперь друзья' }
      }
    }
  }
}

// Preserve meeting order across different scenarios in the settlement history.
export const recordMeetings = ({ context: { pairs } }) => {
  for (const { region, event } of pairs) {
    if (event) {
      remember(region, event.ids, event.text)
    }
  }
}
