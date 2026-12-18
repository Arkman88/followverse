import { citySearch } from '../geography/citySearch.js'
import { commentCities } from '../instagram/commentCities.js'

export const followerReview = (panel, refresh) => {
  const filter = panel.querySelector('input')
  const list = panel.querySelector('.follower-list')
  const suggestions = panel.querySelector('datalist')
  const cities = new Map()
  const pending = new Set()
  const rows = new Map()
  let search
  let parse

  const clear = () => {
    cities.clear()
    pending.clear()
    rows.clear()
    list.replaceChildren()
    suggestions.replaceChildren()
    filter.checked = false
  }
  const load = (names, comments, catalogue) => {
    const grouped = new Map()

    clear()
    if (catalogue) {
      search ??= citySearch(catalogue)
      parse ??= commentCities(catalogue)
    }
    for (const { name, text } of comments) {
      const key = name.toLowerCase()
      const texts = grouped.get(key) ?? new Set()

      texts.add(text)
      grouped.set(key, texts)
    }
    for (const name of names) {
      const texts = [...(grouped.get(name.toLowerCase()) ?? [])]
      const { city, review, explanations = [], reason } = parse?.(texts) ?? {}
      const row = document.createElement('div')
      const author = document.createElement('div')
      const detail = document.createElement('small')
      const decision = document.createElement('small')
      const field = document.createElement('input')
      const reset = document.createElement('button')
      const remove = document.createElement('button')
      const update = (selected, unresolved) => {
        if (selected?.ancient) {
          cities.set(name, selected)
        } else {
          cities.delete(name)
        }
        if (unresolved) {
          pending.add(name)
        } else {
          pending.delete(name)
        }
        field.setAttribute('aria-invalid', String(Boolean(unresolved)))
        field.placeholder = unresolved ? 'Проверьте город' : 'Случайный город'
      }
      let options = []

      author.textContent = '@' + name
      for (const [index, text] of texts.entries()) {
        const note = document.createElement('span')

        note.textContent = explanations[index] ?? 'Каталог недоступен, город не проверен'
        detail.append(document.createTextNode(text), note)
      }
      if (texts.length === 0) {
        detail.textContent = 'Нет загруженных комментариев'
      }
      decision.textContent = reason || (review ? 'Проверьте совпадение' : '')
      author.append(detail, decision)
      field.setAttribute('aria-label', 'Город @' + name)
      field.setAttribute('list', suggestions.id)
      field.autocomplete = 'off'
      field.disabled = search === undefined
      field.value = city?.label ?? ''
      update(city, review)
      field.onfocus = () => {
        suggestions.replaceChildren()
        field.select()
      }
      field.oninput = () => {
        const query = field.value.trim()
        const chosen = options.find(({ option }) => option === query)
        const results = chosen ? { exact: chosen, options: [] } : search(query)

        const unresolved = query.length > 0 && Boolean(results.exact?.ancient) === false

        options = results.options
        suggestions.replaceChildren(...options.map(({ option }) => new Option(option, option)))
        decision.textContent = unresolved ? 'Выберите город из списка' : query ? 'Выбрано вручную' : 'Город убран вручную'
        update(results.exact, unresolved)
        refresh()
      }
      field.onblur = () => {
        const selected = cities.get(name)

        if (selected) {
          field.value = selected.label
        }
        row.hidden = filter.checked && pending.has(name) === false
      }
      reset.textContent = 'Случайный город'
      reset.onclick = () => {
        field.value = ''
        decision.textContent = 'Город убран вручную'
        update(null, false)
        row.hidden = filter.checked
        refresh()
      }
      remove.textContent = '×'
      remove.setAttribute('aria-label', 'Убрать @' + name)
      remove.onclick = () => {
        rows.delete(name)
        cities.delete(name)
        pending.delete(name)
        row.remove()
        refresh()
      }
      row.append(author, field, reset, remove)
      rows.set(name, row)
      list.append(row)
    }
  }

  filter.onchange = () => {
    for (const [name, row] of rows) {
      row.hidden = filter.checked && pending.has(name) === false
    }
  }
  return { cities, pending, rows, clear, load }
}
