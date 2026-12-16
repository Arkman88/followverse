import { sites } from './layout.js'

export const assignProfession = (person, { profession, revision }) => {
  const site = sites.find(entry => entry.profession === profession)

  if (site && revision > person.professionRevision) {
    if (person.destination === person.site) {
      person.destination = site
      person.target = null
    }
    person.site = site
    person.professionRevision = revision
  }
}
