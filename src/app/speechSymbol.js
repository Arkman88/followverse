import { TALK_SECONDS } from '../valley/meetResidents.js'

const symbols = {
  '👋': 'wave',
  '😊': 'smile',
  '🎁': 'gift',
  '🍎': 'apple',
  '🌼': 'flower',
  '🧺': 'basket',
  '🎶': 'music'
}

const dialogues = [
  ['fire', 'heart'],
  ['sun', 'flower'],
  ['moon', 'star'],
  ['water', 'fish'],
  ['tree', 'leaf'],
  ['cloud', 'rain'],
  ['mushroom', 'basket'],
  ['house', 'fire'],
  ['music', 'heart'],
  ['rain', 'sun'],
  ['tree', 'apple']
]

export const speechSymbol = encounter => {
  if (encounter) {
    const { remaining, reply, mood, topic } = encounter

    if (remaining > 0 && reply === (remaining <= TALK_SECONDS / 2)) {
      if (topic !== undefined) {
        return dialogues[topic % dialogues.length][Number(reply)]
      }
      return symbols[mood]
    }
  }
}
