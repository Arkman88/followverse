export const reelReport = (reels, names) => {
  if (reels && Number.isInteger(reels.scanned)) {
    const { total, read, cached, scanned, failed, comments } = reels
    const incoming = new Set(names.map(name => name.toLowerCase()))
    const matched = new Set(comments.map(({ name }) => name.toLowerCase()).filter(name => incoming.has(name)))
    const errors = failed ? ' Ошибок загрузки — ' + failed + '.' : ''
    const summary = ' Рилсов с комментариями — ' + read + ' из ' + total + ', из кеша — ' + cached +
      '. Комментариев прочитано — ' + scanned + ', от подписчиков — ' + comments.length +
      '. Новых подписчиков с комментариями — ' + matched.size + '.' + errors

    if (total === 0) {
      return ' Не удалось найти рилсы в профиле.' + errors
    }
    if (scanned === 0) {
      return summary + ' Проверьте доступ к комментариям в Instagram и нажмите «Повторить».'
    }
    return summary + ' Учтены только загруженные комментарии.'
  }
  return ' Проверьте доступ к Instagram и перезагрузите расширение Followverse версии 1.2.1 или новее.'
}
