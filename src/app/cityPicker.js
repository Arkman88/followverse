import { citySearch } from '../geography/citySearch.js'
import { heightAt } from '../geography/heightAt.js'

export const cityPicker = (field, list, hint) => {
  let search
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
    if (selected?.ancient) {
      const [longitude, latitude] = selected.ancient
      const mode = heightAt(longitude, latitude) < 0 ? 'Море · поселение на плотах' : 'Суша · деревня'
      const source = selected.estimated ? 'Оценка по соседним городам · ' : ''

      hint.textContent = source + mode + ' · ≈ ' + latitude.toFixed(1) + '°, ' + longitude.toFixed(1) + '°'
    } else if (selected) {
      hint.textContent = 'Нет реконструкции для этого города. Очистите поле для автоподселения.'
    } else if (query) {
      hint.textContent = search ? 'Выберите город из списка с учётом страны' : 'Загружаю каталог городов…'
    } else {
      hint.textContent = 'Без города место для жителя выберется автоматически'
    }
  }
  const open = async () => {
    if (search === undefined) {
      try {
        const response = await fetch('/cities.json')
        const rows = await response.json()

        search = citySearch(rows)
      } catch {
        hint.textContent = 'Каталог недоступен. Можно заселить без города.'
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
