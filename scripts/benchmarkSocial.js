import { development } from '../src/valley/development.js'
import { spreadDance } from '../src/valley/fireDance.js'
import { addResident, advance } from '../src/valley/life.js'
import { personalSpace } from '../src/valley/personalSpace.js'

const residents = []
const region = { residents, water: false, growth: development(false, { level: 25 }) }
const regions = [region]
const separate = personalSpace()
const meetings = []
const spacing = []

for (let i = 0; i < 1000; i++) {
  addResident(residents, 'resident' + i).region = region
}
for (let second = 0; second < 240; second++) {
  const start = performance.now()

  await spreadDance(regions, second, true)
  if (second >= 40) {
    meetings.push(performance.now() - start)
  }
  for (let frame = 0; frame < 10; frame++) {
    advance(residents, .1, 1100)
    const before = performance.now()

    separate(residents, second + frame / 10)
    if (second >= 40) {
      spacing.push(performance.now() - before)
    }
  }
}
for (const [name, samples] of Object.entries({ meetings, spacing })) {
  samples.sort((a, b) => a - b)
  console.log(name, { medianMs: samples[samples.length / 2], p95Ms: samples[Math.floor(samples.length * .95)] })
}
