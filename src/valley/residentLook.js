import { residentSeed } from './residentSeed.js'

const hides = [0xb67846, 0x95613a, 0x865337, 0xc88f55, 0xa05934]
const paleHides = [0xcba16b, 0xe3c48a, 0xc69968, 0xa58349]
const fur = [0xe0c8a4, 0xb39a78, 0x94816d, 0x83624b]
const pigments = [0xa53922, 0xf4e2bb, 0x513b32, 0xc65026]

export const residentLook = ({ name, id, water }, { trees = [], dry = 0 }) => {
  const seed = residentSeed(name ?? String(id))
  const [species] = trees
  const cold = water === false && species === 'conifer'
  const palette = cold ? fur : water || dry > .6 ? paleHides : hides

  return {
    id, name, water, cold,
    turn: seed % 2 * Math.PI,
    length: cold ? 1.14 : .92 + (seed >>> 6) % 3 * .08,
    hide: palette[(seed >>> 4) % palette.length],
    paint: pigments[(seed >>> 13) % pigments.length]
  }
}
