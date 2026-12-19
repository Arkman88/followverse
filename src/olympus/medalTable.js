import { medalStandings } from './medalStandings.js'

export const medalTable = (panel, people) => {
  const table = panel.querySelector('table')
  const body = table.querySelector('tbody')
  const empty = panel.querySelector('details p')
  let displayed

  return (record, program, awarded) => {
    const key = awarded ? record : record?.previousMedals ?? null

    if (key !== displayed) {
      const previous = record?.previousMedals ?? []
      const totals = awarded ? medalStandings(previous, program.standings) : previous
      const rows = totals.map(({ id, medals }, index) => {
        const row = document.createElement('tr')
        const name = document.createElement('th')

        name.scope = 'row'
        name.textContent = (index + 1) + '. @' + people[id].name
        row.append(name)
        for (const count of medals) {
          row.insertCell().textContent = String(count)
        }
        return row
      })

      body.replaceChildren(...rows)
      table.hidden = rows.length === 0
      empty.hidden = rows.length > 0
      displayed = key
    }
  }
}
