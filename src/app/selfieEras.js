import { ANTIQUITY_START_MS, TRANSITION_MS } from '../valley/antiquityProgress.js'
import { hut } from '../valley/hut.js'
import { shelter } from '../valley/shelter.js'

const fire = { x: -.86, z: -3.15, scale: .38 }
const left = { x: -1.17, z: -6.6, yaw: .24, radius: 1.12, height: 2.24, variant: 0 }
const right = { x: 1.18, z: -7.1, yaw: -.27, radius: 1.25, height: 2.48, variant: 1 }

// Chronological order. Each building factory uses the valley's dwelling interface.
export const selfieEras = [
  {
    fromMs: -Infinity,
    ground: 0xb69a60,
    fire,
    buildings: [{ ...left, build: hut }, { ...right, build: hut }]
  },
  {
    fromMs: ANTIQUITY_START_MS + TRANSITION_MS / 2,
    ground: 0xc8a574,
    fire,
    buildings: [{ ...left, build: shelter }, { ...right, build: hut }]
  },
  {
    fromMs: ANTIQUITY_START_MS + TRANSITION_MS,
    ground: 0xe2bd8d,
    fire,
    buildings: [{ ...left, build: shelter }, { ...right, build: shelter }]
  }
]
