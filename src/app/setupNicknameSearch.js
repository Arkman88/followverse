import { matchResidents } from './matchResidents.js'

export const setupNicknameSearch = (input, list, people, selectResident) => {
  let matches = []
  let active = -1

  const close = () => {
    active = -1
    matches = []
    list.hidden = true
    list.replaceChildren()
    input.setAttribute('aria-expanded', 'false')
    input.removeAttribute('aria-activedescendant')
  }
  const choose = person => {
    input.value = '@' + person.name
    close()
    input.blur()
    selectResident(person)
  }
  const show = () => {
    close()
    matches = matchResidents(people, input.value)
    if (matches.length > 0) {
      const options = matches.map(person => {
        const option = document.createElement('div')

        option.id = 'nickname-' + person.id
        option.setAttribute('role', 'option')
        option.setAttribute('aria-selected', 'false')
        option.textContent = '@' + person.name
        option.onclick = () => choose(person)
        return option
      })

      list.replaceChildren(...options)
      list.hidden = false
      list.scrollTop = 0
      input.setAttribute('aria-expanded', 'true')
    }
  }

  list.onmousedown = event => event.preventDefault()
  input.oninput = show
  input.onfocus = show
  input.onblur = close
  input.onkeydown = event => {
    const { key, isComposing } = event

    if (isComposing === false && matches.length > 0) {
      if (key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        close()
      } else if (key === 'Enter' && active >= 0) {
        event.preventDefault()
        choose(matches[active])
      } else if (key === 'ArrowDown' || key === 'ArrowUp') {
        const step = key === 'ArrowDown' ? 1 : -1
        const next = active < 0 && step < 0 ? matches.length - 1 : (active + step + matches.length) % matches.length
        const option = list.children[next]

        event.preventDefault()
        list.children[active]?.setAttribute('aria-selected', 'false')
        active = next
        option.setAttribute('aria-selected', 'true')
        input.setAttribute('aria-activedescendant', option.id)
        option.scrollIntoView({ block: 'nearest' })
      }
    }
  }
  return choose
}
