export const travelClock = ({ start, end, pauses = [] }, now) => {
  let elapsed = now - start
  let duration = end - start
  let asleep = false
  let waiting = false
  let progress

  for (const { stop, wake, resume } of pauses) {
    duration -= resume - stop
    if (now >= stop) {
      elapsed -= Math.min(now, resume) - stop
      asleep = now < wake
      waiting = now >= wake && now < resume
    }
  }
  progress = Math.max(0, Math.min(1, elapsed / duration))
  return { progress, asleep, waiting, remaining: Math.max(0, duration - elapsed) }
}
