import { TALK_SECONDS } from '../valley/meetResidents.js'

export const speechSymbol = encounter => {
  if (encounter) {
    const { remaining, reply, symbol } = encounter

    if (remaining > 0 && reply === (remaining <= TALK_SECONDS / 2)) {
      return symbol
    }
  }
}
