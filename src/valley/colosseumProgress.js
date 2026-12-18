export const COLOSSEUM_BLOCKS = 500000

export const colosseumProgress = regions => {
  let blocks = 0

  for (const { growth } of regions) {
    blocks += growth.colosseum
  }
  return Math.min(blocks, COLOSSEUM_BLOCKS)
}
