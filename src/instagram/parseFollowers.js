const profile = /^https?:\/\/(?:www\.)?instagram\.com\/(?:_u\/)?([a-z0-9_.]{1,30})\/?(?:[?#].*)?$/i

export const parseFollowers = text => {
  const data = JSON.parse(text.replace(/^\uFEFF/, ''))
  const rows = Array.isArray(data) ? data : data?.relationships_followers
  const names = []

  if (Array.isArray(rows)) {
    for (const row of rows) {
      const item = row?.string_list_data?.[0]
      const linked = profile.exec(item?.href)?.[1]
      const name = item?.value || linked || row?.title

      if (typeof name === 'string' && /^[a-z0-9_.]{1,30}$/i.test(name)) {
        names.push(name)
      } else {
        throw new Error('Не удалось прочитать ник в выгрузке. Проверьте файл подписчиков.')
      }
    }
    return names
  }
  throw new Error('Нужен список подписчиков Instagram в формате JSON.')
}
