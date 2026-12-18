import { plaza } from './layout.js'

const BEAT_SECONDS = .5
const STEP = .16

// Four beats: lead right, close, lead left, close. Keep the supporting foot planted.
export const antiqueDance = (pose, time, x, z, facing, together) => {
  const beats = time / BEAT_SECONDS
  const beat = Math.floor(beats) % 4
  const phase = (beats % 1) * Math.PI
  const travel = (1 - Math.cos(phase)) / 2
  const lift = Math.sin(phase)
  const direction = beat < 2 ? 1 : -1
  const opening = beat % 2 === 0
  const offset = direction * STEP * (travel + beat % 2 - 1) / 2
  const rhythm = Math.sin(beats * Math.PI / 2)
  const angle = together ? Math.atan2(plaza.x - x, plaza.z - z) : facing + .64 * rhythm
  const targetX = x + Math.cos(angle) * offset
  const targetZ = z - Math.sin(angle) * offset

  pose.angle = angle
  pose.x = targetX
  pose.z = targetZ
  pose.stance = .082 + STEP * (opening ? travel : 1 - travel) / 2
  pose.leading = opening ? direction : -direction
  pose.lift = .083 * lift
  pose.rise = .026 * lift
  pose.arms = (together ? 1.55 : 1.95) + .38 * rhythm
  pose.sway = .17 * Math.cos(beats * Math.PI / 2)
  return pose
}
