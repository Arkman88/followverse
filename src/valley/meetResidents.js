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
  const offset = reply ? 2 : 0

  person.encounter = { activity, mood, remaining: TALK_SECONDS, reply, symbol: lines[offset], text: lines[offset + 1], angle, partner: other.id }
  person.angle = Math.atan2(other.x - person.x, other.z - person.z)
  person.availableAt = time + trait.pause
  person.history.unshift(activity)
  person.history.length = Math.min(5, person.history.length)
}

const meet = (region, first, second, time) => {
  const { social, remote } = region
  const bond = first.contacts.get(second.id) ?? { a: first.id, b: second.id, meetings: 0, gifts: 0 }
  const meetings = bond.meetings + Number(remote !== true)
  const friends = meetings >= FRIEND_AT
  const introduction = meetings <= 1
  const names = '@' + first.name + ' и @' + second.name
  const owner = first.id === bond.a ? first : second
  const peer = owner === first ? second : first
  const interval = Math.min(first.trait.giftEvery ?? 4, second.trait.giftEvery ?? 4)
  const gift = remote ? owner.pendingGifts.delete(peer.id) : friends && (meetings - FRIEND_AT) % interval === 1

  if (remote !== true) {
    if (bond.meetings === 0) {
      social.bonds.push(bond)
      first.contacts.set(second.id, bond)
      second.contacts.set(first.id, bond)
    }
    bond.meetings = meetings
    region.socialDirty = true
  }
  if (friends && first.activity === evening.activity && second.activity === evening.activity) {
    second.destination = first.destination
    second.phase = first.phase + Math.PI
    first.wait = 1
    second.wait = 1
  }
  if (gift) {
    const turn = bond.gifts + Number(remote !== true)
    const giver = turn % 2 ? owner : peer
    const receiver = giver === first ? second : first
    const { trait } = giver
    const lines = dialogue(giver, receiver.id, meetings, trait.icon)

    face(giver, receiver, 'Дарит ' + trait.gift + ' @' + receiver.name, '🎁', time, lines)
    face(receiver, giver, 'Принимает подарок от @' + giver.name, trait.icon, time, lines, true)
    if (remote !== true) {
      bond.gifts++
      remember(region, [giver.id, receiver.id], '@' + giver.name + ' → @' + receiver.name + ' · ' + trait.icon + ' ' + trait.gift)
    }
  } else {
    const lines = dialogue(first, second.id, meetings)
    const greeting = introduction ? 'Знакомится с @' : friends ? 'Беседует с другом @' : 'Общается с @'

    face(first, second, greeting + second.name, introduction ? '👋' : '💬', time, lines)
    face(second, first, 'Слушает @' + first.name, friends ? '🤗' : '😊', time, lines, true)
    if (remote !== true && (introduction || meetings === FRIEND_AT)) {
      remember(region, [first.id, second.id], names + (friends ? ' теперь друзья' : ' познакомились'))
    }
  }
}

export const meetResidents = (region, time) => {
  const { residents } = region

  for (let index = 0; index < residents.length; index++) {
    const first = residents[index]

    if (eligible(first, time)) {
      let best
      let score = Infinity

      // Rotate the candidate window so large settlements avoid all-pairs searches.
      for (let i = 0; i < Math.min(24, residents.length); i++) {
        const second = residents[(index + i + Math.floor(time / 5)) % residents.length]
        const known = first.contacts.has(second.id)
        const room = first.contacts.size < MAX_CONTACTS && second.contacts.size < MAX_CONTACTS

        if (first !== second && (known || (region.remote !== true && room)) && eligible(second, time)) {
          const distance = Math.hypot(first.x - second.x, first.z - second.z)
          const rank = distance * (known ? .65 : 1)

          if (distance >= .45 && distance <= first.trait.range && rank < score &&
            first.map.canStand((first.x + second.x) / 2, (first.z + second.z) / 2)) {
            best = second
            score = rank
          }
        }
      }
      if (best) {
        meet(region, first, best, time)
      }
    }
  }
}
