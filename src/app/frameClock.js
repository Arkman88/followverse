const IDLE_MS = 60_000
const FRAME_MS = 1000 / 30

export const frameClock = start => {
  let activeUntil = start + IDLE_MS
  let previous = start
  let next = start

  return {
    wake(now) {
      activeUntil = now + IDLE_MS
    },
    tick(now) {
      const active = now < activeUntil

      if (now > previous && (active || now + .5 >= next)) {
        const elapsed = (now - previous) / 1000

        previous = now
        next = (active || now - next >= FRAME_MS ? now : next) + FRAME_MS
        return elapsed
      }
      return 0
    }
  }
}
