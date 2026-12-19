import { renderSelfie } from './renderSelfie.js'

export const setupSelfie = (renderer, getSelected, settlements, clock, { scene, camera, olympics }) => {
  const button = document.querySelector('#selfie')
  const { textContent } = button
  const dialog = document.querySelector('#portrait')
  const preview = dialog.querySelector('img')
  const download = dialog.querySelector('a[download]')
  const share = dialog.querySelector('#share-selfie')
  const status = dialog.querySelector('[role="status"]')

  dialog.querySelector('#close-selfie').onclick = () => dialog.close()
  dialog.onclose = () => {
    URL.revokeObjectURL(download.href)
    preview.removeAttribute('src')
    download.removeAttribute('href')
    share.onclick = null
  }
  button.onclick = async () => {
    const person = getSelected()
    const visitor = olympics.visitor(person.id)
    const view = visitor ? { scene, camera, visitor } : undefined
    const terrain = visitor ? undefined : settlements.get(person.region).terrain

    button.textContent = textContent
    button.disabled = true
    try {
      const canvas = renderSelfie(renderer, person, terrain, clock.timestampMs, view)
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', .94))

      if (blob === null) {
        throw new Error('JPEG encoding failed')
      }
      if (person === getSelected()) {
        const url = URL.createObjectURL(blob)
        const files = [new File([blob], download.download, { type: blob.type })]

        preview.src = url
        download.href = url
        status.textContent = ''
        share.hidden = navigator.canShare?.({ files }) !== true
        share.onclick = async () => {
          try {
            await navigator.share({ files })
          } catch (error) {
            if (error.name !== 'AbortError') {
              status.textContent = 'Скачайте фото и откройте его в Instagram.'
            }
          }
        }
        dialog.showModal()
      }
    } catch {
      button.textContent = 'Не удалось сделать селфи. Повторить'
    } finally {
      button.disabled = false
    }
  }
}
