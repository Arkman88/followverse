import { climateAt } from '../geography/climateAt.js'
import { heightAt } from '../geography/heightAt.js'

import { dryness } from './dryness.js'

const water = { name: 'Океан', density: 0, trees: [] }
const shore = { name: 'Побережье', density: .09, trees: ['cycad', 'bennettite', 'conifer'] }
const upland = { name: 'Высокогорье', density: .065, trees: ['conifer'] }
const dry = { name: 'Засушливая равнина', density: .024, trees: ['bennettite', 'conifer', 'cycad'] }
const wet = { name: 'Папоротниковый лес', density: .43, trees: ['treeFern', 'cycad', 'treeFern', 'araucaria'] }
const warm = { name: 'Араукариевый лес', density: .31, trees: ['araucaria', 'bennettite', 'araucaria', 'cycad'] }
const temperate = { name: 'Рощи гинкго', density: .32, trees: ['ginkgo', 'conifer', 'ginkgo'] }
const cool = { name: 'Хвойное редколесье', density: .14, trees: ['conifer', 'ginkgo', 'conifer'] }
const climate = {}

export const vegetation = ({ x, y, z }) => {
  const longitude = Math.atan2(x, z) * 180 / Math.PI
  const latitude = Math.asin(Math.max(-1, Math.min(1, y))) * 180 / Math.PI
  const meters = heightAt(longitude, latitude)
  const { rainMm, soilC } = climateAt(longitude, latitude, climate)

  if (meters < 0) {
    return water
  }
  if (meters > 1200) {
    return upland
  }
  if (soilC < 6) {
    return cool
  }
  if (dryness(climate) > .6) {
    return dry
  }
  if (meters < 45 && soilC > 15) {
    return shore
  }
  if (soilC < 16) {
    return temperate
  }
  if (meters < 400 && rainMm > 1350) {
    return wet
  }
  return warm
}
