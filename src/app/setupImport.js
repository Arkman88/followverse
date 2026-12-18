import { reelReport } from '../instagram/reelReport.js'
import { requestFollowers } from '../instagram/requestFollowers.js'
import { followerReview } from './followerReview.js'
import { people, settleMany } from './population.js'
import { planArrivals } from './planArrivals.js'
import { shared } from './sharedWorld.js'

export const setupImport = (open, synchronize, showArrival) => {
  const dialog = document.querySelector('#import-residents')
  const title = dialog.querySelector('#import-title')
  const help = dialog.querySelector('#import-help')
  const manualHelp = help.textContent.trim()
  const instagram = document.querySelector('#open-instagram')
  const source = dialog.querySelector('#instagram-source')
  const info = dialog.querySelector('#instagram-info')
  const retry = dialog.querySelector('#retry-instagram')
  const picker = dialog.querySelector('#instagram-export')
  const input = dialog.querySelector('textarea')
  const preview = dialog.querySelector('.import-preview')
  const status = dialog.querySelector('.import-status')
  const submit = dialog.querySelector('#confirm-import')
  const close = dialog.querySelector('#close-import')
  const panel = dialog.querySelector('#follower-review')
  let catalogue
  let loading = false
  let generation = 0

  const refresh = () => {
    const tokens = source.hidden ? input.value.split(/[\s,;]+/).filter(Boolean) : [...review.rows.keys()]
    const { names, duplicates, invalid, available } = planArrivals(tokens, people)
    const errors = invalid.length ? ' · Ошибки в списке — ' + invalid.slice(0, 4).join(', ') : ''
    const limit = names.length > available ? ' · Свободных мест — ' + available : ''
    const repeats = source.hidden || duplicates > 0 ? ' · Повторов — ' + duplicates : ''
    const assigned = names.filter(name => review.cities.has(name)).length
    const pending = names.filter(name => review.pending.has(name)).length
    const summary = source.hidden ? '' : ' · С городом — ' + assigned + ' · Проверить — ' + pending +
      ' · Случайный город — ' + (names.length - assigned - pending)

    preview.textContent = source.hidden ? names.map(name => '@' + name).join(', ') : ''
    status.textContent = 'Новых — ' + names.length + repeats + errors + limit + summary
    submit.disabled = loading || pending > 0 || names.length === 0 || names.length > available || invalid.length > 0
    return names
  }

  const review = followerReview(panel, refresh)
  const load = async (files, refreshComments = false) => {
    const current = ++generation

    review.clear()
    loading = true
    input.value = ''
    input.disabled = true
    retry.disabled = true
    picker.disabled = true
    info.textContent = files ? 'Читаю файлы на устройстве…' : 'Сверяю список подписчиков и читаю комментарии. Может понадобиться до трёх чтений…'
    refresh()
    try {
      let result

      if (files) {
        const { readFollowers } = await import('../instagram/readFollowers.js')

        result = { names: await readFollowers(files) }
      } else {
        result = await requestFollowers(refreshComments)
      }

      if (current === generation && catalogue === undefined) {
        catalogue = await fetch('/cities.json').then(response => response.json()).catch(() => undefined)
      }
      if (shared && current === generation) {
        await synchronize()
      }
      if (current === generation) {
        const { names, duplicates, invalid } = planArrivals(result.names, people)
        const count = result.expected ? ' из ' + result.expected : ''
        const { attempts = [], batches = [], missing = [], verified } = result
        const progress = batches.length ? ' По мере прокрутки — ' + batches.join(' → ') + '.' : ''
        const checks = attempts.length > 1 ? ' По попыткам — ' + attempts.join(' → ') + '.' : ''
        const absent = planArrivals(missing, people).names
        const skipped = absent.length ? ' В последнем чтении отсутствуют и не будут заселены — ' +
          absent.map(name => '@' + name).join(', ') + '.' : ''
        const note = files ? '' : verified === false || result.timedOut
          ? ' Полноту списка подтвердить не удалось. Для сверки выберите ZIP.'
          : result.expected ? ' Число ников совпало со счётчиком профиля.'
            : verified ? ' Список совпал по никам с другой выгрузкой. Счётчик профиля недоступен.' : ' Учтены только загруженные строки Instagram.'
        const { reels } = result
        const coverage = files ? ' В файле подписчиков нет комментариев.' : reelReport(reels, names)
        const warning = catalogue ? '' : ' Каталог городов недоступен.'

        review.load(names, reels?.comments ?? [], catalogue)
        info.textContent = 'Прочитано — ' + result.names.length + count + '. Пропущено повторов — ' + duplicates +
          '. Некорректных — ' + invalid.length + '.' + progress + checks + note + skipped + coverage + warning
      }
    } catch (error) {
      if (current === generation) {
        info.textContent = error instanceof SyntaxError ? 'Не удалось прочитать JSON Instagram.' : error.message
      }
    } finally {
      if (current === generation) {
        loading = false
        input.disabled = false
        retry.disabled = false
        picker.disabled = false
        refresh()
      }
    }
  }
  const show = fromInstagram => {
    panel.hidden = fromInstagram === false
    input.hidden = fromInstagram
    source.hidden = fromInstagram === false
    title.textContent = fromInstagram ? 'Новые подписчики' : 'Заселение списком'
    help.textContent = fromInstagram ? 'Проверьте города. В выделенных строках выберите город или нажмите «Случайный город» для заселения в крупный город мира.' : manualHelp
    refresh()
    dialog.showModal()
  }

  document.querySelector('#import-actions').hidden = false
  open.onclick = () => show(false)
  instagram.onclick = () => {
    show(true)
    load()
  }
  retry.onclick = () => load(null, true)
  picker.onchange = () => {
    const files = Array.from(picker.files)

    if (files.length > 0) {
      picker.value = ''
      load(files)
    }
  }
  dialog.onclose = () => {
    generation++
    review.clear()
    loading = false
    input.disabled = false
    retry.disabled = false
    picker.disabled = false
    input.value = ''
    preview.textContent = ''
    info.textContent = ''
  }
  close.onclick = () => dialog.close()
  dialog.onkeydown = event => {
    if (event.key === 'Escape') {
      event.stopPropagation()
    }
  }
  dialog.oncancel = event => {
    if (close.disabled) {
      event.preventDefault()
    }
  }
  input.oninput = refresh
  submit.onclick = async () => {
    const names = refresh()
    const confirmed = submit.disabled === false && (shared === false ||
      window.confirm('Опубликовать ники и выбранные города в общем мире? Количество — ' + names.length))

    if (confirmed) {
      panel.disabled = true
      input.disabled = true
      submit.disabled = true
      close.disabled = true
      retry.disabled = true
      picker.disabled = true
      try {
        const { cities } = review
        const entries = names.map(name => cities.has(name) ? { name, cityId: cities.get(name).id } : name)
        const added = shared ? await synchronize({ names: entries }) : settleMany(names, showArrival, cities)

        review.clear()
        input.value = ''
        refresh()
        status.textContent = 'Добавлено жителей — ' + added + '. Всего — ' + people.length
      } catch (error) {
        refresh()
        status.textContent = error.message
      } finally {
        panel.disabled = false
        input.disabled = false
        close.disabled = false
        retry.disabled = false
        picker.disabled = false
      }
    }
  }
}
