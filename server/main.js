import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'

import { requireAdmin } from './requireAdmin.js'
import { statistics } from './statistics.js'
import { world } from './world.js'

const { ADMIN_PASSWORD, STATE_DIRECTORY, PORT = '18644' } = process.env
const { join, importResidents, editCity, editProfession, save, snapshot, tick } = world(STATE_DIRECTORY + '/world.json')
const origin = 'https://followverse.ru'
const { track, show } = statistics({ directory: STATE_DIRECTORY, origin })
const { authorize, active } = requireAdmin({
  password: ADMIN_PASSWORD, directory: STATE_DIRECTORY, origin
})
const arrivals = new Set()
const server = createServer(async (request, response) => {
  const { method, headers, url } = request
  const [path, query] = url.split('?')
  const params = new URLSearchParams(query)
  const offset = Number(params.get('offset'))
  const address = headers['x-real-ip'] ?? request.socket.remoteAddress
  const send = (status, body) => {
    response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    response.end(JSON.stringify(body))
  }

  if (path === '/api/activity') {
    await track(request, response)
  } else if (path === '/admin' || path === '/admin/') {
    if (await authorize(request, response)) {
      if (params.has('stats')) {
        return show(response, params.get('stats'))
      }
      try {
        const page = await readFile('/srv/social-earth/current/index.html')

        response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
        response.end(page)
      } catch {
        send(503, { error: 'Страница недоступна' })
      }
    }
  } else if (path === '/api/world' && Number.isSafeInteger(offset) && offset >= 0) {
    if (method === 'GET') {
      send(200, { ...snapshot(offset), serverMs: Date.now() })
    } else if (method === 'POST' && headers.origin === origin &&
        headers['content-type'] === 'application/json' && Number(headers['content-length']) <= 65536) {
      if (active(headers)) {
        const chunks = []
        let entry

        try {
          for await (const chunk of request) {
            chunks.push(chunk)
          }
          entry = JSON.parse(Buffer.concat(chunks).toString())
        } catch {
          send(400, { error: 'Неверный формат' })
          return
        }
        if (arrivals.has(address)) {
          send(429, { error: 'Повторите через минуту' })
        } else {
          const profession = entry?.action === 'editProfession'
          const editing = profession || entry?.action === 'editCity'
          const { added, error } = editing ? { added: 0, error: profession ? editProfession(entry) : editCity(entry) }
            : Array.isArray(entry?.names) ? importResidents(entry.names)
              : { error: join(entry ?? {}), added: 1 }

          if (error) {
            send(409, { error })
          } else {
            if (editing || added > 0) {
              arrivals.add(address)
            }
            send(added > 0 ? 201 : 200, { ...snapshot(offset), serverMs: Date.now(), added })
          }
        }
      } else {
        send(ADMIN_PASSWORD ? 401 : 503, { error: 'Войдите в управление заново' })
      }
    } else {
      send(403, { error: 'Запрос отклонён' })
    }
  } else {
    send(404, { error: 'Нет такого маршрута' })
  }
})

setInterval(() => tick().catch(console.error), 1000)
setInterval(save, 15000)
setInterval(() => arrivals.clear(), 60000)
process.on('SIGTERM', () => {
  save()
  process.exit(0)
})
server.listen(Number(PORT), '127.0.0.1')
