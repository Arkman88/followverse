import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { strToU8, zipSync } from 'fflate'

import { collectComments } from '../extensions/followverse/collectComments.js'
import { verifyFollowers } from '../extensions/followverse/verifyFollowers.js'
import { readReels } from '../extensions/followverse/readReels.js'
import { collectFollowers } from '../extensions/followverse/collectFollowers.js'
import manifest from '../extensions/followverse/manifest.json' with { type: 'json' }
import catalogue from '../public/cities.json' with { type: 'json' }
import { commentCities } from '../src/instagram/commentCities.js'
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

  globalThis.document = { querySelector: selector => selector.startsWith('header') ? { textContent: '1 follower' } : dialog }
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
    storage: { session: {
      get: async key => {
        if (key === 'reels') {
          throw new Error('Comments unavailable')
        }
        return {}
      },
      set: async () => {}
    } },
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
        return [{ result: { names: ['mira'], expected: 1 } }]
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
    const names = Array.from({ length: 44 }, (_, i) => 'follower' + i)
    const activated = []
    const results = [{ names: names.slice(0, 17) }, { names, expected: 44 }]

    globalThis.chrome.tabs.update = async (id, { active }) => {
      activated.push(id)
      tabs[0].active = active && id === tabs[0].id
    }
    globalThis.chrome.scripting.executeScript = async ({ target }) => {
      assert.equal(target.tabId, tabs[0].id)
      return [{ result: results.shift() }]
    }
    const sender = { url: 'https://followverse.ru/admin', frameId: 0, tab: { id: 9 } }
    const result = await new Promise(resolve => listener(message, sender, resolve))
    const residents = [...names.slice(0, 14), ...names.slice(17, 31)].map(name => ({ name }))

    assert.deepEqual(result.attempts, [17, 44])
    assert.equal(tabs.length, 1)
    assert.deepEqual(activated, [1, 9])
    assert.equal(planArrivals(names.slice(0, 17), residents).names.length, 3)
    assert.equal(planArrivals(result.names, residents).names.length, 16)
  } finally {
    delete globalThis.chrome
  }
})

test('Comment cities require clear matches and merge repeated mentions of the same city', () => {
  const parse = commentCities(catalogue)

  assert.equal(parse(['Я из Москвы 🔥', 'Москва']).city.id, 524901)
  assert.equal(parse(['Казахстан, Алматы']).city.id, 1526384)
  assert.equal(parse(['Живу в Екатеринбурге']).city.id, 1486209)
  assert.equal(parse(['СПб', 'Питер']).city.id, 498817)
  assert.equal(parse(['Ростов-на-Дону!']).city.id, 501175)
  assert.equal(parse(['из Омска']).city.id, 1496153)
  assert.deepEqual(parse(['@moscow хочу в игру ❤️']).explanations, ['Название города не найдено'])
  for (const texts of [['Nice!'], ['Москва, США'], ['Moscow'], ['Москва', 'Омск'], ['Родился в Уфе, живу в Казани'], ['Я не из Москвы'], ['Москва или Омск']]) {
    const { city, review, explanations } = parse(texts)

    assert.equal(city, null)
    assert.equal(review, true)
    assert.equal(explanations.length, texts.length)
  }
})

const commentWalker = row => {
  const nodes = row.texts.map(({ textContent }) => ({
    textContent, compareDocumentPosition: () => 4, parentElement: { closest: () => null }
  }))

  return { nextNode: () => nodes.shift() }
}

