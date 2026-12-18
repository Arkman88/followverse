import { batch } from './batch.js'
import { walkMap } from './walkMap.js'

const spacing = .36

export const fishingTrail = (scene, sphere, path, region, level) => {
  const marks = batch(scene, sphere, 64)
  const { residents, water } = region
  let previous

  return () => {
    const map = walkMap(residents, region, water)

    if (map !== previous) {
      const { trail } = map
      let { x, z } = trail[0]
      let count = 0

      previous = map
      for (let i = 1; i < trail.length; i++) {
        count += Math.ceil(Math.hypot(trail[i].x - trail[i - 1].x, trail[i].z - trail[i - 1].z) / spacing)
      }
      marks.begin(count)
      for (const point of trail) {
        const dx = point.x - x
        const dz = point.z - z
        const steps = Math.ceil(Math.hypot(dx, dz) / spacing)

        for (let i = 1; i <= steps; i++) {
          const t = i / steps

          const u = x + dx * t
          const v = z + dz * t

          marks.put(u, level(u, v) - .042, v, .72, .065, .72, path)
        }
        x = point.x
        z = point.z
      }
      marks.finish()
    }
  }
}
