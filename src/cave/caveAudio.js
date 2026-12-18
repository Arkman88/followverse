const tracks = ['steps', 'ambient', 'torch', 'drop']
const fadeSeconds = .65

export const caveAudio = (music, button) => {
  let context
  let loading
  let buffers
  let mix = null
  let previousYaw
  let torch
  let nextDrop = 0
  let enabled = true
  let footsteps = false
  let originalVolume = 0
  let frame = 0
  const sources = new Set()
  const fadeMusic = target => {
    if (music) {
      const start = performance.now()
      const { volume } = music
      const fade = now => {
        const progress = Math.min(1, Math.max(0, (now - start) / (fadeSeconds * 1000)))

        music.volume = volume + (target - volume) * progress
        if (progress < 1) {
          frame = requestAnimationFrame(fade)
        } else {
          frame = 0
        }
      }

      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(fade)
    }
  }
  const syncButton = () => {
    const active = enabled && context?.state === 'running'

    button.setAttribute('aria-pressed', String(active))
    button.textContent = active ? 'Звук вкл.' : 'Включить звук'
  }
  const prepare = () => {
    if (enabled && globalThis.AudioContext) {
      if (context === undefined) {
        context = new AudioContext()
        context.onstatechange = syncButton
        syncButton()
      }
      if (context.state === 'suspended') {
        context.resume().catch(console.warn)
      }
      loading ??= Promise.all(tracks.map(async name => {
        const response = await fetch('/cave/' + name + '.ogg')

        if (response.ok) {
          return [name, await context.decodeAudioData(await response.arrayBuffer())]
        }
        throw new Error('Не удалось загрузить звук ' + name)
      })).then(entries => {
        buffers = Object.fromEntries(entries)
      }).catch(error => {
        loading = null
        console.warn(error)
      })
    }
  }
  const play = (name, level, pan = 0) => {
    const source = context.createBufferSource()
    const gain = context.createGain()
    const stereo = context.createStereoPanner()

    source.buffer = buffers[name]
    source.loop = name === 'ambient' || name === 'torch'
    gain.gain.value = level
    stereo.pan.value = pan
    source.connect(gain).connect(stereo).connect(mix)
    sources.add(source)
    source.onended = () => {
      sources.delete(source)
      source.disconnect()
      gain.disconnect()
      stereo.disconnect()
    }
    source.start()
    return stereo.pan
  }
  const stop = () => {
    if (mix) {
      const { currentTime } = context

      mix.gain.setTargetAtTime(0, currentTime, fadeSeconds / 5)
      for (const source of sources) {
        source.stop(currentTime + fadeSeconds)
      }
      sources.clear()
      mix = null
      fadeMusic(originalVolume)
    }
  }
  const update = yaw => {
    if (enabled && buffers && context.state === 'running') {
      const { currentTime } = context

      if (mix === null) {
        if (frame === 0) {
          originalVolume = music?.volume ?? 0
        }
        previousYaw = undefined
        fadeMusic(0)
        mix = context.createGain()
        mix.connect(context.destination)
        mix.gain.value = 0
        mix.gain.setTargetAtTime(1, currentTime, .12)
        play('ambient', .55)
        torch = play('torch', .416)
        if (footsteps) {
          play('steps', 1)
          footsteps = false
        }
        nextDrop = currentTime + 7 + Math.random() * 5
      }
      if (yaw !== previousYaw) {
        torch.setTargetAtTime(.75 * Math.sin(yaw), currentTime, .08)
        previousYaw = yaw
      }
      if (currentTime >= nextDrop) {
        play('drop', .26 + Math.random() * .2, Math.random() * 1.6 - .8)
        nextDrop = currentTime + 9 + Math.random() * 13
      }
    }
  }
  const enter = () => {
    footsteps = enabled
    prepare()
  }

  button.hidden = Boolean(globalThis.AudioContext) === false
  button.onclick = () => {
    enabled = context?.state === 'suspended' || enabled === false
    syncButton()
    if (enabled) {
      prepare()
    } else {
      stop()
    }
  }
  syncButton()
  return { prepare, enter, stop, update }
}
