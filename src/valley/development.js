import { projectName } from './projectName.js'
import { deliveryValue } from './deliveryValue.js'
import { settlementPlan } from './settlementPlan.js'

const milestones = [
  {
    cost: 6,
    land: ['Агора', 'Расставляет корзины с оливками', '🫒', 'market'],
    sea: ['Портовый рынок', 'Взвешивает улов', '🐟', 'market']
  },
  {
    cost: 18,
    land: ['Гончарный двор', 'Расписывает амфоры', '🏺', 'pottery'],
    sea: ['Амфорная мастерская', 'Запечатывает амфоры для плавания', '🏺', 'pottery']
  },
  {
    cost: 5000,
    land: ['Общественный фонтан', 'Набирает воду из фонтана', '💧', 'fountain'],
    sea: ['Цистерна пресной воды', 'Наполняет кувшины', '💧', 'fountain']
  },
  {
    cost: 14000,
    land: ['Мраморная мастерская', 'Обтёсывает мрамор', '🗿', 'stonework'],
    sea: ['Двор скульпторов', 'Вырезает морские узоры', '🐚', 'stonework']
  },
  {
    cost: 23000,
    land: ['Храм покровителя', 'Приносит в храм оливковую ветвь', '🌿', 'temple'],
    sea: ['Храм моря', 'Оставляет подношение моряков', '🐚', 'temple']
  }
]

export const development = (water, saved, key = '') => {
  const { plan, specialty, material, symbol, roofSides, accent, chore } = settlementPlan(water, key, milestones)
  const level = Number.isInteger(saved?.level) && saved.level >= 0 && saved.level <= plan.length ? saved.level : 0
  const progress = Number.isInteger(saved?.progress) && saved.progress >= 0 && saved.progress < plan[level]?.cost ? saved.progress : 0
  const experience = Number.isSafeInteger(saved?.experience) && saved.experience >= 0 ? saved.experience : 0
  const colosseum = Number.isSafeInteger(saved?.colosseum) && saved.colosseum > 0 ? saved.colosseum : 0

  return { colosseum, plan, specialty, material, symbol, roofSides, accent, chore, level, progress, experience, trades: { ...saved?.trades }, dirty: false }
}

const festivals = [
  { name: 'Праздник музыки', activity: 'Играет на барабане', mood: '🥁' },
  { name: 'Праздник огня', activity: 'Танцует с факелом', mood: '🔥', model: 'hearth' },
  { name: 'Праздник обмена', activity: 'Показывает свои изделия', mood: '🎁' }
]
const ranks = ['Поселение', 'Полис', 'Город ремёсел', 'Центр провинции', 'Метрополия', 'Столица']
const preparation = 180
const cycle = preparation + 60

export const festival = ({ plan, level, experience }) => {
  if (level === plan.length && experience % cycle >= preparation) {
    return festivals[Math.floor(experience / cycle) % festivals.length]
  }
}

export const contribute = ({ growth }, { profession, models }) => {
  const { plan, level, trades } = growth
  const next = plan[level]
  const deliveries = (trades[profession] ?? 0) + 1

  trades[profession] = deliveries
  growth.colosseum++
  growth.dirty = true
  if (next) {
    const amount = deliveryValue(deliveries, models, next)

    growth.progress += amount
    // Old training counts towards the unfinished project only. Never award it again.
    if (growth.progress + growth.experience >= next.cost) {
      growth.level++
      growth.progress = 0
      growth.experience = 0
    }
  } else {
    // The final stage keeps the existing festival clock.
    growth.experience++
  }
}

export const describeGrowth = (region, epochProgress) => {
  const { residents, growth } = region
  const { plan, specialty, level, progress, experience } = growth
  const next = plan[level]
  const event = festival(growth)
  const round = Math.floor(experience / cycle) + 1
  const current = level > 0 ? projectName(plan[level - 1], region, epochProgress) : 'Посёлок'
  const rank = epochProgress === 1 ? ranks[Math.floor(level / 5)] : 'Поселение'
  const prefix = rank + ' · ' + specialty + ' · Жителей ' + residents.length + ' · ' + current

  if (next) {
    const completed = Math.min(next.cost - 1, progress + experience)

    return prefix + ' → ' + projectName(next, region, epochProgress) + ' · строительство ' + completed + ' из ' + next.cost
  }

  return prefix + ' · ' + (event ? event.name : 'Подготовка к празднику ' + experience % cycle + '/' + preparation) + ' №' + round
}
