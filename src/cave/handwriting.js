const hands = [
  '"Bradley Hand", "Segoe Print", cursive',
  '"Chalkboard SE", "Comic Sans MS", sans-serif',
  '"Chalkduster", "Segoe Print", fantasy',
  '"Marker Felt", "Comic Sans MS", cursive',
  '"Noteworthy", "Segoe Script", cursive',
  '"Comic Sans MS", "Chalkboard", sans-serif'
]
const pigments = ['#170f0c', '#211812', '#1d1918', '#24140e', '#160e09', '#692618', '#ffd08a', '#ffe7be']

export const handwriting = name => {
  let seed = 2166136261
  const random = () => {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5

    return (seed >>> 0) / 4294967296
  }

  for (const letter of name) {
    seed = Math.imul(seed ^ letter.codePointAt(0), 16777619)
  }
  const pigment = Math.floor(random() * pigments.length)

  return {
    color: pigments[pigment],
    pale: pigment >= 6,
    family: hands[Math.floor(random() * hands.length)],
    weight: random() < .55 ? 700 : 400,
    slant: random() * .44 - .31,
    pressure: .012 + random() * .04,
    spacing: .025 + random() * .09,
    letters: Array.from('@' + name, letter => ({
      letter,
      angle: (random() - .5) * .19,
      offset: (random() - .5) * .12,
      stretch: .91 + random() * .18
    }))
  }
}
