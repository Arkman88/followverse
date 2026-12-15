// Chrome serializes this function into the isolated world of the selected Instagram tab.
export const collectFollowers = async account => {
  const path = '/' + account + '/followers'
  const onProfile = () => location.origin === 'https://www.instagram.com' &&
    location.pathname.toLowerCase().replace(/\/$/, '') === path
  const names = new Set()
  const profile = /^\/([a-z0-9_.]{1,30})\/?$/i
  const excluded = /^(?:suggested for you|suggested accounts|suggestions for you|рекомендации для вас|рекомендации|рекомендуемые аккаунты)$/i
  const started = Date.now()
  const deadline = started + 45000
  const firstRowDeadline = started + 15000
  const searchSelector = 'input[type="text"],input[type="search"]'
  const hasSearch = dialog => Boolean(dialog.querySelector(searchSelector)?.value.trim())
  let scroller
  let idle = 0
  let dialog

  while (onProfile() && Date.now() < deadline) {
    if (names.size === 0) {
      dialog = document.querySelector('[role="dialog"]')
    }

    if (dialog?.isConnected) {
      const before = names.size
      const boundary = Array.from(dialog.querySelectorAll('h2,h3,h4,span,[role="heading"]'))
        .find(element => excluded.test(element.textContent.trim()))

      if (hasSearch(dialog)) {
        return { error: 'Очистите поиск в окне подписчиков Instagram и повторите чтение.' }
      }
      for (const link of dialog.querySelectorAll('a[href]')) {
        const { origin, pathname } = new URL(link.href, location.href)
        const handle = profile.exec(pathname)?.[1]
        const inList = boundary === undefined || (link.compareDocumentPosition(boundary) & Node.DOCUMENT_POSITION_FOLLOWING) > 0

        if (inList && origin === location.origin && handle && link.textContent.trim().toLowerCase() === handle.toLowerCase()) {
          names.add(handle)
          if (scroller === undefined) {
            let parent = link.parentElement

            while (parent && dialog.contains(parent)) {
              if (parent.scrollHeight > parent.clientHeight && /auto|scroll/.test(getComputedStyle(parent).overflowY)) {
                scroller = parent
                break
              }
              parent = parent.parentElement
            }
          }
        }
      }
      if (names.size > 0) {
        idle = names.size === before ? idle + 1 : 0
        if (boundary || scroller === undefined || idle >= 4) {
          return { names: [...names], timedOut: false }
        }
        scroller.scrollTop += Math.max(1, Math.floor(scroller.clientHeight * .85))
      }
    } else if (names.size > 0) {
      break
    }
    if (names.size === 0 && Date.now() >= firstRowDeadline) {
      break
    }
    await new Promise(resolve => setTimeout(resolve, names.size > 0 ? 800 : 400))
  }
  if (onProfile() && dialog?.isConnected && names.size > 0 && hasSearch(dialog) === false) {
    return { names: [...names], timedOut: true }
  }
  return { error: 'Откройте окно подписчиков @' + account + ' без поиска и дождитесь загрузки ников.' }
}
