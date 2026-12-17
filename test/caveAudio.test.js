import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { setImmediate } from 'node:timers/promises'

import { caveAudio } from '../src/cave/caveAudio.js'

test('Cave sound starts on arrival, loops only the background and stops between visits', async t => {
  const playing = []
  const button = { setAttribute() {} }
  const connect = node => node
  const param = () => ({ setTargetAtTime(value) { this.value = value } })
  const original = globalThis.AudioContext
  let clock = 0

  t.after(() => {
    if (original) {
      globalThis.AudioContext = original
    } else {
      delete globalThis.AudioContext
    }
  })
  t.mock.method(globalThis, 'fetch', async url => ({ ok: true, arrayBuffer: async () => url }))
  globalThis.AudioContext = class {
    state = 'running'
    get currentTime() { return clock }
    decodeAudioData = async data => data
    createGain = () => ({ gain: param(), connect })
    createStereoPanner = () => ({ pan: param(), connect })
    createBufferSource = () => ({
      connect,
      start() { playing.push(this) },
      stop(time) { this.end = time }
    })
  }
  const audio = caveAudio(null, button)

  audio.prepare()
  await setImmediate()
  assert.equal(playing.length, 0)
  audio.enter()
  audio.update(0)
  audio.update(1)
  assert.deepEqual(playing.map(({ buffer, loop }) => [buffer, loop]), [
    ['/cave/ambient.ogg', true], ['/cave/torch.ogg', true], ['/cave/steps.ogg', false]
  ])
  clock = 13
  audio.update(1)
  assert.equal(playing[3].buffer, '/cave/drop.ogg')
  assert.equal(playing[3].loop, false)
  button.onclick()
  assert.ok(playing.every(({ end }) => end > clock))
  clock = 45
  audio.update(1)
  assert.equal(playing.length, 4)
  button.onclick()
  audio.update(1)
  assert.equal(playing.length, 6)
  audio.stop()
  audio.enter()
  audio.update(0)
  assert.equal(playing.filter(({ buffer }) => buffer.endsWith('steps.ogg')).length, 2)
  audio.stop()
})
