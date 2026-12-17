export const EXIT_ANGLE = -Math.PI / 4
export const EYE_HEIGHT = 1.65
export const WALL_BOTTOM = -.36
export const WALL_ARC = Math.PI / 2 - WALL_BOTTOM

// Bearing from the doorway, distance, face centre above sand, breadth, height, tilt and roll.
const outcrops = [
  [.54, 4.78, .85, 2.15, 1.58, .29, -.15],
  [1.03, 2.29, .42, 1.34, .76, .62, .13],
  [1.42, 4.19, .66, 1.58, 1.34, .41, -.28],
  [2.14, 3.43, .74, 2.67, 1.32, .38, .19],
  [2.67, 4.93, .92, 1.98, 1.73, .16, -.24],
  [3.02, 2.04, .36, 1.21, .69, .76, -.11],
  [3.87, 4.64, .65, 2.75, 1.15, .36, .08],
  [4.35, 3.48, .52, 1.55, .97, .54, -.29],
  [4.92, 2.56, .59, 1.84, 1.09, .48, .18],
  [5.53, 4.85, .79, 2.61, 1.44, .25, -.13]
]

export const boulders = outcrops.map(([bearing, distance, y, width, height, tilt, roll], index) => ({
  angle: EXIT_ANGLE - bearing, distance, y, width, height, tilt, roll, seed: 7 + index * 13.71
}))

export const stoneLayout = total => {
  const shell = { seed: 3, wall: true, ids: [], marks: [] }
  const rocks = boulders.map(shape => ({ ...shape, wall: false, ids: [], marks: [] }))
  const surfaces = [shell, ...rocks]

  for (let id = 0; id < total; id++) {
    const surface = id % 4 === 1 ? rocks[Math.floor(id / 4) * 7 % rocks.length] : shell

    surface.ids.push(id)
  }
  for (const surface of surfaces) {
    const { ids, seed, wall } = surface
    let state = Math.floor(seed * 7919)
    const sample = () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0
      return state / 4294967296
    }
    const scatter = (first, count, x, y, w, h) => {
      const across = w * (wall ? 3.2 : 1.85) > h * (1.7 + sample() * 1.2)
      const split = Math.max(1, Math.round(count * (.36 + sample() * .28)))
      const ratio = (split + (sample() - .5) * .23) / count

      if (count === 1) {
        surface.marks.push({
          id: ids[first],
          x: x + w * (.44 + sample() * .12),
          y: y + h * (.43 + sample() * .14),
          w: w * .84, h: h * .83,
          angle: (sample() - .5) * .39,
          motif: Math.floor(sample() * 8)
        })
      } else if (across) {
        scatter(first, split, x, y, w * ratio, h)
        scatter(first + split, count - split, x + w * ratio, y, w * (1 - ratio), h)
      } else {
        scatter(first, split, x, y, w, h * ratio)
        scatter(first + split, count - split, x, y + h * ratio, w, h * (1 - ratio))
      }
    }

    if (ids.length > 0) {
      if (wall) {
        scatter(0, ids.length, .06, .24, .88, .51)
      } else {
        scatter(0, ids.length, .23, .3, .54, .4)
      }
    }
  }
  return surfaces
}
