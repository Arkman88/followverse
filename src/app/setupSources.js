export const setupSources = () => {
  const link = document.querySelector('.sources')
  const dialog = document.querySelector('#map-sources')
  const close = dialog.querySelector('button')

  link.onclick = event => {
    if (typeof dialog.showModal === 'function') {
      event.preventDefault()
      dialog.showModal()
    }
  }
  close.onclick = () => dialog.close()
  dialog.onkeydown = event => {
    if (event.key === 'Escape') {
      event.stopPropagation()
    }
  }
}
