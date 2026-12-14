import { strict as assert } from 'node:assert'
import { ServerResponse } from 'node:http'
import { test } from 'node:test'

import { requireAdmin } from '../server/requireAdmin.js'

test('Admin access requires the configured credentials and cannot be cached', () => {
  const password = 'example'
  const valid = 'Basic ' + Buffer.from('admin:' + password).toString('base64')
  const wrong = 'Basic ' + Buffer.from('admin:invalid').toString('base64')

  for (const [authorization, secret, status] of [
    [undefined, password, 401],
    [wrong, password, 401],
    [valid, undefined, 503],
    [valid, '', 503],
    [valid, password, 200]
  ]) {
    const response = new ServerResponse({ method: 'GET' })
    const allowed = requireAdmin({ headers: { authorization } }, response, secret)

    assert.equal(allowed, status === 200)
    assert.equal(response.statusCode, status)
    assert.equal(response.hasHeader('WWW-Authenticate'), status === 401)
    assert.equal(response.getHeader('Cache-Control'), 'no-store')
    assert.equal(response.writableEnded, status !== 200)
  }
})
