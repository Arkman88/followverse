import { requestFollowers } from '../instagram/requestFollowers.js'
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
  let loading = false
  let generation = 0

  const refresh = () => {
    const tokens = input.value.split(/[\s,;]+/).filter(Boolean)
    const { names, duplicates, invalid, available } = planArrivals(tokens, people)
    const errors = invalid.length ? ' · Ошибки в списке — ' + invalid.slice(0, 4).join(', ') : ''
    const limit = names.length > available ? ' · Свободных мест — ' + available : ''
    const repeats = source.hidden || duplicates > 0 ? ' · Повторов — ' + duplicates : ''

    preview.textContent = source.hidden ? names.map(name => '@' + name).join(', ') : ''
    status.textContent = 'Новых — ' + names.length + repeats + errors + limit
    submit.disabled = loading || names.length === 0 || names.length > available || invalid.length > 0
    return names
  }

  const load = async files => {
    const current = ++generation

    loading = true
    input.value = ''
    input.disabled = true
    retry.disabled = true
    picker.disabled = true
    info.textContent = files ? 'Читаю файлы на устройстве…' : 'Читаю открытый список в Chrome…'
    refresh()
    try {
      let result

      if (files) {
        const { readFollowers } = await import('../instagram/readFollowers.js')

        result = { names: await readFollowers(files) }
      } else {
        result = await requestFollowers()
      }

      if (shared && current === generation) {
        await synchronize()
      }
      if (current === generation) {
        const { names, duplicates, invalid } = planArrivals(result.names, people)
        const note = files ? '' : result.timedOut ? ' Список неполный. Для полной сверки выберите ZIP.' : ' Учтены только загруженные строки Instagram.'

        input.value = names.map(name => '@' + name).join('\n')
        info.textContent = 'Прочитано — ' + result.names.length + '. Пропущено повторов — ' + duplicates +
          '. Некорректных — ' + invalid.length + '.' + note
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
    source.hidden = !fromInstagram
    title.textContent = fromInstagram ? 'Новые подписчики' : 'Заселение списком'
    help.textContent = fromInstagram ? 'Проверьте ники и удалите лишние строки. Место жительства выберется автоматически.' : manualHelp
    refresh()
    dialog.showModal()
  }

  document.querySelector('#import-actions').hidden = false
  open.onclick = () => show(false)
  instagram.onclick = () => {
    show(true)
    load()
  }
  retry.onclick = () => load()
  picker.onchange = () => {
    const files = Array.from(picker.files)

    if (files.length > 0) {
      picker.value = ''
      load(files)
    }
  }
  dialog.onclose = () => {
    generation++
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
      window.confirm('Опубликовать ники в общем мире? Количество — ' + names.length))

    if (confirmed) {
      input.disabled = true
      submit.disabled = true
      close.disabled = true
      retry.disabled = true
      picker.disabled = true
      try {
        const added = shared ? await synchronize({ names }) : settleMany(names, showArrival)

        input.value = ''
        refresh()
        status.textContent = 'Добавлено жителей — ' + added + '. Всего — ' + people.length
      } catch (error) {
        refresh()
        status.textContent = error.message
      } finally {
        input.disabled = false
        close.disabled = false
        retry.disabled = false
        picker.disabled = false
      }
    }
  }
}
