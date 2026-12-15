import { readFileSync } from 'node:fs'

const template = readFileSync(new URL('./statistics.html', import.meta.url), 'utf8')
const periods = new Map([[1, 'Сегодня'], [7, '7 дней'], [30, '30 дней'], [0, 'Всё время']])
const number = new Intl.NumberFormat('ru-RU')

export const statistics = ({ origin, directory }) => {
  let store
  const load = async () => {
    const { traffic } = await import('./traffic.js')

    store ??= traffic(directory && directory + '/traffic.sqlite')
    return store
  }
  const track = async ({ method, headers }, response) => {
    const visitor = headers['x-visitor'] ?? ''
    const event = headers['x-activity']
    const valid = /^[a-f0-9]{32}$/.test(visitor)

    if (method === 'POST' && headers.origin === origin &&
        ((event === 'visit' && (valid || visitor === '')) || (event === 'presence' && valid))) {
      try {
        const { record } = await load()

        record(visitor, event === 'visit')
        response.writeHead(204)
      } catch (error) {
        console.error(error)
        response.writeHead(503)
      }
    } else {
      response.writeHead(403)
    }
    response.end()
  }
  const show = async (response, range) => {
    try {
      const days = periods.has(Number(range)) && range ? Number(range) : 1
      const { report } = await load()
      const { hits, visitors, online, rows, updated } = report(days)
      const links = Array.from(periods, ([value, label]) =>
        `<a href="/admin?stats=${value}" aria-current="${days === value}">${label}</a>`
      ).join('')
      const body = rows.map(({ period, hits, visitors }) =>
        `<tr><th>${days === 1 ? period.slice(11) + ':00' : period.split('-').reverse().join('.')}</th>
          <td>${number.format(hits)}</td><td>${number.format(visitors)}</td></tr>`
      ).join('')

      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
      response.end(template.replace('@links', links).replace('@updated', updated)
        .replace('@online', number.format(online)).replace('@hits', number.format(hits))
        .replace('@visitors', number.format(visitors)).replace('@period', days === 1 ? 'Час' : 'Дата')
        .replace('@rows', body || '<tr><td colspan="3">За этот период заходов пока нет</td></tr>'))
    } catch (error) {
      console.error(error)
      response.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8' })
      response.end('Статистика временно недоступна')
    }
  }

  return { track, show }
}
