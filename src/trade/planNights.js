import { Quaternion, Vector3 } from 'three'
import { sunrise, sunset } from '../valley/schedule.js'
import { solarMinutes } from '../world/solarClock.js'
import { travelFraction } from './travelFraction.js'

// Solar time along the shared arc is independent of client-side forest detours.
export const planNights = (origin, goal, start, duration, elapsed = 0, oneWay = false) => {
  const rotation = new Quaternion().setFromUnitVectors(origin, goal)
  const turn = new Quaternion()
  const point = new Vector3()
  const pauses = []
  let delay = 0
  let lastStop = -Infinity

  for (let active = elapsed; active < duration; active += 1000) {
    const fraction = travelFraction(active / duration, oneWay)
    const stop = start + active + delay
    const position = point.copy(origin).applyQuaternion(turn.identity().slerp(rotation, fraction))
    const minutes = solarMinutes(position, stop)

    if (minutes < sunrise || minutes >= sunset) {
      const wait = Math.ceil(((sunrise - minutes + 1440) % 1440) * 60_000)
      const previous = pauses.at(-1)

      // A westbound traveler can catch up with dawn. Combine consecutive stops.
      if (previous && active - lastStop <= 2000) {
        previous.resume += wait
      } else {
        pauses.push({ stop, wake: stop + wait, resume: stop + wait })
      }
      lastStop = active
      delay += wait
    }
  }
  return { pauses, end: start + duration + delay }
}
