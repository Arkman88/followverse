import { strict as assert } from 'node:assert'
import { mkdtempSync, rmSync } from 'node:fs'
import { ServerResponse } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { test } from 'node:test'

import { requireAdmin } from '../server/requireAdmin.js'

const origin = 'https://followverse.ru'
const password = 'example'
const submit = async (authorize, body, cookie, source = origin) => {
  const request = Readable.from([Buffer.from(body)])
  const response = new ServerResponse({ method: 'POST' })

  request.method = 'POST'
  request.socket = { remoteAddress: 'localhost' }
  request.headers = {
    origin: source, cookie, 'content-type': 'application/x-www-form-urlencoded;charset=UTF-8',
    'content-length': Buffer.byteLength(body)
  }
  assert.equal(await authorize(request, response), false)
  return response
}

test('Admin sessions survive restart, expire after 30 days and are revoked on logout or password change', async t => {
  const directory = mkdtempSync(join(tmpdir(), 'followverse-'))
  const config = { origin, password, directory }
  const { authorize, active } = requireAdmin(config)
  const get = async headers => {
    const response = new ServerResponse({ method: 'GET' })
    const allowed = await authorize({ method: 'GET', headers }, response)

    assert.equal(response.getHeader('Cache-Control'), 'no-store')
    assert.equal(response.hasHeader('WWW-Authenticate'), false)
    return allowed
  }

  t.after(() => rmSync(directory, { recursive: true }))
  t.mock.timers.enable({ apis: ['Date'], now: Date.now() })
  assert.equal(await get({}), false)
  assert.equal(active({ authorization: 'Basic ' + Buffer.from('admin:example').toString('base64') }), false)
  for (const action of ['logout', 'expiry']) {
    const response = await submit(authorize, 'password=example')
    const header = response.getHeader('Set-Cookie')
    const [cookie] = header.split(';')
    const headers = { cookie }

    assert.equal(response.statusCode, 303)
    assert.match(header, /^__Host-followverse=.*HttpOnly; SameSite=Lax; Max-Age=2592000; Secure$/)
    assert.equal(await get(headers), true)
    assert.equal(requireAdmin(config).active(headers), true)
    assert.equal(requireAdmin({ ...config, password: 'changed' }).active(headers), false)
    if (action === 'logout') {
      const result = await submit(authorize, 'action=logout', cookie)

      assert.match(result.getHeader('Set-Cookie'), /Max-Age=0/)
    } else {
      t.mock.timers.tick(30 * 86400000)
    }
    assert.equal(active(headers), false)
    assert.equal(requireAdmin(config).active(headers), false)
  }
})

test('Login fails closed and limits repeated attempts', async () => {
  const { authorize } = requireAdmin({ origin, password })
  const disabled = requireAdmin({ origin })

  assert.equal((await submit(disabled.authorize, 'password=')).statusCode, 503)
  assert.equal((await submit(authorize, 'password=example', '', 'https://other.example')).statusCode, 403)
  for (let i = 0; i < 5; i++) {
    const result = await submit(authorize, 'password=wrong')

    assert.equal(result.statusCode, 401)
    assert.equal(result.hasHeader('Set-Cookie'), false)
  }
  assert.equal((await submit(authorize, 'password=example')).statusCode, 429)
})
