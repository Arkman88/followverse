export const medalStandings = (previous, standings) => {
  const totals = new Map(previous.map(({ id, medals }) => [id, [...medals]]))

  for (const [place, { id }] of standings.slice(0, 3).entries()) {
    const medals = totals.get(id) ?? [0, 0, 0]

    medals[place]++
    totals.set(id, medals)
  }
  return Array.from(totals, ([id, medals]) => ({ id, medals }))
    .sort((a, b) => b.medals[0] - a.medals[0] || b.medals[1] - a.medals[1] ||
      b.medals[2] - a.medals[2] || a.id - b.id)
}
