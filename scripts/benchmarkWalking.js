import { development } from '../src/valley/development.js'
import { addResident, advance } from '../src/valley/life.js'

for (const level of [0, 25]) {
  const residents = []
  const region = { residents, water: false, growth: development(false, { level }) }
  const frames = []
  const changes = []

  for (let i = 0; i < 1000; i++) {
    addResident(residents, String(i)).region = region
  }
  for (let frame = 0; frame < 3600; frame++) {
    const minutes = frame % 600 < 300 ? 600 : 750
    const start = performance.now()

    advance(residents, 1 / 60, minutes)
    if (frame % 300 === 0) {
      changes.push(performance.now() - start)
    } else {
      frames.push(performance.now() - start)
    }
  }
  frames.sort((a, b) => a - b)
  console.log({ level, medianMs: frames[Math.floor(frames.length / 2)], p95Ms: frames[Math.floor(frames.length * .95)], changes })
}
