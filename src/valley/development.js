import { settlementPlan } from './settlementPlan.js'

const milestones = [
  {
    population: 4, cost: 6,
    land: ['Агора', 'Расставляет корзины с оливками', '🫒', 'market'],
    sea: ['Портовый рынок', 'Взвешивает улов', '🐟', 'market']
  },
  {
    population: 8, cost: 18,
    land: ['Гончарный двор', 'Расписывает амфоры', '🏺', 'pottery'],
    sea: ['Амфорная мастерская', 'Запечатывает амфоры для плавания', '🏺', 'pottery']
  },
  {
    population: 15, cost: 40,
    land: ['Общественный фонтан', 'Набирает воду из фонтана', '💧', 'fountain'],
    sea: ['Цистерна пресной воды', 'Наполняет кувшины', '💧', 'fountain']
  },
  {
    population: 25, cost: 90,
    land: ['Мраморная мастерская', 'Обтёсывает мрамор', '🗿', 'stonework'],
    sea: ['Двор скульпторов', 'Вырезает морские узоры', '🐚', 'stonework']
  },
  {
    population: 50, cost: 220,
    land: ['Храм покровителя', 'Приносит в храм оливковую ветвь', '🌿', 'temple'],
    sea: ['Храм моря', 'Оставляет подношение моряков', '🐚', 'temple']
  }
]

export const development = (water, saved, key = '') => {
  const { plan, specialty, material, symbol, roofSides, accent, chore } = settlementPlan(water, key, milestones)
  const level = Number.isInteger(saved?.level) && saved.level >= 0 && saved.level <= plan.length ? saved.level : 0
  const progress = Number.isInteger(saved?.progress) && saved.progress >= 0 && saved.progress < plan[level]?.cost ? saved.progress : 0
  const experience = Number.isSafeInteger(saved?.experience) && saved.experience >= 0 ? saved.experience : 0

  return { plan, specialty, material, symbol, roofSides, accent, chore, level, progress, experience, dirty: false }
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

export const canBuild = ({ length }, { plan, level, experience }) => {
  const next = plan[level]

  return Boolean(next && (length >= next.population || experience >= next.training))
}

export const contribute = ({ residents, growth }, site) => {
  const next = growth.plan[growth.level]
  const amount = next && site?.models.includes(next.model) ? 2 : 1

  growth.dirty = true
  if (canBuild(residents, growth)) {
    growth.progress = Math.min(next.cost, growth.progress + amount)
    if (growth.progress === next.cost) {
      growth.level++
      growth.progress = 0
      growth.experience = 0
    }
  } else {
    growth.experience = next ? Math.min(next.training, growth.experience + amount) : growth.experience + 1
  }
}

export const describeGrowth = ({ residents, growth, water }) => {
  const { plan, specialty, level, progress, experience } = growth
  const next = plan[level]
  const event = festival(growth)
  const round = Math.floor(experience / cycle) + 1
  const current = level > 0 ? plan[level - 1].name : water ? 'Пристань' : 'Посёлок'
  const rank = ranks[Math.floor(level / 5)]
  const prefix = rank + ' · ' + specialty + ' · Жителей ' + residents.length + ' · ' + current

  if (next) {
    const goal = canBuild(residents, growth)
      ? 'строительство ' + progress + ' из ' + next.cost
      : 'опыт ' + experience + '/' + next.training + ' или ' + next.population + ' жителей'

    return prefix + ' → ' + next.name + ' · ' + goal
  }

  return prefix + ' · ' + (event ? event.name : 'Подготовка к празднику ' + experience % cycle + '/' + preparation) + ' №' + round
}
