export const fire = { x: 3, z: 0 }
export const huts = [
  { x: 0, z: -7 }, { x: 6, z: -8 }, { x: 11, z: -4 },
  { x: 12, z: 2 }, { x: 9, z: 8 }, { x: 3, z: 10 }
]
export const sites = [
  { x: -3.35, z: 6, activity: 'Ловит рыбу', role: 'Рыбак', mood: '🐟' },
  { x: 8, z: -5, activity: 'Собирает древесину', role: 'Лесоруб', mood: '🪵' },
  { x: 9, z: 5, activity: 'Работает у хижины', role: 'Строитель', mood: '🔨' },
  { x: -2, z: -5, activity: 'Собирает семена', role: 'Собиратель', mood: '🌿' }
]

export const marineSites = [
  sites[0],
  { x: 8, z: -5, activity: 'Чинит сети', role: 'Сетевяз', mood: '🪢' },
  { x: 9, z: 5, activity: 'Укрепляет плот', role: 'Плотник', mood: '🔨' },
  { x: -2, z: -5, activity: 'Собирает водоросли', role: 'Собиратель', mood: '🌿' }
]

export const pier = { start: -5, logs: 12, spacing: .26, radius: .16, length: 3.7, y: .01, z: sites[0].z }
pier.bank = pier.start + .85
pier.edge = pier.start + (pier.logs - 1) * pier.spacing + pier.radius
