import { residentTiming } from './residentTiming.js'
import { residentSeed } from './residentSeed.js'

const tunics = [0xfff4d7, 0xffe4ad, 0xfff9ef, 0xf3cda4, 0xfff1d5]
const coastal = [0xcce6ed, 0xfdf4d6, 0xe1f4ef, 0xfff2ce]
const wool = [0xe8d7cc, 0xf0e2c4, 0xc2cedf, 0xffe6be]
const pigments = [0xa53922, 0xf4e2bb, 0x513b32, 0xc65026]

export const residentLook = ({ name, id, water }, { trees = [], dry = 0 }) => {
  const seed = residentSeed(name ?? String(id))
  const [species] = trees
  const cold = water === false && species === 'conifer'
  const palette = cold ? wool : water || dry > .6 ? coastal : tunics

  return {
    id, name, water, cold,
    tunicAt: residentTiming(id),
    turn: seed % 2 * Math.PI,
    length: cold ? 1.14 : .92 + (seed >>> 6) % 3 * .08,
    cloth: palette[(seed >>> 4) % palette.length],
    paint: pigments[(seed >>> 13) % pigments.length]
  }
}
