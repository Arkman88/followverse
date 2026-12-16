import { placement } from '../geography/placement.js'
import { regions } from '../world/regions.js'
import { cityName } from '../geography/cityName.js'
import { cityPicker } from './cityPicker.js'
import { editLocalCity } from './population.js'
import { shared } from './sharedWorld.js'

export const setupCityEditor = (button, getSelected, synchronize, refresh, getTrip) => {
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
    const nearby = selected && placement(regions, selected) === person.region
    const same = nearby && selected.id === person.city?.id

    city = selected
    save.disabled = city === null || same || field.disabled
    if (same) {
      status.textContent = 'Этот город уже указан.'
    } else if (nearby) {
      status.textContent = 'Оба города относятся к одному поселению. Изменится только город.'
    }
  })

  button.hidden = false
  button.onclick = async () => {
    person = getSelected()
    revision = person.cityRevision
    title.textContent = 'Город @' + person.name
    current.textContent = person.city ? 'Сейчас — ' + cityName(person.city) : 'Город пока не указан'
    field.value = ''
    save.textContent = shared ? 'Подтвердить для всех' : 'Подтвердить'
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
        editLocalCity(person, city, revision, getTrip())
        refresh(person)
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