test('Reel reader pairs comment text with its author and ignores duplicate links and captions', async () => {
  const origin = 'https://www.instagram.com'
  const { setTimeout } = globalThis
  const author = { contains: () => false, origin, pathname: '/Alice/', textContent: 'Alice', compareDocumentPosition: () => 4 }
  const parse = commentCities(catalogue)
  const body = { textContent: 'Город Самара бандори' }
  const samples = [['Город Самара бандори', 499099], ['Uzbekistan andijan plssssssss🙌🔥🔥', 1514588]]
  const separator = { ...body, textContent: '•' }
  const age = { textContent: '15 мин.Автор поставил "Нравится"' }
  const querySelectorAll = selector => {
    if (selector === 'time') {
      return [time]
    }
    return selector === 'a[href]' ? [{ ...author, textContent: '' }, author] : []
  }
  const row = { texts: [separator, age, body], querySelectorAll }
  const header = { texts: [separator, age], querySelectorAll, parentElement: row }
  const time = { parentElement: header }
  const link = { origin, pathname: '/followverse_planet/reel/abc/' }

  globalThis.location = { origin, pathname: '/followverse_planet/reels/' }
  globalThis.Node = { DOCUMENT_POSITION_FOLLOWING: 4 }
  globalThis.NodeFilter = { SHOW_TEXT: 4 }
  globalThis.document = { createTreeWalker: commentWalker, querySelectorAll: () => [link, link, { origin, pathname: '/another/reel/def/' }] }
  globalThis.setTimeout = resolve => resolve()
  try {
    assert.deepEqual(await collectComments('followverse_planet', null, 1), ['abc'])
    globalThis.location.pathname = '/reel/abc/'
    globalThis.document.querySelectorAll = selector => selector === 'time' ? [time, time, { parentElement: null }] : []
    for (const [text, id] of samples) {
      body.textContent = text
      const comments = await collectComments('followverse_planet', 'abc')

      assert.deepEqual(comments, [{ name: 'alice', text }])
      assert.equal(parse(comments.map(comment => comment.text)).city.id, id)
    }
    assert.equal(parse(['Город Самара или Омск']).review, true)
    assert.equal(parse(['Uzbekistan Samara please']).city, null)
  } finally {
    globalThis.setTimeout = setTimeout
    delete globalThis.document
    delete globalThis.location
    delete globalThis.NodeFilter
    delete globalThis.Node
  }
})

test('Cached reels are filtered against the current follower list on every request', async () => {
  const rows = [{ name: 'alice', text: 'Омск' }, { name: 'bob', text: 'Казань' }]
  const session = {}
  let url
  let reads = 0

  globalThis.chrome = {
    storage: { session: { get: async () => session, set: async data => Object.assign(session, data) } },
    tabs: {
      create: async options => {
        url = options.url
        return { id: 1 }
      },
      get: async () => ({ url, status: 'complete' }),
      update: async (id, options) => {
        url = options.url
        reads++
      },
      remove: async () => {}
    },
    scripting: { executeScript: async ({ args }) => [{ result: args[1] ? rows : ['abc'] }] }
  }
  try {
    const unrelated = await readReels('followverse_planet', ['alice.1', 'bobby'])
    const first = await readReels('followverse_planet', ['ALICE'])
    const second = await readReels('followverse_planet', ['Bob'])

    assert.deepEqual(unrelated.comments, [])
    assert.deepEqual(first.comments, [rows[0]])
    assert.deepEqual(second.comments, [rows[1]])
    assert.equal(second.cached, 1)
    assert.equal(reads, 1)
    const fresh = await readReels('followverse_planet', ['Bob'], true)

    assert.equal(fresh.cached, 0)
    assert.equal(fresh.scanned, 2)
    assert.equal(reads, 2)
  } finally {
    delete globalThis.chrome
  }
})

test('Every comment retains its own evidence, including ambiguous and partial matches', () => {
  const parse = commentCities(catalogue)
  const { explanations, reason } = parse(['Я из Москвы 🔥', 'СПб', 'из Омска', 'Омск', 'Moscow', 'Люблю Казань'])

  assert.match(explanations[0], /«Москвы».*Москва, RU.*склонений/)
  assert.match(explanations[1], /СПб.*Санкт-Петербург.*вариант/)
  assert.match(explanations[2], /Омска.*Омск.*окончанию/)
  assert.match(explanations[3], /Омск.*точное название/)
  assert.match(explanations[4], /Moscow.*несколько городов/)
  assert.match(explanations[5], /Казань.*только слово/)
  assert.match(reason, /разные города/)
})

