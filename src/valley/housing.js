import { Group } from 'three'

import { building } from './building.js'
import { cityStreets } from './cityStreets.js'
import { hut } from './hut.js'
import { huts } from './layout.js'
import { residentSeed } from './residentSeed.js'
import { shelter } from './shelter.js'

export const housing = (scene, { growth, water, key = '' }, progress = 1) => {
  const homes = new Group()
  const { roofSides } = growth
  const phase = (residentSeed(key) + .5) / 2 ** 32
  const stageAt = fraction => Math.floor(fraction * huts.length + phase)
  const pavedAt = Math.ceil(huts.length / 2)
  let stage = stageAt(progress)
  let count = 0
  let deliveries = 0
  let cabins
  let houses
  let build
  const addHome = () => {
    const height = water ? 2.34 + count % 2 * .16 : 2.72 + count % 3 * .13
    const draw = count < stage ? houses : cabins

    draw(huts[count], water ? 1.29 : 1.49, height, count)
    count++
  }
  const rebuild = occupied => {
    for (const mesh of homes.children) {
      mesh.dispose()
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    homes.clear()
    cabins = stage < huts.length ? hut(homes, huts.length - stage, roofSides) : null
    houses = stage > 0 ? shelter(homes, stage, roofSides) : null
    count = 0
    while (count < occupied) {
      addHome()
    }
    if (water === false) {
      build = building(homes, stage >= pavedAt ? shelter : hut)
      build(deliveries)
    }
  }
  const upgrade = fraction => {
    const next = stageAt(fraction)

    if (next > stage) {
      if (stage < pavedAt && next >= pavedAt) {
        cityStreets(scene, growth, water)
      }
      stage = next
      rebuild(count)
    }
  }

  scene.add(homes)
  rebuild(water ? 0 : huts.length)
  if (stage >= pavedAt) {
    cityStreets(scene, growth, water)
  }
  return {
    addHome, upgrade,
    construct(amount) {
      deliveries = amount
      build?.(amount)
    }
  }
}
