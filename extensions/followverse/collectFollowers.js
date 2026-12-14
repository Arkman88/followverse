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
  let dialog = document.querySelector('[role="dialog"]')
  let scroller
  let idle = 0

  while (onProfile() && dialog === null && Date.now() - started < 8000) {
    await new Promise(resolve => setTimeout(resolve, 400))
    dialog = document.querySelector('[role="dialog"]')
  }
  const search = dialog?.querySelector('input[type="text"],input[type="search"]')

  if (search?.value.trim()) {
    return { error: 'Очистите поиск в окне подписчиков Instagram и повторите чтение.' }
  }
  if (onProfile() && dialog) {
    while (onProfile() && dialog.isConnected && idle < 4 && Date.now() < deadline) {
      const before = names.size
      const boundary = Array.from(dialog.querySelectorAll('h2,h3,h4,span,[role="heading"]'))
        .find(element => excluded.test(element.textContent.trim()))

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
      if (boundary || (scroller === undefined && names.size > 0)) {
        break
      }
      if (scroller) {
        scroller.scrollTop += Math.max(1, Math.floor(scroller.clientHeight * .85))
      }
      idle = names.size === before ? idle + 1 : 0
      await new Promise(resolve => setTimeout(resolve, 800))
    }
    if (onProfile() && dialog.isConnected && names.size > 0 && (search?.value.trim() ?? '') === '') {
      return { names: [...names], timedOut: Date.now() >= deadline }
    }
  }
  return { error: 'Откройте окно подписчиков @' + account + ' без поиска и дождитесь загрузки ников.' }
}
