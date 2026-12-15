import { strict as assert } from 'node:assert'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import { statistics } from '../server/statistics.js'
import { traffic } from '../server/traffic.js'

test('Повторные загрузки, вкладки и сигналы активности учитываются отдельно', t => {
  const { record, report, close } = traffic()
  const now = Date.parse('2026-12-15T10:00:00Z')

  t.after(close)
  record('a', true, now)
  record('a', true, now)
  record('b', true, now)
  record('', true, now)
  record('a', false, now + 30000)
  assert.equal(report(1, now + 30000).online, 2)
  assert.equal(report(1, now + 91000).online, 1)
  assert.equal(report(1, now + 121000).online, 0)
  assert.equal(report(1, now + 121000).hits, 4)
  assert.equal(report(1, now + 121000).visitors, 2)
})

test('Московская полночь, уникальность за период и чтение базы после перезапуска', t => {
  const directory = mkdtempSync(join(tmpdir(), 'traffic-'))
  const file = join(directory, 'traffic.sqlite')
  const now = Date.parse('2026-12-14T21:00:00Z')
  const day = 86400000
  const first = traffic(file)

  t.after(() => rmSync(directory, { recursive: true }))
  first.record('c', true, now - 30 * day)
  first.record('b', true, now - 7 * day)
  first.record('a', true, now - 1)
  first.record('a', true, now)
  first.close()

  {
    const { report, close } = traffic(file)

    t.after(close)
    assert.equal(report(1, now).online, 0)
    assert.equal(report(1, now).hits, 1)
    assert.equal(report(1, now).rows[0].period, '2026-12-15 00')
    assert.equal(report(7, now).rows.length, 2)
    assert.equal(report(7, now).visitors, 1)
    assert.equal(report(30, now).visitors, 2)
    assert.equal(report(0, now).visitors, 3)
  }
})

test('Сервер отклоняет чужой origin и неверные идентификаторы', async () => {
  const origin = 'http://localhost:5173'
  const { track, show } = statistics({ origin })
  const response = {
    writeHead(status) {
      this.status = status
    },
    end(body) {
      this.body = body
    }
  }
  const headers = { origin, 'x-activity': 'visit', 'x-visitor': 'a'.repeat(32) }

  await track({ method: 'POST', headers: { ...headers, origin: 'https://example.org' } }, response)
  assert.equal(response.status, 403)
  await track({ method: 'POST', headers: { ...headers, 'x-visitor': 'invalid' } }, response)
  assert.equal(response.status, 403)
  await track({ method: 'POST', headers }, response)
  assert.equal(response.status, 204)
  await show(response, '7')
  assert.equal(response.status, 200)
  assert.match(response.body, /Заходы<b>1<\/b>/)
  assert.match(response.body, /Онлайн сейчас<b>1<\/b>/)
})
