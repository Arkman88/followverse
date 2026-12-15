const extensionId = 'njlhegkabbbelnogcgnmjaapkehjaoof'
const missing = 'Установите расширение Followverse в Chrome и обновите админку. Также можно выбрать выгрузку Instagram.'

export const requestFollowers = async refresh => {
  const { runtime } = window.chrome ?? {}

  if (runtime?.sendMessage) {
    const response = await new Promise(resolve => {
      runtime.sendMessage(extensionId, { type: 'read-followverse-followers', refresh }, result => {
        resolve(runtime.lastError ? null : result)
      })
    })

    if (response?.error) {
      throw new Error(response.error)
    }
    if (Array.isArray(response?.names) && response.names.every(name => typeof name === 'string')) {
      return response
    }
  }
  throw new Error(missing)
}
