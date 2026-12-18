import { districtCrafts } from './districtCrafts.js'
import { districts } from './districts.js'
import { plots } from './layout.js'

const costs = [
  24000, 25000, 26000, 27000, 28000, 30000, 32000, 34000, 36000, 38000,
  40000, 42000, 44000, 46000, 48000, 50000, 52000, 54000, 56000, 58000
]
const colors = [0x35786c, 0xb64934, 0x724938, 0x69713a, 0xbd7621, 0x40596a]

export const settlementPlan = (water, key, initial) => {
  const styles = water ? districts.sea : districts.land
  const lots = plots.slice()
  const hash = Array.from(key).reduce((value, char) => Math.imul(value ^ char.charCodeAt(0), 16777619) >>> 0, 2166136261)
  const [specialty, material, activity, mood] = styles[(hash >>> 4) % styles.length]
  const chore = { x: 2, z: -3, activity, mood }
  const accent = colors[(hash >>> 8) % colors.length]
  const crafts = districtCrafts(water)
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
  for (const { cost, land, sea } of initial) {
    const [name, activity, mood, model] = water ? sea : land
    const plot = plan.length
    const [x, z] = lots[plot]

    plan.push({ cost, x, z, name, activity, mood, model, plot })
  }
  for (const [index, cost] of costs.entries()) {
    const plot = initial.length + index % crafts.length
    const [x, z] = lots[plot]
    const craft = crafts[index % crafts.length]
    const [model] = craft
    const upgraded = index >= crafts.length
    const [name, activity, mood] = craft.slice(upgraded ? 4 : 1)

    plan.push({ cost, x, z, name, activity, mood, model, upgraded, plot })
  }
  return { plan, specialty, material, symbol: (hash >>> 21) % 8, accent, roofSides, chore }
}
