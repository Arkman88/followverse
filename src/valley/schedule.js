export const sunrise = 360
export const sunset = 1320
export const night = { activity: 'Спит у дома', mood: '😴' }
const breakfast = { activity: 'Завтракает на площади', mood: '🥣' }
const lunch = { activity: 'Обедает на площади', mood: '🍲' }
export const evening = { activity: 'Общается на площади', mood: '😊' }

export const schedule = minutes => {
  if (minutes < sunrise || minutes >= sunset) {
    return night
  }
  if (minutes < 420) {
    return breakfast
  }
  if (minutes >= 720 && minutes < 780) {
    return lunch
  }
  if (minutes >= 1080) {
    return evening
  }
  return null
}

export const sleeping = period => period === night