test('Reels grid keeps the first code while scrolling through delayed, virtualized rows', async () => {
  const origin = 'https://www.instagram.com'
  const { setTimeout } = globalThis
  const pages = [['/reel/one/'], ['/reels/two', '/p/three/']]
  let page = 0

  globalThis.location = { origin, pathname: '/followverse_planet/reels' }
  globalThis.document = {
    querySelectorAll: () => pages[page].map(pathname => ({ origin, pathname, scrollIntoView: () => {} }))
  }
  globalThis.window = { scrollBy: () => { page++ }, innerHeight: 800 }
  globalThis.setTimeout = resolve => resolve()
  try {
    assert.deepEqual(await collectComments('followverse_planet', null, 3), ['one', 'two', 'three'])
  } finally {
    globalThis.setTimeout = setTimeout
    delete globalThis.window
    delete globalThis.document
    delete globalThis.location
  }
})

test('Closed comment panel opens once and a reply button identifies a comment without a timestamp', async () => {
  const { setTimeout } = globalThis
  const origin = 'https://www.instagram.com'
  const author = { contains: () => false, origin, pathname: '/mira/', textContent: 'Mira', compareDocumentPosition: () => 4 }
  const text = { textContent: 'Я из Москвы' }
  const reply = {
    getAttribute: () => 'Ответить',
    parentElement: {
      texts: [text],
      querySelectorAll: selector => {
        if (selector === 'time') {
          return []
        }
        return selector === 'a[href]' ? [author] : []
      }
    }
  }
  let clicks = 0
  const icon = { getAttribute: () => 'Комментарии', closest: () => ({ click: () => { clicks++ } }) }

  globalThis.location = { origin, pathname: '/p/example/' }
  globalThis.Node = { DOCUMENT_POSITION_FOLLOWING: 4 }
  globalThis.NodeFilter = { SHOW_TEXT: 4 }
  globalThis.document = {
    createTreeWalker: commentWalker,
    querySelectorAll: selector => {
      if (selector === 'time') {
        return []
      }
      return clicks ? [reply] : [icon]
    }
  }
  globalThis.setTimeout = resolve => resolve()
  try {
    assert.deepEqual(await collectComments('followverse_planet', 'example'), [{ name: 'mira', text: 'Я из Москвы' }])
    assert.equal(clicks, 1)
  } finally {
    globalThis.setTimeout = setTimeout
    delete globalThis.location
    delete globalThis.NodeFilter
    delete globalThis.Node
    delete globalThis.document
  }
})

test('A delayed second follower page yields 16 handles and 10 new residents after six duplicates', async () => {
  const origin = 'https://www.instagram.com'
  const names = Array.from({ length: 16 }, (_, i) => 'user' + i)
  const { setTimeout } = globalThis
  const scroller = { scrollTop: 40, clientHeight: 100, scrollHeight: 160 }
  const links = names.map(name => ({ href: origin + '/' + name + '/', textContent: name, parentElement: scroller }))
  let elapsed = 0
  let reachedBottom = false
  const dialog = {
    isConnected: true,
    contains: () => true,
    querySelector: () => null,
    querySelectorAll: selector => {
      if (selector === 'a[href]') {
        return reachedBottom && elapsed >= 5600 ? links : links.slice(0, 12)
      }
      return []
    }
  }

  globalThis.location = { origin, pathname: '/followverse_planet/followers/' }
  globalThis.document = { querySelector: selector => selector.startsWith('header') ? { textContent: '16 подписчиков' } : dialog }
  globalThis.getComputedStyle = () => ({ overflowY: elapsed >= 1600 ? 'auto' : 'visible' })
  globalThis.setTimeout = (resolve, delay) => {
    elapsed += delay
    reachedBottom ||= scroller.scrollTop >= 60
    resolve()
  }
  try {
    const result = await collectFollowers('followverse_planet')
    const plan = planArrivals(result.names, names.slice(0, 6).map(name => ({ name })))

    assert.deepEqual(result.names, names)
    assert.equal(result.timedOut, false)
    assert.equal(plan.names.length, 10)
    assert.equal(plan.duplicates, 6)
  } finally {
    globalThis.setTimeout = setTimeout
    delete globalThis.getComputedStyle
    delete globalThis.location
    delete globalThis.document
  }
})

