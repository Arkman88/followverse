import { CylinderGeometry } from 'three'

import { batch } from './batch.js'
import { fire } from './layout.js'
import { thatchBatch } from './thatchBatch.js'

const ENTRANCE = Math.PI / 6
const TINTS = [0xf4e7d0, 0xd7bd99, 0xfff6e1]
const POLES = 12
export const SHELTER_STAGES = POLES + 1

export const shelter = (scene, limit, sides) => {
  const frame = batch(scene, new CylinderGeometry(.74, 1, 1, 8), limit * (POLES + 4))
  const cover = thatchBatch(scene, sides, limit, ENTRANCE)

  return (x, z, radius, height, variant, start = 0, end = SHELTER_STAGES) => {
    const yaw = Math.atan2(fire.x - x, fire.z - z)
    const peak = height * .94
    const step = Math.PI * 2 / sides
    const spacing = (Math.PI * 2 - 2 * ENTRANCE) / (POLES - 1)

    for (let stage = start; stage < end; stage++) {
      if (stage < POLES) {
        // Alternate the two halves of the frame so the first poles cross.
        const slot = stage * 5 % POLES
        const local = ENTRANCE + slot * spacing
        const angle = yaw + local
        const reach = radius * Math.cos(step / 2) / Math.cos(local % step - step / 2)
        const pitch = -Math.atan2(reach, peak)
        const extension = 1.1 + slot % 3 * .043
        const distance = reach * (1 - extension / 2)
        const width = slot === 0 || slot === POLES - 1 ? .068 : .044

        frame.put(x + distance * Math.sin(angle), peak * extension / 2, z + distance * Math.cos(angle),
          width, Math.hypot(reach, peak) * extension, width, slot % 2 ? 0x76462a : 0x905c36, angle, 0, pitch)
      } else {
        frame.put(x, .027, z, radius * Math.cos(step / 2) * .94, .055, radius * Math.cos(step / 2) * .94, 0x62412a)
        for (let i = 0; i < 3; i++) {
          const width = .124 + i * .009

          frame.put(x, height + .024 + i * .045, z, width, .047, width, i === 1 ? 0x84522e : 0xc7995c)
        }
        cover.put(x, height / 2, z, radius, height, radius, TINTS[variant % TINTS.length], yaw)
        cover.finish()
      }
    }
    frame.finish()
  }
}
