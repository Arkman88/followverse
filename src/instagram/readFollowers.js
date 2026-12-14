import { unzip } from 'fflate'

import { parseFollowers } from './parseFollowers.js'

const followers = /(?:^|\/)followers(?:_\d+)?\.json$/i
const maxBytes = 64 * 1024 * 1024
const decoder = new TextDecoder()

export const readFollowers = async files => {
  const names = []
  const documents = []
  let bytes = 0

  for (const file of files) {
    if (file.size > maxBytes) {
      throw new Error('Распакуйте архив и выберите только файлы followers_*.json.')
    }
    if (/\.zip$/i.test(file.name)) {
      const archive = new Uint8Array(await file.arrayBuffer())
      const filter = ({ name, originalSize }) => {
        const selected = followers.test(name)

        if (selected) {
          bytes += originalSize
        }
        return selected && bytes <= maxBytes
      }
      const entries = await new Promise((resolve, reject) => {
        unzip(archive, { filter }, (error, result) => {
          if (error) {
            reject(new Error('Не удалось открыть ZIP Instagram. Выберите распакованные JSON-файлы.'))
          } else {
            resolve(result)
          }
        })
      })

      for (const data of Object.values(entries)) {
        documents.push(data)
      }
    } else if (followers.test(file.name)) {
      bytes += file.size
      if (bytes <= maxBytes) {
        documents.push(await file.arrayBuffer())
      }
    }
    if (bytes > maxBytes) {
      throw new Error('Выберите меньше файлов подписчиков за один раз.')
    }
  }
  if (documents.length === 0) {
    throw new Error('Не найден followers_1.json. В экспорте Instagram выберите «Подписчики и подписки» и формат JSON.')
  }
  for (const data of documents) {
    const page = parseFollowers(decoder.decode(data))

    for (const name of page) {
      names.push(name)
    }
  }
  return names
}