test('An empty Reels tab falls back to the fixed profile and reads both videos', async () => {
  const profile = 'https://www.instagram.com/followverse_planet/'
  const tabs = []
  let url

  globalThis.chrome = {
    storage: { session: { get: async () => ({}), set: async () => {} } },
    tabs: {
      create: async options => {
        url = options.url
        return { id: 1 }
      },
      get: async () => ({ url, status: 'complete' }),
      update: async (id, options) => {
        url = options.url
        tabs.push(url)
      },
      remove: async () => {}
    },
    scripting: {
      executeScript: async ({ args }) => {
        const [, code] = args
        const result = code ? [{ name: 'alice', text: code }] : url === profile ? ['one', 'two'] : []

        return [{ result }]
      }
    }
  }
  try {
    const result = await readReels('followverse_planet', ['Alice'])

    assert.equal(tabs[0], profile)
    assert.equal(result.read, 2)
    assert.deepEqual(result.comments.map(({ text }) => text), ['one', 'two'])
  } finally {
    delete globalThis.chrome
  }
})

test('Independent reads resolve alternating 12 and 16 handles without trusting the largest list', async () => {
  const full = Array.from({ length: 16 }, (_, i) => 'person' + i)
  const short = full.slice(0, 12)
  const residents = short.slice(0, 6).map(name => ({ name }))
  const retry = [short, full.slice().reverse()]
  const recovered = await verifyFollowers({ names: full }, [], async () => ({ names: retry.shift() }))
  const confirmed = await verifyFollowers({ names: short }, full, async () => ({ names: full, expected: 16 }))
  const restored = await verifyFollowers({ names: short }, full, async () => ({ names: full }))
  const partial = await verifyFollowers({ names: short }, full, async () => ({ names: short }))
  const unfollowed = await verifyFollowers({ names: short, expected: 12 }, full, assert.fail)

  assert.deepEqual(recovered.attempts, [16, 12, 16])
  assert.equal(recovered.verified, true)
  assert.equal(planArrivals(recovered.names, residents).names.length, 10)
  assert.equal(confirmed.verified, true)
  assert.deepEqual(confirmed.names, full)
  assert.deepEqual(restored.attempts, [12, 16])
  assert.equal(restored.verified, true)
  assert.equal(partial.verified, false)
  assert.deepEqual(partial.missing, full.slice(12))
  assert.deepEqual(partial.names, short)
  assert.equal(unfollowed.verified, true)
  assert.deepEqual(unfollowed.names, short)
})

test('Equal totals with different handles do not confirm each other', async () => {
  const result = await verifyFollowers({ names: ['a', 'b'] }, [], async () => ({ names: ['a', 'c'] }))

  assert.equal(result.verified, false)
  assert.deepEqual(result.missing, ['b'])
  assert.deepEqual(result.names, ['a', 'c'])
})

