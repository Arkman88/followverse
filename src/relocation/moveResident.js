import { plaza, huts } from '../valley/layout.js'
import { refreshSettlement } from './refreshSettlement.js'

export const moveResident = (person, target, city) => {
  const { id, site } = person
  const { water, residents } = target

  Object.assign(person, {
    region: target, city, placementCityId: city.id, water, home: huts[id % huts.length],
    x: plaza.x - 1.4, z: plaza.z, shiftX: 0, shiftZ: 0, destination: site, path: [],
    map: undefined, period: undefined, work: undefined, target: null, carrying: false, wait: 0,
    move: undefined, activity: 'Прибыл в поселение', mood: '👋'
  })
  residents.push(person)
  refreshSettlement(target)
}
