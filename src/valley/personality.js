const traits = [
  { name: 'Общительный', pause: 24, range: 2.4, gift: 'яблоко', icon: '🍎' },
  { name: 'Застенчивый', pause: 55, range: 1.35, gift: 'цветок', icon: '🌼' },
  { name: 'Щедрый', giftEvery: 2, pause: 34, range: 2, gift: 'корзинку', icon: '🧺' },
  { name: 'Музыкант', music: true, pause: 40, range: 1.9, gift: 'свирель', icon: '🎶' }
]

export const personality = name => {
  let hash = 2166136261

  for (const character of name.toLowerCase()) {
    hash = Math.imul(hash ^ character.codePointAt(0), 16777619)
  }
  return traits[(hash >>> 8) % traits.length]
}
