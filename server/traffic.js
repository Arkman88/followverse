import { DatabaseSync } from 'node:sqlite'

const ONLINE_MS = 90_000
const moscowHour = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Moscow', dateStyle: 'short', timeStyle: 'short'
})

const openDatabase = file => {
  const db = new DatabaseSync(file)

  db.exec(`
    CREATE TABLE IF NOT EXISTS visits (
      hour TEXT NOT NULL, visitor TEXT NOT NULL, hits INTEGER NOT NULL,
      PRIMARY KEY (hour, visitor)
    ) WITHOUT ROWID
  `)
  return db
}

export const traffic = (file = ':memory:') => {
  const db = openDatabase(file)
  const presence = new Map()
  const insert = db.prepare(`
    INSERT INTO visits VALUES (?, ?, 1)
    ON CONFLICT(hour, visitor) DO UPDATE SET hits = hits + 1
  `)
  const counts = "sum(hits) AS hits, count(DISTINCT nullif(visitor, '')) AS visitors"
  const totals = db.prepare(`SELECT ${counts} FROM visits WHERE hour >= ?`)
  const intervals = db.prepare(`
    SELECT substr(hour, 1, ?) AS period, ${counts} FROM visits
    WHERE hour >= ? GROUP BY period ORDER BY period DESC
  `)
  const prune = now => {
    for (const [id, expiry] of presence) {
      if (expiry <= now) {
        presence.delete(id)
      } else {
        break
      }
    }
  }
  const record = (visitor, visit, now = Date.now()) => {
    prune(now)
    if (visitor) {
      presence.delete(visitor)
      presence.set(visitor, now + ONLINE_MS)
    }
    if (visit) {
      insert.run(moscowHour.format(now).slice(0, 13), visitor)
    }
  }
  const report = (days, now = Date.now()) => {
    const since = days ? moscowHour.format(now - (days - 1) * 86400000).slice(0, 10) : ''
    const { hits, visitors } = totals.get(since)

    prune(now)
    return {
      hits: hits ?? 0, visitors, online: presence.size,
      updated: moscowHour.format(now),
      rows: intervals.all(days === 1 ? 13 : 10, since)
    }
  }

  return { record, report, close: () => db.close() }
}
