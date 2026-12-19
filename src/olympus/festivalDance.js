import { finishZ, javelinX, startZ, summit, trackX } from './layout.js'

export const fieldDancers = 60

export const festivalDance = ({ position, forward, right }, index, count, seconds) => {
  const side = index % 2
  const slot = Math.floor(index / 2)
  const ring = slot < 10 ? 0 : 1
  const size = Math.min(ring ? 20 : 10, Math.ceil((count - side) / 2) - ring * 10)
  const beat = Math.sin(seconds * 2 * Math.PI)
  const angle = (slot - ring * 10) * 2 * Math.PI / size + (ring ? -1 : 1) * (seconds * .26 + .045 * beat)
  const x = Math.sin(angle)
  const z = Math.cos(angle)
  const reach = (ring ? 3.1 : 1.55) + beat * .09
  const center = side ? javelinX : trackX

  position.set(center + x * reach, .27 + Math.max(0, beat) * .17, (startZ + finishZ) / 2 + z * reach * 1.65)
  position.add(summit)
  forward.set(-x, 0, -z)
  right.set(-z, 0, x)
}
