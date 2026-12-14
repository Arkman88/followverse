const milestones = [
  {
    population: 4, cost: 6, x: 1, z: 5,
    land: ['Огород', 'Поливает грядки', '🌱', 'garden'],
    sea: ['Сушильня', 'Развешивает улов', '🐟', 'rack']
  },
  {
    population: 8, cost: 18, x: 3, z: -5,
    land: ['Гончарная мастерская', 'Лепит кувшин', '🏺', 'pottery'],
    sea: ['Канатная мастерская', 'Плетёт канаты', '🪢', 'rope']
  },
  {
    population: 15, cost: 40, x: 8, z: 0,
    land: ['Рынок', 'Обменивает семена на посуду', '🧺', 'market'],
    sea: ['Рыбный рынок', 'Обменивает улов на снасти', '🧺', 'market']
  },
  {
    population: 25, cost: 90, x: 5.5, z: 6.6,
    land: ['Ткацкая мастерская', 'Ткёт полотно', '🧶', 'loom'],
    sea: ['Парусная мастерская', 'Шьёт парус', '⛵', 'loom']
  },
  {
    population: 50, cost: 220, x: -2.7, z: 0,
    land: ['Обсерватория', 'Наблюдает за небом', '🔭', 'observatory'],
    sea: ['Маяк', 'Проверяет огонь маяка', '🔥', 'lighthouse']
  }
]

const projects = marine => milestones.map(({ population, cost, x, z, land, sea }) => {
  const [name, activity, mood, model] = marine ? sea : land

  return { population, training: population * 30, cost, x, z, name, activity, mood, model }
})

const landProjects = projects(false)
const seaProjects = projects(true)

export const development = (water, saved) => {
  const plan = water ? seaProjects : landProjects
  const level = Number.isInteger(saved?.level) && saved.level >= 0 && saved.level <= plan.length ? saved.level : 0
  const progress = Number.isInteger(saved?.progress) && saved.progress >= 0 && saved.progress < plan[level]?.cost ? saved.progress : 0
  const experience = Number.isSafeInteger(saved?.experience) && saved.experience >= 0 ? saved.experience : 0

  return { plan, level, progress, experience, dirty: false }
}

const festivals = [
  { name: 'Праздник музыки', activity: 'Играет на барабане', mood: '🥁' },
  { name: 'Праздник огня', activity: 'Танцует с факелом', mood: '🔥' },
  { name: 'Ярмарка ремёсел', activity: 'Показывает свои изделия', mood: '🎁' }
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
  const { plan, level, progress, experience } = growth
  const next = plan[level]
  const event = festival(growth)
  const round = Math.floor(experience / cycle) + 1
  const current = level > 0 ? plan[level - 1].name : water ? 'Плот' : 'Лагерь'
  const prefix = 'Жителей ' + residents.length + ' · ' + current

  if (next) {
    const goal = canBuild(residents, growth)
      ? 'доставлено ' + progress + ' из ' + next.cost
      : 'опыт ' + experience + '/' + next.training + ' или ' + next.population + ' жителей'

    return prefix + ' → ' + next.name + ' · ' + goal
  }

  return prefix + ' · ' + (event ? event.name : 'Подготовка к празднику ' + experience % cycle + '/' + preparation) + ' №' + round
}
