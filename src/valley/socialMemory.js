export const socialMemory = (region, saved) => {
  const { residents } = region
  const memory = saved ?? { bonds: [], events: [] }
  const members = new Map(residents.map(person => [person.id, person]))
  const { bonds, events, dance } = memory

  if (region.remote && region.social) {
    for (const { a, b, gifts } of bonds) {
      const first = members.get(a)
      const previous = first?.contacts.get(b)

      if (previous && gifts > previous.gifts) {
        first.pendingGifts.add(b)
      }
    }
  }
  for (const person of residents) {
    person.contacts.clear()
  }
  for (const bond of bonds) {
    const { a, b, meetings, gifts } = bond
    const first = members.get(a)
    const second = members.get(b)

    if (first && second && first !== second && first.contacts.has(b) === false &&
      Number.isSafeInteger(meetings) && meetings > 0 && Number.isSafeInteger(gifts) && gifts >= 0) {
      first.contacts.set(b, bond)
      second.contacts.set(a, bond)
    } else {
      throw new Error('Invalid settlement relationship')
    }
  }
  if (dance && (members.has(dance.author) === false || dance.learned.includes(dance.author) === false ||
    dance.learned.some(id => members.has(id) === false))) {
    throw new Error('Invalid dance tradition')
  }
  if (Array.isArray(events) && events.every(({ ids, text, at }) =>
    Array.isArray(ids) && ids.every(id => members.has(id)) && typeof text === 'string' && Number.isFinite(at))) {
    region.social = memory
    region.socialDirty = false
  } else {
    throw new Error('Invalid settlement history')
  }
}
