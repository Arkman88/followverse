import { strict as assert } from 'node:assert'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'

import { world } from '../server/world.js'
import { regions } from '../src/world/regions.js'

test('Shared settlement persists across restarts and rejects duplicate or invalid arrivals', () => {
  const path = join(mkdtempSync(join(tmpdir(), 'followverse-')), 'world.json')
  const server = world(path)

  assert.equal(server.join({ name: 'Тест', cityId: 1796236 }), null)
  assert.ok(server.join({ name: 'тест' }))
  assert.ok(server.join({ name: '<bad>' }))
  assert.ok(server.join({ name: 'unknown', cityId: -1 }))
  regions[0].growth.progress = 3
  server.tick()
  server.save()
  assert.equal(JSON.parse(readFileSync(path)).records.length, 101)
  for (const region of regions) {
    region.residents.length = 0
  }
  assert.deepEqual(world(path).snapshot(100), server.snapshot(100))
  assert.equal(regions[0].growth.progress, 3)
})
