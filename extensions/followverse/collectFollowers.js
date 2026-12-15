// Chrome serializes this function into the isolated world of the selected Instagram tab.
export const collectFollowers = async account => {
  const path = '/' + account + '/followers'
  const onProfile = () => location.origin === 'https://www.instagram.com' &&
    location.pathname.toLowerCase().replace(/\/$/, '') === path
  const names = new Map()
  const batches = []
  const profile = /^\/(?:_u\/)?([a-z0-9_.]{1,30})\/?$/i
  const excluded = /^(?:suggested for you|suggested accounts|suggestions for you|рекомендации для вас|рекомендации|рекомендуемые аккаунты)$/i
  const started = Date.now()
  const deadline = started + 60000
  const firstRowDeadline = started + 15000
  const searchSelector = 'input[type="text"],input[type="search"]'
  const hasSearch = dialog => Boolean(dialog.querySelector(searchSelector)?.value.trim())
  const seenScrollers = new WeakSet()
  const waitChecks = 5
  const bottomPasses = 3
  let passes = 0
  let height = 0
  let expected
  let idle = 0
  let dialog

  while (onProfile() && Date.now() < deadline) {
    const counter = document.querySelector('header a[href="' + path + '/"],header a[href="' + path + '"]')
    const count = counter?.textContent?.trim().match(/^(?:подписчики|followers)?\s*(\d+)\s*(?:подписчик(?:а|ов)?|followers?)?$/i)

    dialog = document.querySelector('[role="dialog"]')
    if (count) {
      expected = Number(count[1])
    }

    if (dialog?.isConnected) {
      const before = names.size
      const boundary = Array.from(dialog.querySelectorAll('h2,h3,h4,span,[role="heading"]'))
        .find(element => excluded.test(element.textContent.trim()))
      let scroller
      let last

      if (hasSearch(dialog)) {
        return { error: 'Очистите поиск в окне подписчиков Instagram и повторите чтение.' }
      }
      for (const link of dialog.querySelectorAll('a[href]')) {
        const { origin, pathname } = new URL(link.href, location.href)
        const handle = profile.exec(pathname)?.[1]
        const inList = boundary === undefined || (link.compareDocumentPosition(boundary) & Node.DOCUMENT_POSITION_FOLLOWING) > 0

        if (inList && origin === location.origin && handle && link.textContent.trim().toLowerCase() === handle.toLowerCase()) {
          names.set(handle.toLowerCase(), handle)
          last = link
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
        const rewind = scroller !== undefined && seenScrollers.has(scroller) === false
        const atEnd = scroller === undefined || scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1
        const loading = dialog.querySelector('[role="progressbar"],[aria-busy="true"]')
        const currentHeight = scroller?.scrollHeight ?? 0
        const grew = names.size > before || currentHeight > height
        const step = Math.max(1, Math.floor((scroller?.clientHeight ?? 0) * .8))

        if (names.size > before) {
          batches.push(names.size)
        }
        height = currentHeight
        if (grew || rewind) {
          passes = 0
        }
        idle = atEnd && rewind === false && grew === false && loading === null ? idle + 1 : 0
        if (names.size === expected) {
          return { names: [...names.values()], expected, batches, timedOut: false }
        }
        if (rewind) {
          seenScrollers.add(scroller)
          scroller.scrollTop = 0
        } else if (idle >= waitChecks) {
          // Re-enter the lazy-load threshold even when scrollTop is already at its maximum.
          passes++
          idle = 0
          if (passes >= bottomPasses && (expected === undefined || names.size >= expected)) {
            return { names: [...names.values()], expected, batches, timedOut: false }
          }
          if (scroller) {
            scroller.scrollTop = Math.max(0, scroller.scrollTop - step)
          } else {
            last?.scrollIntoView?.({ block: 'start' })
          }
        } else if (scroller && atEnd === false) {
          scroller.scrollTop = Math.min(scroller.scrollTop + step, scroller.scrollHeight - scroller.clientHeight)
        } else if (scroller === undefined) {
          last?.scrollIntoView?.({ block: 'end' })
        }
      }
    }
    if (names.size === 0 && Date.now() >= firstRowDeadline) {
      break
    }
    await new Promise(resolve => setTimeout(resolve, names.size > 0 ? 800 : 400))
  }
  if (onProfile() && dialog?.isConnected && names.size > 0 && hasSearch(dialog) === false) {
    return { names: [...names.values()], expected, batches, timedOut: true }
  }
  return { error: 'Откройте окно подписчиков @' + account + ' без поиска и дождитесь загрузки ников.' }
}
