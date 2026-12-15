import { districtCrafts } from './districtCrafts.js'
import { districts } from './districts.js'

const plots = [
  [-1, -2], [5, -3], [8, 0], [5, 5], [-2.7, 0],
  [1, 5], [3, -5.5], [0, 8.5], [6, 8], [-3.6, -8.5],
  [11, -1], [8, -2.5], [0, 2.4], [5.8, 2.4], [3, -10]
]
const thresholds = [
  [55, 240], [60, 260], [65, 280], [70, 300], [75, 320],
  [80, 340], [85, 360], [90, 380], [95, 400], [100, 420],
  [110, 450], [120, 480], [130, 510], [140, 540], [150, 570],
  [165, 600], [180, 630], [200, 660], [225, 700], [250, 750]
]
const colors = [0x35786c, 0xb64934, 0x724938, 0x69713a, 0xbd7621, 0x40596a]

export const settlementPlan = (water, key, initial) => {
  const styles = water ? districts.sea : districts.land
  const lots = plots.slice()
  const hash = Array.from(key).reduce((value, char) => Math.imul(value ^ char.charCodeAt(0), 16777619) >>> 0, 2166136261)
  const [specialty, material, activity, mood, weaving, jewelry, exchange] = styles[(hash >>> 4) % styles.length]
  const chore = { x: 2, z: -3, activity, mood }
  const accent = colors[(hash >>> 8) % colors.length]
  const crafts = districtCrafts(water, weaving, jewelry, exchange)
  const roofSides = [4, 6, 16][(hash >>> 16) % 3]
  const plan = []
  let seed = hash

  for (let i = lots.length - 1; i > 0; i--) {
    const next = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const index = Math.floor(next / 4294967296 * (i + 1))
    const lot = lots[i]

    seed = next
    lots[i] = lots[index]
    lots[index] = lot
  }
  for (const { population, cost, land, sea } of initial) {
    const [name, activity, mood, model] = water ? sea : land
    const plot = plan.length
    const [x, z] = lots[plot]

    plan.push({ population, cost, training: population * 30, x, z, name, activity, mood, model, plot })
  }
  for (const [index, [population, cost]] of thresholds.entries()) {
    const plot = initial.length + index % crafts.length
    const [x, z] = lots[plot]
    const craft = crafts[index % crafts.length]
    const [model] = craft
    const upgraded = index >= crafts.length
    const [name, activity, mood] = craft.slice(upgraded ? 4 : 1)

    plan.push({ population, cost, training: population * 30, x, z, name, activity, mood, model, upgraded, plot })
  }
  return { plan, specialty, material, symbol: (hash >>> 21) % 8, accent, roofSides, chore }
}
