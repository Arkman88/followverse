// Chrome injects this function without the module scope.
export const collectComments = async (account, code, limit) => {
  const deadline = Date.now() + 8000
  const comments = new Map()
  const codes = new Set()
  const profile = /^\/(?:_u\/)?([a-z0-9_.]{1,30})\/?$/i
  const reel = /^\/(?:([\w.]+)\/)?(?:reels?|p)\/([\w-]+)\/?$/
  const controls = 'button,[role="button"]'
  const reply = /^(?:ответить|reply)$/i
  const metadata = /^(?:\d+\s*(?:сек|мин|ч|дн|нед|мес|г|s|m|h|d|w|mo|y)\.?|нравится(?:[: ]+\d+)?|\d+ likes?|автор|author|изменено|edited|перевести|see translation|подписаться|follow)$/iu
  const liked = /(?:автор поставил|нравится автору|liked by (?:the )?(?:author|creator))/iu
  const open = /^(?:комментировать|комментарии|оставить комментарий|просмотреть все комментарии|comment|comments|view all comments|add a comment)$/i
  const controlText = element => (element.getAttribute('aria-label') || element.textContent).trim()
  let idle = 0
  let scroller
  let opened = false

  while (location.origin === 'https://www.instagram.com' && Date.now() < deadline) {
    const { pathname } = location
    const before = comments.size
    const path = pathname.replace(/\/$/, '')
    const grid = path === '/' + account + '/reels'

    if (code === null && (grid || path === '/' + account)) {
      const links = document.querySelectorAll('main a[href], [role="main"] a[href]')
      let last

      for (const link of links) {
        const match = reel.exec(link.pathname)
        const reelLink = grid || /\/reels?\//.test(link.pathname)

        if (reelLink && match && link.origin === location.origin && (match[1] === undefined || match[1] === account)) {
          codes.add(match[2])
          last = link
        }
      }
      if (codes.size >= limit) {
        break
      }
      last?.scrollIntoView({ block: 'start' })
      window.scrollBy(0, window.innerHeight)
    } else if (code && reel.exec(pathname)?.[2] === code) {
      const times = Array.from(document.querySelectorAll('time'))
      const replies = Array.from(document.querySelectorAll(controls)).filter(element => reply.test(controlText(element)))

      for (const marker of [...times, ...replies]) {
        const isReply = replies.includes(marker)
        let row = marker.parentElement

        while (row && row !== document.body && row.querySelectorAll('time').length <= 1) {
          const links = Array.from(row.querySelectorAll('a[href]')).filter(link =>
            link.origin === location.origin && profile.exec(link.pathname)?.[1].toLowerCase() ===
              link.textContent.trim().replace(/^@/, '').toLowerCase())
          const authors = links.filter(link => link.textContent.trim().startsWith('@') === false)
          const [author] = authors
          const name = author?.textContent.trim().toLowerCase()

          if (authors.length > 1 || name === account) {
            break
          }
          if (author) {
            // A timestamp can sit beside the author, before the actual comment.
            const walker = document.createTreeWalker(row, NodeFilter.SHOW_TEXT)
            const parts = []
            let node = walker.nextNode()

            while (node) {
              const value = node.textContent.trim()
              const afterAuthor = (author.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING) > 0
              const beforeReply = isReply === false ||
                (node.compareDocumentPosition(marker) & Node.DOCUMENT_POSITION_FOLLOWING) > 0
              const control = node.parentElement.closest('a,button,time,svg,[aria-hidden="true"]')

              if (afterAuthor && beforeReply && control === null && author.contains(node) === false &&
                  /[\p{L}\p{N}\p{Extended_Pictographic}]/u.test(value) && metadata.test(value) === false &&
                  liked.test(value) === false && reply.test(value) === false) {
                parts.push(value)
              }
              node = walker.nextNode()
            }
            const text = parts.join(' ')

            if (text && text.length <= 2200) {
              let parent = row.parentElement

              comments.set(name + '\n' + text, { name, text })
              while (scroller === undefined && parent && parent !== document.body) {
                if (parent.scrollHeight > parent.clientHeight && /auto|scroll/.test(getComputedStyle(parent).overflowY)) {
                  scroller = parent
                }
                parent = parent.parentElement
              }
              break
            }
          }
          row = row.parentElement
        }
      }
      if (comments.size > 0) {
        idle = before === comments.size ? idle + 1 : 0
        if (scroller) {
          scroller.scrollTop += Math.floor(scroller.clientHeight * 0.85)
        }
        if (idle >= 4) {
          break
        }
      } else if (opened === false && replies.length === 0) {
        const icon = Array.from(document.querySelectorAll('svg[aria-label],button,[role="button"]'))
          .find(element => open.test(controlText(element)))
        const button = icon?.closest(controls)

        if (button) {
          button.click()
          opened = true
        }
      }
    }
    await new Promise(resolve => setTimeout(resolve, 400))
  }
  return code === null ? [...codes] : [...comments.values()]
}
