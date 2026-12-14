import { capacity } from '../valley/crowd.js'

export const planArrivals = (tokens, residents) => {
  const occupied = new Set(residents.map(({ name }) => name.toLowerCase()))
  const names = []
  const invalid = []
  const available = capacity - residents.length
  let duplicates = 0

  for (const token of tokens) {
    const name = token.trim().replace(/^@/, '')
    const key = name.toLowerCase()

    if (/^[A-Za-zА-Яа-яЁё0-9_.]{1,30}$/.test(name)) {
      if (occupied.has(key)) {
        duplicates++
      } else {
        occupied.add(key)
        names.push(name)
      }
    } else {
      invalid.push(token)
    }
  }
  return { names, invalid, duplicates, available }
}
