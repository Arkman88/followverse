import { setupMusic } from './app/setupMusic.js'
import { requestWorld, shared } from './app/sharedWorld.js'
import { trackVisits } from './app/trackVisits.js'

const start = async () => {
  try {
    if (shared) {
      await requestWorld(0)
    }
    await import('./main.js')
  } catch (error) {
    console.error(error)
    document.querySelector('#hint').textContent = 'Не удалось открыть мир. Обновите страницу.'
    document.querySelector('form').hidden = true
  }
}

if (location.pathname === '/' || location.pathname === '/index.html') {
  trackVisits()
}
setupMusic()
start()
