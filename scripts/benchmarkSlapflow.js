import { deepStrictEqual, equal } from 'node:assert/strict'
import { createFlow } from 'slapflow'

import { contribute, development, festival } from '../src/valley/development.js'

const SAMPLES = 51
const WARMUP = 10
const GROUP_SIZE = 10
const createSettlement = (water, complete) => {
  const growth = development(water)

  if (complete) {
    growth.level = growth.plan.length
  }
  return { residents: Array(250), growth, celebrations: [] }
}

const deliver = ({ region, count, events }) => {
  for (let index = 0; index < count; index++) {
    contribute(region)
    events[index] = festival(region.growth)
  }
}

const observe = ({ region: { celebrations }, events }) => {
  for (const event of events) {
    if (event && celebrations.at(-1) !== event.name) {
      celebrations.push(event.name)
    }
  }
}

const flow = createFlow({
  actions: {
    deliver: ({ context }) => deliver(context),
    observe: ({ context }) => observe(context)
  },
  strategies: {
    delivery: { fn: 'deliver', then: ['observe'] },
    observe: { fn: 'observe' }
  }
}, { context: {} })

const measure = async (size, batch, direct) => {
  const regions = [createSettlement(false, false), createSettlement(true, true)]
  const jobs = regions.map(region => ({ region, count: batch, events: Array(batch) }))
  const times = []
  const run = async () => {
    for (let index = 0; index < size; index += batch) {
      const job = jobs[Math.floor(index / GROUP_SIZE) % jobs.length]

      if (direct) {
        deliver(job)
        observe(job)
      } else {
        const { status } = await flow.runner.run('delivery', job, {})

        equal(status, 'success')
      }
    }
  }

  for (let index = 0; index < WARMUP; index++) {
    await run()
  }
  global.gc()
  const { heapUsed } = process.memoryUsage()
  let peak = heapUsed

  for (let index = 0; index < SAMPLES; index++) {
    const start = performance.now()

    await run()
    times.push(performance.now() - start)
    peak = Math.max(peak, process.memoryUsage().heapUsed)
  }
  global.gc()
  times.sort((a, b) => a - b)
  console.log({
    size, batch, direct,
    medianMs: times[Math.floor(SAMPLES / 2)].toFixed(4),
    p95Ms: times[Math.ceil(SAMPLES * 0.95) - 1].toFixed(4),
    sampledHeapGrowthKiB: Math.round((peak - heapUsed) / 1024),
    afterGcKiB: Math.round((process.memoryUsage().heapUsed - heapUsed) / 1024)
  })
  return regions.map(({ growth: { level, progress, experience, dirty }, celebrations }) =>
    ({ level, progress, experience, dirty, celebrations }))
}

flow.start()
try {
  for (const size of [100, 1000]) {
    const reference = await measure(size, 1, true)

    deepStrictEqual(await measure(size, 1, false), reference)
    deepStrictEqual(await measure(size, GROUP_SIZE, false), reference)
  }
} finally {
  flow.stop()
}
