export const socialMemory = (region, saved) => {
  const { residents, former } = region
  const memory = saved ?? { bonds: [], events: [] }
  const members = new Map(residents.map(person => [person.id, person]))
  const { bonds, events, dance } = memory
  const known = id => members.has(id) || former?.has(id)
  const pairs = new Set()
  const archived = new Map()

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
    const pair = Math.min(a, b) + ':' + Math.max(a, b)

    if (known(a) && known(b) && a !== b && pairs.has(pair) === false &&
      Number.isSafeInteger(meetings) && meetings > 0 && Number.isSafeInteger(gifts) && gifts >= 0) {
      pairs.add(pair)
      if (first && second) {
        first.contacts.set(b, bond)
        second.contacts.set(a, bond)
      } else {
        for (const id of [a, b]) {
          const history = archived.get(id) ?? []

          history.push(bond)
          archived.set(id, history)
        }
      }
    } else {
      throw new Error('Invalid settlement relationship')
    }
  }
  if (dance && (known(dance.author) !== true || dance.learned.includes(dance.author) === false ||
    dance.learned.some(id => known(id) !== true))) {
    throw new Error('Invalid dance tradition')
  }
  if (Array.isArray(events) && events.every(({ ids, text, at }) =>
    Array.isArray(ids) && ids.every(known) && typeof text === 'string' && Number.isFinite(at))) {
    region.archived = archived
    region.social = memory
    region.socialDirty = false
  } else {
    throw new Error('Invalid settlement history')
  }
}
