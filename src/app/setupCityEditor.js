import { cityName } from '../geography/cityName.js'
import { cityPicker } from './cityPicker.js'
import { editLocalCity } from './population.js'
import { shared } from './sharedWorld.js'

export const setupCityEditor = (button, getSelected, synchronize, refresh) => {
  const dialog = document.querySelector('#city-editor')
  const title = dialog.querySelector('h2')
  const current = dialog.querySelector('#current-city')
  const field = dialog.querySelector('input')
  const status = dialog.querySelector('#city-status')
  const cancel = dialog.querySelector('#cancel-city')
  const save = dialog.querySelector('#save-city')
  let person
  let revision
  let city

  const picker = cityPicker(field, dialog.querySelector('datalist'), status, selected => {
    const same = selected && selected.id === person.city?.id

    city = selected
    save.disabled = city === null || same || field.disabled
    if (same) {
      status.textContent = 'Этот город уже указан.'
    }
  })

  button.hidden = false
  button.onclick = async () => {
    person = getSelected()
    revision = person.cityRevision
    title.textContent = 'Город @' + person.name
    current.textContent = person.city ? 'Сейчас — ' + cityName(person.city) : 'Город пока не указан'
    field.value = ''
    save.textContent = shared ? 'Сохранить для всех' : 'Сохранить'
    save.disabled = true
    status.textContent = 'Загружаю каталог городов…'
    dialog.showModal()
    await picker.open()
  }
  cancel.onclick = () => dialog.close()
  dialog.onkeydown = event => event.stopPropagation()
  dialog.oncancel = event => {
    if (field.disabled) {
      event.preventDefault()
    }
  }
  save.onclick = async () => {
    const { id, name } = person

    field.disabled = true
    cancel.disabled = true
    save.disabled = true
    try {
      if (shared) {
        await synchronize({ action: 'editCity', id, name, cityId: city.id, revision })
      } else {
        editLocalCity(person, city, revision)
        refresh()
      }
      dialog.close()
    } catch (error) {
      status.textContent = error.message
      save.disabled = person.cityRevision !== revision
    } finally {
      field.disabled = false
      cancel.disabled = false
    }
  }
}
