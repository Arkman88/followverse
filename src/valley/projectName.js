import { convertedPlots } from './convertedPlots.js'

const village = [
  'Сбор ягод и кореньев', 'Сушильня для пищи', 'Общий запас еды', 'Выделка шкур', 'Каменная мастерская',
  'Плетение корзин', 'Рыболовные ловушки', 'Яма для припасов', 'Мастерская украшений', 'Общинный шалаш',
  'Тотем племени', 'Ритуальный костёр', 'Наскальные рисунки', 'Место обмена', 'Круг старейшин'
]
const fishing = ['Сбор водорослей', 'Сушильня для рыбы', 'Общий запас улова', 'Выделка рыбьей кожи']
const upgrades = [
  'Костяная мастерская', 'Площадка для танцев', 'Каменный алтарь', 'Барабаны племени', 'Хранилище ценностей',
  'Священная роща', 'Каменный календарь', 'Святилище', 'Межплеменной обмен', 'Мегалитический круг'
]

export const projectName = ({ plot, upgraded, name }, { growth, maritime }, epochProgress) => {
  if (epochProgress === 1 || plot < convertedPlots(growth.level, epochProgress)) {
    return name
  }
  return upgraded ? upgrades[plot - 5] : maritime && plot < fishing.length ? fishing[plot] : village[plot]
}
