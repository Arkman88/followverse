import { citySearch } from '../geography/citySearch.js'
import { heightAt } from '../geography/heightAt.js'

let search

export const cityPicker = (field, list, hint, onEdit) => {
  let options = []
  let selected = null

  const refresh = () => {
    const query = field.value.trim()
    const chosen = options.find(({ option }) => option === query)

    selected = chosen ?? null
    if (search && chosen === undefined) {
      const results = search(query)

      selected = results.exact
      options = results.options
      list.replaceChildren(...options.map(({ option }) => new Option(option, option)))
    }
    if (selected?.ancient && onEdit) {
      hint.textContent = selected.label + ' · Житель останется в своём поселении.'
    } else if (selected?.ancient) {
      const [longitude, latitude] = selected.ancient
      const mode = heightAt(longitude, latitude) < 0 ? 'Море · поселение на плотах' : 'Суша · деревня'
      const source = selected.estimated ? 'Оценка по соседним городам · ' : ''

      hint.textContent = source + mode + ' · ≈ ' + latitude.toFixed(1) + '°, ' + longitude.toFixed(1) + '°'
    } else if (selected) {
      hint.textContent = onEdit ? 'Нет координат. Выберите другой город.' : 'Нет реконструкции для этого города. Очистите поле для автоподселения.'
    } else if (query) {
      hint.textContent = search ? 'Выберите город из списка с учётом страны' : 'Загружаю каталог городов…'
    } else {
      hint.textContent = onEdit ? 'Поселение, связи и прогресс сохранятся.' : 'Без города место для жителя выберется автоматически'
    }
    if (onEdit) {
      onEdit(selected?.ancient ? selected : null)
    }
  }
  const open = async () => {
    if (search === undefined) {
      try {
        const response = await fetch('/cities.json')
        const rows = await response.json()

        search = citySearch(rows)
      } catch {
        hint.textContent = onEdit ? 'Каталог недоступен. Попробуйте позже.' : 'Каталог недоступен. Можно заселить без города.'
        return
      }
    }
    if (field.hidden === false) {
      refresh()
    }
  }
  const read = () => {
    refresh()
    if (field.value.trim() === '') {
      return null
    }
    return selected?.ancient ? selected : undefined
  }

  field.oninput = refresh
  return { open, read }
}
