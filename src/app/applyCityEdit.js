import { cityName } from '../geography/cityName.js'

export const applyCityEdit = (person, { city, revision }) => {
  if (revision > person.cityRevision) {
    const { region } = person
    const { residents, cityNames } = region

    person.city = city
    person.cityRevision = revision
    cityNames.clear()
    for (const resident of residents) {
      if (resident.city) {
        cityNames.add(cityName(resident.city))
      }
    }
    region.name = [...cityNames].sort((a, b) => a.localeCompare(b, 'ru')).join(', ') || region.defaultName
    return true
  }
  return false
}