test('Lazy loading requires repeated bottom crossings and waits between 12, 24 and 26 followers', async () => {
  const origin = 'https://www.instagram.com'
  const { setTimeout } = globalThis
  const scroller = { scrollTop: 0, clientHeight: 100, scrollHeight: 240 }
  const names = Array.from({ length: 26 }, (_, i) => 'subscriber' + i)
  const links = names.map(name => ({ href: origin + '/' + name + '/', textContent: name, parentElement: scroller }))
  let visible = 12
  let crossings = 0
  let waiting = 0
  let bottom = false
  let elapsed = 0
  const dialog = {
    isConnected: true,
    contains: () => true,
    querySelector: () => null,
    querySelectorAll: selector => selector === 'a[href]' ? links.slice(0, visible) : []
  }

  globalThis.location = { origin, pathname: '/followverse_planet/followers/' }
  globalThis.document = { querySelector: selector => selector.startsWith('header') ? { textContent: '26 followers' } : dialog }
  globalThis.getComputedStyle = () => ({ overflowY: 'auto' })
  globalThis.setTimeout = (resolve, delay) => {
    const reached = scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight

    elapsed += delay
    assert.ok(elapsed < 60000)
    if (reached && bottom === false) {
      crossings++
      if (crossings % 2 === 0) {
        waiting = 3
      }
    }
    bottom = reached
    if (waiting > 0) {
      waiting--
      if (waiting === 0) {
        visible = Math.min(names.length, visible + 12)
        scroller.scrollHeight = visible * 20
      }
    }
    resolve()
  }
  try {
    const result = await collectFollowers('followverse_planet')
    const plan = planArrivals(result.names, names.slice(0, 6).map(name => ({ name })))

    assert.equal(crossings, 4)
    assert.deepEqual(result.batches, [12, 24, 26])
    assert.deepEqual(result.names, names)
    assert.equal(plan.names.length, 20)
  } finally {
    globalThis.setTimeout = setTimeout
    delete globalThis.getComputedStyle
    delete globalThis.location
    delete globalThis.document
  }
})

test('An unsuccessful second tab still leaves a third attempt to finish reading', async () => {
  const names = Array.from({ length: 26 }, (_, i) => 'subscriber' + i)
  const results = [{ error: 'Нет списка' }, { names, expected: 26 }]
  const result = await verifyFollowers({ names: names.slice(0, 12) }, [], async () => results.shift())

  assert.deepEqual(result.attempts, [12, 'Нет списка', 26])
  assert.deepEqual(result.names, names)
  assert.equal(result.verified, true)
})

test('Rescanning the full list recovers missing rows above the last viewport and excludes existing residents', async () => {
  const origin = 'https://www.instagram.com'
  const { setTimeout } = globalThis
  const scroller = { scrollTop: 0, clientHeight: 100, scrollHeight: 500 }
  const names = Array.from({ length: 38 }, (_, i) => 'reader' + i)
  const links = names.map(name => ({
    href: origin + '/' + name + '/', textContent: name, parentElement: scroller
  }))
  const counter = { querySelector: () => ({ getAttribute: () => '38' }) }
  let bottom = false
  let elapsed = 0
  const dialog = {
    isConnected: true,
    contains: () => true,
    querySelector: () => null,
    querySelectorAll: selector => {
      if (selector === 'a[href]') {
        return bottom && scroller.scrollTop === 0 ? links.slice(28) : links.slice(0, 28)
      }
      return []
    }
  }

  links[28].textContent = '@reader28\u200b'
  links[29].textContent = 'reader29 Verified'
  links[29].querySelectorAll = () => [{ textContent: 'reader29' }]
  globalThis.location = { origin, pathname: '/followverse_planet/followers/' }
  globalThis.document = { querySelector: selector => selector.startsWith('header') ? counter : dialog }
  globalThis.getComputedStyle = () => ({ overflowY: 'auto' })
  globalThis.setTimeout = (resolve, delay) => {
    elapsed += delay
    assert.ok(elapsed < 60000)
    bottom ||= scroller.scrollTop === 400
    resolve()
  }
  try {
    const result = await collectFollowers('followverse_planet')
    const plan = planArrivals(result.names, names.slice(0, 7).map(name => ({ name })))

    assert.equal(result.expected, 38)
    assert.deepEqual(result.batches, [28, 38])
    assert.equal(plan.duplicates, 7)
    assert.equal(plan.names.length, 31)
  } finally {
    globalThis.setTimeout = setTimeout
    delete globalThis.getComputedStyle
    delete globalThis.location
    delete globalThis.document
  }
})
