import { landscape } from './landscape.js'
import { hearth, plaza, huts, pier, sites } from './layout.js'

const STEP = .5
const MIN_X = -5.5
const MIN_Z = -11.5
const WIDTH = 39
const SIZE = WIDTH * 47
const points = Array.from({ length: SIZE }, (_, index) => ({
  x: index % WIDTH * STEP + MIN_X, z: Math.floor(index / WIDTH) * STEP + MIN_Z
}))
const offsets = [1, -1, WIDTH, -WIDTH, WIDTH + 1, WIDTH - 1, 1 - WIDTH, -1 - WIDTH]
// Synchronous searches share scratch space. Paths retain only immutable turning points.
const queue = new Uint16Array(SIZE)
const previous = new Int16Array(SIZE)
const maps = new WeakMap()

const createMap = ({ water, axis, growth, coastAngle }, plots, cabins) => {
  const terrain = axis && water === false ? landscape(axis, coastAngle) : null
  const buildings = growth?.plan.slice(0, plots) ?? []
  const homes = huts.slice(0, cabins)
  const trail = []
  const edges = new Uint8Array(SIZE)
  const reachable = new Uint8Array(SIZE)
  const open = points.map(({ x, z }, index) => {
    const column = index % WIDTH
    const dock = water === false && x < pier.edge + .3 && Math.abs(z - pier.z) < pier.length / 2 + .3
    const shore = terrain ? terrain.bankX(z) + .35 : -5
    const clear = homes.every(center => {
      const radius = water ? 1.5 : 1.8

      return (center.x - x) ** 2 + (center.z - z) ** 2 >= radius ** 2
    })

    return column > 0 && column < WIDTH - 1 && clear &&
      (hearth.x - x) ** 2 + (hearth.z - z) ** 2 >= 1.1 ** 2 &&
      (dock ? x >= pier.start + .5 && Math.abs(z - pier.z) <= 1 : x >= shore) &&
      (water || (sites[2].x - x) ** 2 + (sites[2].z - z) ** 2 >= 1.4 ** 2) &&
      buildings.every(plot => Math.abs(plot.x - x) >= 1.4 || Math.abs(plot.z - z) >= 1.25)
  })
  const cellAt = (x, z) => Math.round((z - MIN_Z) / STEP) * WIDTH + Math.round((x - MIN_X) / STEP)
  const canStand = (x, z) => reachable[cellAt(x, z)] === 1
  const nearest = (x, z) => {
    const index = cellAt(x, z)
    let best = 0
    let distance = Infinity

    if (reachable[index]) {
      return index
    }
    for (let i = 0; i < SIZE; i++) {
      if (reachable[i]) {
        const d = (points[i].x - x) ** 2 + (points[i].z - z) ** 2

        if (d < distance) {
          best = i
          distance = d
        }
      }
    }
    return best
  }
  const settle = person => {
    const { x, z } = points[nearest(person.x, person.z)]

    if (Math.abs(person.x - x) > STEP / 2 || Math.abs(person.z - z) > STEP / 2) {
      person.x = x
      person.z = z
    }
    person.target = null
  }
  const route = (x, z, goalX, goalZ, path, place, append = false) => {
    const end = nearest(goalX, goalZ)
    const start = place ? end : nearest(x, z)
    let tail = 1
    let current = start
    let direction = 0

    if (append === false) {
      path.length = 0
    }
    previous.fill(-1)
    queue[0] = end
    previous[end] = end
    for (let head = 0; head < tail && previous[start] < 0; head++) {
      const cell = queue[head]
      const mask = edges[cell]

      for (let i = 0; i < offsets.length; i++) {
        const next = cell + offsets[i]

        if ((mask & (1 << i)) && previous[next] < 0) {
          previous[next] = cell
          queue[tail++] = next
        }
      }
    }
    while (current !== end) {
      const next = previous[current]

      if (next - current !== direction) {
        path.push(points[current])
        direction = next - current
      }
      current = next
    }
    path.push(points[end])
  }
  // Only keep cells connected to the gathering place, including after construction.
  const origin = points.findIndex(({ x, z }) => x === plaza.x && z === plaza.z)
  let tail = 1

  queue[0] = origin
  reachable[origin] = 1
  for (let head = 0; head < tail; head++) {
    const cell = queue[head]

    for (let i = 0; i < offsets.length; i++) {
      const next = cell + offsets[i]
      const side = points[next]?.x > points[cell].x ? 1 : -1

      if (open[next] && (i < 4 || (open[cell + side] && open[next - side]))) {
        edges[cell] |= 1 << i
        if (reachable[next] === 0) {
          reachable[next] = 1
          queue[tail++] = next
        }
      }
    }
  }
  if (water === false) {
    route(plaza.x - 1.5, plaza.z + 1, pier.edge, pier.z, trail, false)
  }
  return { plots, cabins, route, settle, canStand, trail }
}

export const walkMap = (people, region, water) => {
  const { growth, residents = people } = region ?? {}
  const plots = growth ? growth.level + Number(growth.progress > 0) : 0
  const cabins = water ? Math.min(huts.length, Math.ceil(residents.length / 4)) : huts.length
  const key = growth ?? people
  const cached = maps.get(key)

  if (cached?.plots === plots && cached.cabins === cabins) {
    return cached
  } else {
    const map = createMap(region ?? { water }, plots, cabins)

    maps.set(key, map)
    return map
  }
}
