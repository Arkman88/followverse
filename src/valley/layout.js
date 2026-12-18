export const groundRadius = 21
export const plaza = { x: 3, z: 0 }
export const hearth = { x: plaza.x + 1.25, z: plaza.z - 1.85 }
const columns = [-1, 3, 7, 10.5]
const rows = [-9.5, -5.5, -2, 2, 5.5, 9.5]
const residential = columns.slice(0, 3)
const annex = { x: 7, z: 5.5, yaw: 0 }

export const huts = residential.flatMap(x => [
  { x, z: rows[0], yaw: 0 },
  { x, z: rows[1], yaw: Math.PI }
])

export const plots = rows.flatMap(z => columns
  .filter(x => huts.every(home => home.x !== x || home.z !== z) &&
    (x !== plaza.x || Math.abs(z) > 2) && (x !== annex.x || z !== annex.z))
  .map(x => [x, x > 10 && Math.abs(z) > 9 ? Math.sign(z) * 8.75 : z]))

export const avenues = columns.slice(1).map((x, i) => (x + columns[i]) / 2)
export const streets = rows.slice(1).map((z, i) => (z + rows[i]) / 2)

// Earlier worlds assigned these eight professions by arrival number.
export const originalSites = [
  { x: -3.35, z: 6, activity: 'Ловит рыбу', role: 'Рыбак', mood: '🐟', profession: 'fisher', models: ['fish', 'market'] },
  { x: 8, z: -5, activity: 'Лепит амфору', role: 'Гончар', mood: '🏺', profession: 'potter', models: ['pottery', 'kiln'] },
  { ...annex, activity: 'Сверяет чертёж портика', role: 'Зодчий', buildsHomes: true, mood: '📐', profession: 'architect', models: ['fountain', 'aqueduct'] },
  { x: -2, z: -5, activity: 'Взвешивает товары', role: 'Купец', mood: '⚖️', profession: 'merchant', models: ['barter', 'stores'] },
  { x: 5, z: -3, activity: 'Переписывает свиток', role: 'Писец', mood: '📜', profession: 'scribe', models: ['library', 'council'] },
  { x: 1, z: 5, activity: 'Высекает бюст', role: 'Скульптор', mood: '🗿', profession: 'sculptor', models: ['stonework', 'art'] },
  { x: 7, z: 2, activity: 'Возжигает благовония', role: 'Жрец', mood: '🔥', profession: 'priest', models: ['hearth', 'temple'] },
  { x: 0, z: 2, activity: 'Играет на свирели', role: 'Музыкант', mood: '🎶', profession: 'musician', models: ['theatre'] }
]

export const sites = [
  ...originalSites,
  { x: 3, z: 2, activity: 'Рассуждает о справедливости', role: 'Философ', mood: '🏛️', profession: 'philosopher', models: ['council', 'library'] },
  { x: 9, z: -8, activity: 'Измеряет высоту Солнца', role: 'Астроном', mood: '🌠', profession: 'astronomer', models: ['temple', 'hearth'] },
  { x: 1, z: -3, activity: 'Чертит треугольники на песке', role: 'Математик', buildsHomes: true, mood: '📐', profession: 'mathematician', models: ['aqueduct', 'fountain'] },
  { x: 5, z: -7, activity: 'Ведёт летопись полиса', role: 'Историк', mood: '📚', profession: 'historian', models: ['library', 'council'] },
  { x: 1, z: 4, activity: 'Слагает стихи о море', role: 'Поэт', mood: '🪶', profession: 'poet', models: ['theatre', 'art'] },
  { x: -2, z: 4, activity: 'Изучает целебные травы', role: 'Лекарь', mood: '🌿', profession: 'healer', models: ['fountain', 'stores'] },
  { x: 5, z: 0, activity: 'Выступает перед горожанами', role: 'Оратор', mood: '🗣️', profession: 'orator', models: ['market', 'council'] },
  { x: 5, z: 4, activity: 'Репетирует трагедию', role: 'Актёр', mood: '🎭', profession: 'actor', models: ['theatre', 'art'] }
]

export const pier = { start: -5, logs: 12, spacing: .26, radius: .16, length: 3.7, y: .01, z: sites[0].z }
pier.bank = pier.start + .85
pier.edge = pier.start + (pier.logs - 1) * pier.spacing + pier.radius
