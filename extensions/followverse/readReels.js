import { collectComments } from './collectComments.js'

const root = 'https://www.instagram.com/'
const maxReels = 6
const cacheMs = 10 * 60 * 1000

export const readReels = async (account, names, refresh = false) => {
  const followers = new Set(names.map(name => name.toLowerCase()))
  const comments = []
  const { reels = {} } = await chrome.storage.session.get('reels')
  const cache = {}
  const profile = root + account + '/'
  const page = profile + 'reels/'
  const { id } = await chrome.tabs.create({ url: page, active: false })
  const scan = async (code, gridPath = '/' + account + '/reels') => {
    const deadline = Date.now() + 12000

    while (Date.now() < deadline) {
      const tab = await chrome.tabs.get(id)
      const path = tab.url && new URL(tab.url).pathname.replace(/\/$/, '')
      const ready = code ? /\/(?:reels?|p)\/([\w-]+)$/.exec(path)?.[1] === code : path === gridPath

      if (tab.status === 'complete' && ready) {
        const [frame] = await chrome.scripting.executeScript({
          target: { tabId: id }, func: collectComments, args: [account, code, maxReels]
        })

        return frame.result ?? null
      }
      await new Promise(resolve => setTimeout(resolve, 400))
    }
    return null
  }
  let total = 0
  let read = 0
  let cached = 0
  let scanned = 0
  let failed = 0

  try {
    const grid = await scan(null).catch(() => null)
    const links = grid?.length ? grid : await chrome.tabs.update(id, { url: profile })
      .then(() => scan(null, '/' + account)).catch(() => null)
    const codes = (links ?? []).slice(0, maxReels)

    failed = links === null ? 1 : 0
    total = codes.length
    for (const code of codes) {
      const url = root + 'reel/' + code + '/'
      const previous = reels[url]

      if (refresh === false && previous && Date.now() - previous.time < cacheMs) {
        cache[url] = previous
        cached++
      } else {
        const rows = await chrome.tabs.update(id, { url }).then(() => scan(code)).catch(() => null)

        if (rows === null) {
          failed++
        } else if (rows.length > 0) {
          cache[url] = { time: Date.now(), rows }
        }
      }
      if (cache[url]) {
        read++
        scanned += cache[url].rows.length
        for (const row of cache[url].rows) {
          if (followers.has(row.name)) {
            comments.push(row)
          }
        }
      }
    }
    await chrome.storage.session.set({ reels: cache }).catch(() => {})
  } finally {
    await chrome.tabs.remove(id).catch(() => {})
  }
  return { comments, total, read, cached, scanned, failed }
}
