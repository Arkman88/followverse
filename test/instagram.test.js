import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { strToU8, zipSync } from 'fflate'

import { collectFollowers } from '../extensions/followverse/collectFollowers.js'
import manifest from '../extensions/followverse/manifest.json' with { type: 'json' }
import { planArrivals } from '../src/app/planArrivals.js'
import { parseFollowers } from '../src/instagram/parseFollowers.js'
import { readFollowers } from '../src/instagram/readFollowers.js'

test('Instagram ZIP only reads follower pages and excludes existing residents and duplicates', async () => {
  const page = JSON.stringify([{ string_list_data: [{ value: 'ALICE' }] }, { string_list_data: [{ value: 'north_1' }] }])
  const archive = zipSync({
    'connections/followers_and_following/followers_1.json': strToU8(page),
    'connections/followers_and_following/followers_2.json': strToU8(JSON.stringify([
      { string_list_data: [{ href: 'https://www.instagram.com/_u/North_1/' }] },
      { string_list_data: [{ href: 'https://www.instagram.com/bob.2/' }] }
    ])),
    'connections/followers_and_following/following.json': strToU8('private'),
    'messages/inbox/content.json': strToU8('private')
  })
  const tokens = await readFollowers([new File([archive], 'export.zip')])
  const plan = planArrivals(tokens, [{ name: 'alice' }])

  assert.deepEqual(plan.names, ['north_1', 'bob.2'])
  assert.equal(plan.duplicates, 2)
})

test('Instagram accepts multiple follower files but rejects following or damaged data', async () => {
  const files = ['mira', 'alex'].map((name, i) => new File([
    JSON.stringify({ relationships_followers: [{ title: name, string_list_data: [] }] })
  ], 'followers_' + (i + 1) + '.json'))

  assert.deepEqual(await readFollowers(files), ['mira', 'alex'])
  await assert.rejects(readFollowers([new File(['[]'], 'following.json')]))
  assert.throws(() => parseFollowers('{"relationships_following":[]}'))
  assert.throws(() => parseFollowers('[{"string_list_data":[{"value":"<bad>"}]}]'))
  assert.deepEqual(parseFollowers('[]'), [])
})

test('Chrome extension ID used by the admin matches the packaged public key', () => {
  const digest = createHash('sha256').update(Buffer.from(manifest.key, 'base64')).digest('hex')
  const id = digest.slice(0, 32).replace(/./g, digit => String.fromCharCode(97 + parseInt(digit, 16)))
  const client = readFileSync(new URL('../src/instagram/requestFollowers.js', import.meta.url), 'utf8')

  assert.ok(client.includes(id))
})

test('Only the requested profile and links before recommendations contribute handles', async () => {
  const profile = 'followverse_planet'
  const origin = 'https://www.instagram.com'
  const link = (name, position) => ({
    href: origin + '/' + name + '/', textContent: name, compareDocumentPosition: () => position
  })
  const dialog = {
    isConnected: true,
    querySelector: () => null,
    querySelectorAll: selector => selector === 'a[href]'
      ? [link('mira', 4), link('mira', 4), link('suggestion', 2)]
      : [{ textContent: 'Suggested for you' }]
  }

  globalThis.document = { querySelector: () => dialog }
  globalThis.location = { origin, pathname: '/other/followers/' }
  globalThis.Node = { DOCUMENT_POSITION_FOLLOWING: 4 }
  try {
    assert.ok((await collectFollowers(profile)).error)
    globalThis.location.pathname = '/' + profile + '/followers/'
    assert.deepEqual((await collectFollowers(profile)).names, ['mira'])
    dialog.querySelector = () => ({ value: 'partial search' })
    assert.ok((await collectFollowers(profile)).error)
  } finally {
    delete globalThis.document
    delete globalThis.location
    delete globalThis.Node
  }
})

test('A loading dialog can be replaced before the first follower appears', async () => {
  const origin = 'https://www.instagram.com'
  const profile = 'followverse_planet'
  const loading = { isConnected: true, querySelector: () => null, querySelectorAll: () => [] }
  const ready = {
    isConnected: true,
    querySelector: () => null,
    querySelectorAll: selector => selector === 'a[href]' ? [{ href: origin + '/mira/', textContent: 'mira' }] : []
  }
  let elapsed = 0
  const { setTimeout } = globalThis

  globalThis.location = { origin, pathname: '/' + profile + '/followers/' }
  globalThis.document = { querySelector: () => elapsed >= 5000 ? ready : loading }
  globalThis.setTimeout = (resolve, delay) => {
    elapsed += delay
    if (elapsed >= 5000) {
      loading.isConnected = false
    }
    resolve()
  }
  try {
    assert.deepEqual((await collectFollowers(profile)).names, ['mira'])
  } finally {
    globalThis.setTimeout = setTimeout
    delete globalThis.document
    delete globalThis.location
  }
})

test('Extension requests are limited to admin tabs and a fixed Instagram profile', async () => {
  const page = 'https://www.instagram.com/followverse_planet/followers/'
  const message = { type: 'read-followverse-followers' }
  const tabs = []
  const requests = []
  let listener

  globalThis.chrome = {
    runtime: {
      onMessageExternal: { addListener: callback => { listener = callback } }
    },
    tabs: {
      query: async () => tabs,
      create: async ({ url }) => {
        const tab = { id: 1, url, status: 'complete' }

        tabs.push(tab)
        return tab
      },
      get: async () => tabs[0]
    },
    scripting: {
      executeScript: async ({ args, target }) => {
        requests.push({ args, target })
        return [{ result: { names: ['mira'] } }]
      }
    }
  }
  try {
    await import('../extensions/followverse/worker.js')
    for (const url of ['http://localhost:5173/', 'https://other.test/admin', 'http://localhost:5174/admin']) {
      assert.equal(listener(message, { url, frameId: 0 }, assert.fail), false)
    }
    assert.equal(tabs.length, 0)
    for (const url of ['http://localhost:5173/admin', 'https://followverse.ru/admin/']) {
      const result = await new Promise(resolve => listener(message, { url, frameId: 0 }, resolve))

      assert.deepEqual(result.names, ['mira'])
      assert.equal(tabs[0].url, page)
      assert.equal(tabs.length, 1)
      assert.deepEqual(requests.at(-1), { args: ['followverse_planet'], target: { tabId: 1 } })
    }
  } finally {
    delete globalThis.chrome
  }
})
