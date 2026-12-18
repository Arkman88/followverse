import { advance } from '../valley/life.js'
import { localMinutes } from '../world/solarClock.js'

const NEAR_SECONDS = .1
const FAR_SECONDS = .5

export const advanceSettlement = ({ region, details }, dt, resumed, trip, now) => {
  const { residents, axis, pendingSeconds = 0 } = region
  const near = details.visible
  const interval = near ? NEAR_SECONDS : FAR_SECONDS
  const pending = pendingSeconds + dt
  const reset = resumed || region.simulatedResidents !== residents.length || region.near !== near

  if (reset || pending + 1e-9 >= interval) {
    const step = reset ? pending : interval

    region.near = near
    region.simulatedResidents = residents.length
    region.pendingSeconds = Math.max(0, pending - step)
    if (near && reset === false) {
      for (const person of residents) {
        person.fromX = person.x
        person.fromZ = person.z
      }
    }
    advance(residents, step, localMinutes(axis, now), resumed, trip, now)
    region.interpolate = near && reset === false
  } else {
    region.pendingSeconds = pending
  }
  region.blend = region.interpolate ? region.pendingSeconds / interval : 1
}
