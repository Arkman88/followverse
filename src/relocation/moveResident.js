import { fire, huts, marineSites, sites } from '../valley/layout.js'
import { refreshSettlement } from './refreshSettlement.js'

export const moveResident = (person, target, city) => {
  const { id } = person
  const { water, residents } = target
  const tasks = water ? marineSites : sites
  const site = tasks[id % tasks.length]

  Object.assign(person, {
    region: target, city, placementCityId: city.id, water, site, home: huts[id % huts.length],
    x: fire.x - 1.4, z: fire.z, shiftX: 0, shiftZ: 0, destination: site, path: [],
    map: undefined, period: undefined, work: undefined, target: null, carrying: false, wait: 0,
    move: undefined, activity: 'Прибыл в поселение', mood: '👋'
  })
  residents.push(person)
  refreshSettlement(target)
}
