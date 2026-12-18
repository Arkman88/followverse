import { Vector3 } from 'three'

import { speechText } from './speechText.js'
import { speechSymbol } from './speechSymbol.js'

export const residentLabels = (container, camera) => {
  const point = new Vector3()
  const pool = []
  let width = 0
  let height = 0
  let active = 0

  const resize = (w, h) => {
    width = w
    height = h
  }

  const place = (index, { id, name, encounter }, selected, progress) => {
    const x = Math.round((point.x + 1) * width / 2)
    const y = Math.round((1 - point.y) * height / 2)
    const label = pool[index] ?? { element: document.createElement('span') }
    const { element } = label
    const symbol = speechSymbol(encounter)

    if (index === pool.length) {
      pool.push(label)
      container.append(element)
    }
    if (index >= active) {
      element.hidden = false
    }
    if (label.name !== name) {
      element.textContent = '@' + name
      label.name = name
      label.encounter = null
    }
    if (symbol) {
      const text = speechText(encounter, id, progress)

      if (label.encounter !== encounter || label.text !== text) {
        const bubble = label.bubble ?? document.createElement('b')

        bubble.dataset.speech = symbol
        bubble.textContent = text
        label.text = text
        element.append(bubble)
        label.bubble = bubble
        label.encounter = encounter
      }
    } else if (label.encounter) {
      label.bubble.remove()
      label.encounter = null
    }
    if (label.selected !== selected) {
      element.classList.toggle('selected', selected)
      label.selected = selected
    }
    if (label.x !== x || label.y !== y) {
      element.style.transform = 'translate(' + x + 'px,' + y + 'px)'
      label.x = x
      label.y = y
    }
  }

  const update = (settlements, selected, progress) => {
    let count = 0

    for (const { details, villagers, residents } of settlements.values()) {
      if (details.visible) {
        for (let i = 0; i < residents.length; i++) {
          const person = residents[i]

          villagers.headPosition(point, i)
          point.y += .32
          point.applyMatrix4(details.matrixWorld).project(camera)
          if (Math.abs(point.x) <= 1 && Math.abs(point.y) <= 1 && Math.abs(point.z) <= 1) {
            place(count, person, person === selected, progress)
            count++
          }
        }
      }
    }
    for (let i = count; i < active; i++) {
      pool[i].element.hidden = true
    }
    active = count
  }

  return { resize, update }
}
