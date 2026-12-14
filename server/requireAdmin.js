import { createHash, timingSafeEqual } from 'node:crypto'
import { readFileSync } from 'node:fs'

import { adminSessions } from './adminSessions.js'

const page = readFileSync(new URL('./login.html', import.meta.url), 'utf8')

export const requireAdmin = ({ password, directory, origin }) => {
  const { active, login, logout } = adminSessions({ password, directory })
  const attempts = new Map()
  const digest = value => createHash('sha256').update(value).digest()
  const expected = password && digest(password)
  const authorize = async (request, response) => {
    const { method, headers, socket } = request
    const address = directory ? headers['x-real-ip'] : socket.remoteAddress
    const show = (status, message = '') => {
      response.writeHead(status, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"
      })
      response.end(page.replace('<!--message-->', message))
    }
    const redirect = cookie => {
      if (cookie) {
        response.setHeader('Set-Cookie', cookie)
      }
      response.writeHead(303, { Location: '/admin' })
      response.end()
    }

    response.setHeader('Cache-Control', 'no-store')
    if (expected) {
      if (method === 'GET') {
        if (active(headers)) {
          return true
        }
        show(200)
      } else if (method === 'POST' && headers.origin === origin &&
          headers['content-type']?.split(';')[0].trim().toLowerCase() === 'application/x-www-form-urlencoded' && Number(headers['content-length']) <= 4096) {
        const chunks = []

        try {
          for await (const chunk of request) {
            chunks.push(chunk)
          }
          const form = new URLSearchParams(Buffer.concat(chunks).toString())
          const now = Date.now()

          for (const [ip, { until }] of attempts) {
            if (until <= now) {
              attempts.delete(ip)
            }
          }
          const record = attempts.get(address) ?? { count: 0, until: now + 60000 }

          if (form.get('action') === 'logout') {
            redirect(logout(headers))
          } else if (record.count >= 5) {
            show(429, 'Слишком много попыток. Повторите через минуту.')
          } else if (timingSafeEqual(expected, digest(form.get('password') ?? ''))) {
            const cookie = login(headers)

            attempts.delete(address)
            redirect(cookie)
          } else {
            record.count++
            attempts.set(address, record)
            show(401, 'Неверный пароль. Попробуйте ещё раз.')
          }
        } catch {
          show(503, 'Не удалось сохранить вход. Повторите позже.')
        }
      } else {
        show(403, 'Откройте страницу входа заново.')
      }
    } else {
      show(503, 'Вход временно недоступен.')
    }
    return false
  }

  return { authorize, active }
}
