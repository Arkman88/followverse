export const setupMusic = () => {
  const track = document.querySelector('audio')
  const button = document.querySelector('#music')

  track.volume = 0.25
  track.onplaying = () => {
    button.setAttribute('aria-pressed', 'true')
    button.title = 'Приостановить музыку'
  }
  track.onpause = () => {
    button.setAttribute('aria-pressed', 'false')
    button.title = 'Включить музыку'
  }
  button.onclick = async () => {
    if (track.paused) {
      try {
        await track.play()
      } catch ({ name }) {
        if (name !== 'AbortError') {
          button.title = 'Не удалось включить музыку'
        }
      }
    } else {
      track.pause()
    }
  }
}
