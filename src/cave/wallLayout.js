export const WALL_COUNT = 10
export const CEILING = WALL_COUNT - 1

export const wallLayout = (total, index) => {
  const wall = index * 3 % WALL_COUNT
  const ceiling = wall === CEILING
  let count = Math.ceil((total - index % WALL_COUNT) / WALL_COUNT)
  let slot = Math.floor(index / WALL_COUNT)
  let left = ceiling ? .25 : .04
  let top = ceiling ? .25 : .24
  let width = 1 - left * 2
  let height = ceiling ? .5 : .64
  let seed = wall + 17
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0

    return seed / 4294967296
  }

  // Split only the patch containing this inscription, keeping neighbours disjoint.
  while (count > 1) {
    const first = Math.max(1, Math.round(count * (.35 + random() * .3)))
    const ratio = (first + (random() - .5) * .28) / count
    const horizontal = width > height * (ceiling ? 1.65 : 2.45) * (.78 + random() * .44)
    const second = slot >= first
    const fraction = second ? 1 - ratio : ratio

    if (horizontal) {
      left += second ? width * ratio : 0
      width *= fraction
    } else {
      top += second ? height * ratio : 0
      height *= fraction
    }
    if (second) {
      slot -= first
      count -= first
      seed += 73
    } else {
      count = first
    }
  }
  return {
    wall,
    x: left + width * (.39 + random() * .22),
    y: top + height * (.39 + random() * .22),
    width: width * .78,
    height: height * .78,
    angle: (random() - .5) * .78
  }
}
