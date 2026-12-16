import { sites } from '../valley/layout.js'
import { editLocalProfession } from './population.js'
import { shared } from './sharedWorld.js'

export const setupProfession = (getSelected, synchronize, refresh) => {
  const field = document.querySelector('#profession')
  const status = document.querySelector('#profession-status')

  field.replaceChildren(...sites.map(({ mood, role, profession }) => new Option(mood + ' ' + role, profession)))
  field.parentElement.hidden = false
  field.onchange = async () => {
    const person = getSelected()
    const { id, name, professionRevision } = person
    const entry = { action: 'editProfession', id, name, profession: field.value, revision: professionRevision }

    field.disabled = true
    status.textContent = 'Сохраняем…'
    try {
      if (shared) {
        await synchronize(entry)
      } else {
        editLocalProfession(entry)
      }
      if (getSelected() === person) {
        refresh(person)
        status.textContent = 'Профессия сохранена'
      }
    } catch (error) {
      if (getSelected() === person) {
        field.value = person.site.profession
        status.textContent = error.message
      }
    } finally {
      field.disabled = false
    }
  }
}
