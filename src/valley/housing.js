import { BoxGeometry, Group } from 'three'

import { building } from './building.js'
import { cityStreets } from './cityStreets.js'
import { hut } from './hut.js'
import { batch } from './batch.js'
import { foundation } from './foundation.js'
import { huts, sites } from './layout.js'
import { residentSeed } from './residentSeed.js'
import { shelter } from './shelter.js'

export const housing = (scene, { growth, key = '' }, progress = 1, coastal = false, level) => {
  const homes = new Group()
  const bases = level && batch(scene, new BoxGeometry(), huts.length + 1)
  const plots = bases ? huts.map(plot => ({ ...plot, base: foundation(bases, level, plot, 1.49) })) : huts
  const annex = { ...sites[2] }
  const { roofSides } = growth
  const phase = (residentSeed(key) + .5) / 2 ** 32
  const stageAt = fraction => Math.floor(fraction * huts.length + phase)
  const pavedAt = Math.ceil(huts.length / 2)
  let stage = stageAt(progress)
  let deliveries = 0
  let build
  const rebuild = () => {
    let cabins
    let houses

    for (const mesh of homes.children) {
      mesh.dispose()
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    homes.clear()
    cabins = stage < huts.length ? hut(homes, huts.length - stage, roofSides) : null
    houses = stage > 0 ? shelter(homes, stage, roofSides) : null

    for (const [index, plot] of plots.entries()) {
      const draw = index < stage ? houses : cabins

      draw(plot, 1.49, 2.72 + index % 3 * .13, index)
    }
    build = building(homes, stage >= pavedAt ? shelter : hut, annex)
    build(deliveries)
  }
  const upgrade = fraction => {
    const next = stageAt(fraction)

    if (next > stage) {
      if (stage < pavedAt && next >= pavedAt) {
        cityStreets(scene, growth, coastal, level)
      }
      stage = next
      rebuild()
    }
  }

  bases?.finish()
  scene.add(homes)
  rebuild()
  if (stage >= pavedAt) {
    cityStreets(scene, growth, coastal, level)
  }
  return {
    upgrade,
    construct(amount) {
      if (bases && amount >= 8 && annex.base === undefined) {
        annex.base = foundation(bases, level, annex, 1.21)
        bases.finish()
      }
      deliveries = amount
      build(amount)
    }
  }
}
