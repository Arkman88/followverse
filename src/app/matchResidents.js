export const matchResidents = (people, value) => {
  const query = value.trim().replace(/^@/, '').toLowerCase()
  const exact = []
  const prefixes = []
  const partials = []

  if (query) {
    for (const person of people) {
      const key = person.name.toLowerCase()

      if (key === query) {
        exact.push(person)
      } else if (key.startsWith(query)) {
        prefixes.push(person)
      } else if (key.includes(query)) {
        partials.push(person)
      }
    }
  }
  return [...exact, ...prefixes, ...partials]
}
