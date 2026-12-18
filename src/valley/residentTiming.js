// Stable order across moves, reloads and different viewers.
export const residentTiming = id => (Math.imul(id + 1, 0x9e3779b1) >>> 0) / 2 ** 32
