import { cityName } from '../geography/cityName.js'
import { cityPosition } from '../geography/cityPosition.js'

const forms = new Map([
  ['москвы', 'москва'], ['москве', 'москва'], ['питера', 'питер'], ['питере', 'питер'],
  ['санкт-петербурга', 'санкт-петербург'], ['санкт-петербурге', 'санкт-петербург'],
  ['казани', 'казань'], ['уфы', 'уфа'], ['уфе', 'уфа'], ['ростова-на-дону', 'ростов-на-дону'],
  ['ростове-на-дону', 'ростов-на-дону'], ['перми', 'пермь'], ['тюмени', 'тюмень'],
  ['нижнего новгорода', 'нижний новгород'], ['нижнем новгороде', 'нижний новгород']
])
const uncertainWords = new Set(['nice', 'cool', 'super', 'great', 'wow', 'awesome', 'good', 'happy', 'perfect'])
const normalize = text => text.toLowerCase().replaceAll('ё', 'е').replace(/[–—‑]/g, '-').trim()

export const commentCities = rows => {
  const position = cityPosition(rows)
  const index = new Map()
  const countries = new Map()
  const languages = ['ru', 'en'].map(language => new Intl.DisplayNames(language, { type: 'region' }))
  const moscow = rows.find(([id]) => id === 524901)

  for (const row of rows) {
    const [id, name, country, , , , aliases] = row
    const variants = [name, ...aliases.split('|')]

    if (id === 1514588) {
      variants.push('Andijan')
    }
    if (countries.has(country) === false && /^[A-Z]{2}$/.test(country)) {
      countries.set(country, languages.map(language => normalize(language.of(country))))
    }

    for (const variant of variants) {
      const key = normalize(variant)
      const previous = index.get(key)

      if (key.length >= 3) {
        index.set(key, previous === undefined || previous === row ? row : null)
      }
    }
  }

  if (moscow) {
    index.set('москва', moscow)
  }

  return texts => {
    const matches = new Map()
    const explanations = []
    let review = false

    for (const text of texts) {
      const normalized = normalize(text)
      const notes = []
      const parts = text.replace(/@[\w.]+/g, '').split(/[,;!?./|\n]+|\s+(?:или|и|но|а)\s+/iu)

      for (const part of parts) {
        const phrase = normalize(part).replace(/[^\p{L}\p{N} -]/gu, ' ').trim().replace(/\s+/g, ' ')
        const [, context = '', prefix, place = ''] = /^(?:(.*? )?(из|в|город|г) )?(.+)$/.exec(phrase) ?? []
        const mention = place.replace(/^города? /, '')
        const key = forms.get(mention) ?? mention
        const base = prefix && /[бвгджзклмнпрстфхцчшщ][ае]$/.test(key) ? key.slice(0, -1) : key
        const lookup = index.has(key) ? key : base
        const row = index.get(lookup)
        const words = part.match(/[\p{L}\p{N}‑–—-]+/gu) ?? []
        const fragment = '«' + words.slice(-mention.split(' ').length).join(' ') + '»'

        if (row) {
          const explicit = /^(?:я |я живу |живу |родом |я родом |привет |мой |родился |родилась |)$/.test(context)
          const foreignMoscow = row[0] === 524901 && /сша|айдахо|idaho|usa|🇺🇸/u.test(normalized)
          const [id, name, country] = row
          const title = cityName({ id, name })
          const label = title + ', ' + country
          const method = forms.has(mention) ? 'словарь склонений'
            : lookup !== key ? 'подбор по окончанию'
              : lookup === normalize(title) || lookup === normalize(name) ? 'точное название' : 'вариант названия из каталога'
          const reason = uncertainWords.has(key) ? 'слово может быть обычной репликой'
            : foreignMoscow ? 'есть указание на США'
              : prefix && explicit === false ? 'неясно, живёт ли автор в этом городе' : ''
          const rule = id === 524901 && lookup === 'москва' ? ' · по умолчанию Москва в России' : ''

          matches.set(id, { row, label })
          notes.push(fragment + ' → ' + label + ' · ' + method + rule + (reason ? ' · ' + reason : ''))
          if (reason) {
            review = true
          }
        } else if (row === null) {
          notes.push(fragment + ' · несколько городов с таким названием')
          review = true
        } else {
          for (const [offset, word] of words.entries()) {
            const token = normalize(word)
            const candidate = index.get(forms.get(token) ?? token)

            if (candidate) {
              const [id, name, country] = candidate
              const preceding = normalize(words.slice(0, offset).join(' '))
              const declared = /^(?:мой )?(?:город|г)(?: -)?$/.test(preceding)
              const region = countries.get(country)?.includes(preceding)
              const label = cityName({ id, name }) + ', ' + country

              if ((declared || region) && uncertainWords.has(token) === false) {
                const method = declared ? 'название после слова «город»' : 'название и страна совпали с каталогом'

                matches.set(id, { row: candidate, label })
                notes.push('«' + word + '» → ' + label + ' · ' + method)
              } else {
                notes.push('«' + word + '» → ' + label + ' · совпало только слово в тексте')
                review = true
              }
            } else if (candidate === null) {
              notes.push('«' + word + '» · несколько городов с таким названием')
              review = true
            }
          }
        }
      }
      explanations.push(notes.length ? notes.join('\n') : 'Название города не найдено')
    }
    if (matches.size === 1 && review === false) {
      const [{ row, label }] = matches.values()
      const [id, name] = row
      const city = { id, name, label, ...position(row) }

      if (city.ancient) {
        return { city, review: false, explanations }
      }
      return { city: null, review: true, explanations, reason: 'Нет координат для заселения' }
    }
    const reason = matches.size > 1 ? 'Указаны разные города. Выберите один.' : ''

    return { city: null, review: review || matches.size > 1, explanations, reason }
  }
}
