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

const read = async (refresh, adminId) => {
  const tabs = await chrome.tabs.query({ url: page + '*' })
  const existing = tabs.find(({ url }) => new URL(url).pathname.replace(/\/$/, '') === '/' + account + '/followers')
  const tab = existing ?? await chrome.tabs.create({ url: page + '/', active: false })
  const reread = async () => {
    await chrome.tabs.update(tab.id, { active: true })
    return scan(tab.id)
  }
  const first = await scan(tab.id)

  if (first?.names?.length) {
    const { followers = [] } = await chrome.storage.session.get('followers')
    const result = await verifyFollowers(first, followers, reread)
    const current = await chrome.tabs.get(tab.id).catch(() => null)

    if (adminId && current?.active && current.url?.startsWith(page) && result.attempts.length > 1) {
      await chrome.tabs.update(adminId, { active: true }).catch(() => {})
    }
    const reels = await readReels(account, result.names, refresh).catch(() => null)

    if (result.verified) {
      await chrome.storage.session.set({ followers: result.names })
    }
    return { ...result, reels }
  }
  return first
}

chrome.runtime.onMessageExternal.addListener((message, { url, frameId, tab }, respond) => {
  const { origin, pathname } = new URL(url)

  if (frameId === 0 && ['http://localhost:5173', 'https://followverse.ru'].includes(origin) &&
      ['/admin', '/admin/'].includes(pathname) && message?.type === 'read-followverse-followers') {
    read(message.refresh === true, tab?.id).then(respond, () => respond({ error: 'Проверьте доступ расширения к Instagram и повторите чтение.' }))
    return true
  }
  return false
})
