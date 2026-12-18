import { ANTIQUITY_START_MS, TRANSITION_MS, antiquityProgress } from '../valley/antiquityProgress.js'
import { shared, snapshot } from './sharedWorld.js'

export const epochClock = () => {
  let currentMs = 0

  return {
    get timestampMs() {
      return currentMs
    },
    update(now) {
      const timestamp = shared ? snapshot.serverMs + (now - snapshot.receivedMs) : now

      currentMs = Math.max(currentMs, timestamp)
      return antiquityProgress(currentMs)
    },
    countdown() {
      const waiting = currentMs < ANTIQUITY_START_MS
      const target = ANTIQUITY_START_MS + (waiting ? 0 : TRANSITION_MS)
      const seconds = Math.max(0, Math.ceil((target - currentMs) / 1000))
      const hours = Math.floor(seconds / 3600)
      const minutes = String(Math.floor(seconds / 60) % 60).padStart(2, '0')
      const remaining = (hours ? hours + ':' : '') + minutes + ':' + String(seconds % 60).padStart(2, '0')

      return (waiting ? 'До старта в 15:00 МСК · ' : 'До Античности · ') + remaining
    }
  }
}
