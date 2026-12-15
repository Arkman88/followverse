import { verifyFollowers } from './verifyFollowers.js'
import { readReels } from './readReels.js'
import { collectFollowers } from './collectFollowers.js'

const account = 'followverse_planet'
const page = 'https://www.instagram.com/' + account + '/followers'
const scan = async id => {
  const deadline = Date.now() + 12000

  while (Date.now() < deadline) {
    const { status, url } = await chrome.tabs.get(id)

    if (status === 'complete' && url?.startsWith(page)) {
      const [{ result }] = await chrome.scripting.executeScript({
        target: { tabId: id },
        func: collectFollowers,
        args: [account]
      })

      return result
    }
    await new Promise(resolve => setTimeout(resolve, 500))
  }
  return { error: 'Войдите в Instagram в соседней вкладке, откройте подписчиков @' + account + ' и нажмите «Повторить».' }
}

const reread = async active => {
  const { id } = await chrome.tabs.create({ url: page + '/', active })

  try {
    return await scan(id)
  } finally {
    await chrome.tabs.remove(id).catch(() => {})
  }
}

const read = async (refresh, local) => {
  const tabs = await chrome.tabs.query({ url: page + '*' })
  const existing = tabs.find(({ url }) => new URL(url).pathname.replace(/\/$/, '') === '/' + account + '/followers')
  const tab = existing ?? await chrome.tabs.create({ url: page + '/', active: false })
  const first = await scan(tab.id)

  if (first?.names?.length) {
    const { followers = [] } = await chrome.storage.session.get('followers')
    const result = await verifyFollowers(first, followers, () => reread(local))
    const reels = await readReels(account, result.names, refresh).catch(() => null)

    if (result.verified) {
      await chrome.storage.session.set({ followers: result.names })
    }
    return { ...result, reels }
  }
  return first
}

chrome.runtime.onMessageExternal.addListener((message, { url, frameId }, respond) => {
  const { origin, pathname } = new URL(url)

  if (frameId === 0 && ['http://localhost:5173', 'https://followverse.ru'].includes(origin) &&
      ['/admin', '/admin/'].includes(pathname) && message?.type === 'read-followverse-followers') {
    read(message.refresh === true, origin === 'http://localhost:5173').then(respond, () => respond({ error: 'Проверьте доступ расширения к Instagram и повторите чтение.' }))
    return true
  }
  return false
})
