import { createHmac, randomBytes } from 'node:crypto'
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs'

const lifetime = 30 * 86400

export const adminSessions = ({ password, directory }) => {
  const file = directory && directory + '/admin-sessions.json'
  const sessions = new Map(file && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [])
  const name = directory ? '__Host-followverse' : 'followverse-dev'
  const key = token => createHmac('sha256', password).update(token).digest('hex')
  const identify = ({ cookie = '' }) => {
    const item = cookie.split(/;\s*/).find(value => value.startsWith(name + '='))

    return password && item ? key(item.slice(name.length + 1)) : undefined
  }
  const persist = (token, seconds) => {
    if (file) {
      writeFileSync(file + '.tmp', JSON.stringify([...sessions]), { mode: 0o600, flush: true })
      renameSync(file + '.tmp', file)
    }
    return `${name}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${seconds}${directory ? '; Secure' : ''}`
  }
  const active = headers => sessions.get(identify(headers)) > Date.now()
  const login = headers => {
    const token = randomBytes(32).toString('base64url')
    const now = Date.now()

    sessions.delete(identify(headers))
    for (const [id, expiry] of sessions) {
      if (expiry <= now || sessions.size >= 64) {
        sessions.delete(id)
      }
    }
    sessions.set(key(token), now + lifetime * 1000)
    return persist(token, lifetime)
  }
  const logout = headers => {
    if (sessions.delete(identify(headers))) {
      return persist('', 0)
    }
    return undefined
  }

  return { active, login, logout }
}
