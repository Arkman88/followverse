import { settlementPlan } from './settlementPlan.js'

const milestones = [
  {
    population: 4, cost: 6,
    land: ['Сбор ягод и кореньев', 'Собирает ягоды и коренья', '🫐', 'forage'],
    sea: ['Сбор водорослей', 'Собирает водоросли', '🌿', 'forage']
  },
  {
    population: 8, cost: 18,
    land: ['Сушильня для пищи', 'Сушит коренья', '☀️', 'drying'],
    sea: ['Сушильня для рыбы', 'Развешивает улов', '🐟', 'drying']
  },
  {
    population: 15, cost: 40,
    land: ['Общий запас еды', 'Раскладывает припасы', '🧺', 'stores'],
    sea: ['Общий запас улова', 'Укладывает сушёную рыбу', '🧺', 'stores']
  },
  {
    population: 25, cost: 90,
    land: ['Выделка шкур', 'Разминает шкуру', '🪡', 'tanning'],
    sea: ['Выделка рыбьей кожи', 'Растягивает рыбью кожу', '🪡', 'tanning']
  },
  {
    population: 50, cost: 220,
    land: ['Каменная мастерская', 'Шлифует камень', '🪨', 'stonework'],
    sea: ['Каменная мастерская', 'Вытачивает каменные бусины', '🪨', 'stonework']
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

export const contribute = ({ residents, growth }) => {
  const next = growth.plan[growth.level]

  growth.dirty = true
  if (canBuild(residents, growth)) {
    growth.progress++
    if (growth.progress === next.cost) {
      growth.level++
      growth.progress = 0
      growth.experience = 0
    }
  } else {
    growth.experience++
  }
}

export const describeGrowth = ({ residents, growth, water }) => {
  const { plan, specialty, level, progress, experience } = growth
  const next = plan[level]
  const event = festival(growth)
  const round = Math.floor(experience / cycle) + 1
  const current = level > 0 ? plan[level - 1].name : water ? 'Плот' : 'Лагерь'
  const prefix = specialty + ' · ' + level + '/' + plan.length + ' · Жителей ' + residents.length + ' · ' + current

  if (next) {
    const goal = canBuild(residents, growth)
      ? 'доставлено ' + progress + ' из ' + next.cost
      : 'опыт ' + experience + '/' + next.training + ' или ' + next.population + ' жителей'

    return prefix + ' → ' + next.name + ' · ' + goal
  }

  return prefix + ' · ' + (event ? event.name : 'Подготовка к празднику ' + experience % cycle + '/' + preparation) + ' №' + round
}
