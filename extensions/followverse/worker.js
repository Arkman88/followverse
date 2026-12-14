import { collectFollowers } from './collectFollowers.js'

const account = 'followverse_planet'
const page = 'https://www.instagram.com/' + account + '/followers'
const read = async () => {
  const tabs = await chrome.tabs.query({ url: page + '*' })
  const existing = tabs.find(({ url }) => new URL(url).pathname.replace(/\/$/, '') === '/' + account + '/followers')
  const tab = existing ?? await chrome.tabs.create({ url: page + '/', active: false })
  const deadline = Date.now() + 12000

  while (Date.now() < deadline) {
    const { status, url } = await chrome.tabs.get(tab.id)

    if (status === 'complete' && url?.startsWith(page)) {
      const [frame] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: collectFollowers,
        args: [account]
      })

      return frame.result
    }
    await new Promise(resolve => setTimeout(resolve, 500))
  }
  return { error: 'Войдите в Instagram в соседней вкладке, откройте подписчиков @' + account + ' и нажмите «Повторить».' }
}

chrome.runtime.onMessageExternal.addListener((message, { url, frameId }, respond) => {
  const { origin, pathname } = new URL(url)

  if (frameId === 0 && ['http://localhost:5173', 'https://followverse.ru'].includes(origin) &&
      ['/admin', '/admin/'].includes(pathname) && message?.type === 'read-followverse-followers') {
    read().then(respond, () => respond({ error: 'Проверьте доступ расширения к Instagram и повторите чтение.' }))
    return true
  }
  return false
})
