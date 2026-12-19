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

  const place = (index, { id, name, encounter }, selected, progress, role = '') => {
    const x = Math.round((point.x + 1) * width / 2)
    const label = pool[index] ?? { element: document.createElement('span') }
    const { element } = label
    const symbol = role ? undefined : speechSymbol(encounter)
    let y = Math.round((1 - point.y) * height / 2)

    if (role) {
      const span = Math.min(164, 18 + name.length * 7)

      // Stagger close runners without moving their labels away from their lane.
      for (let i = 0; i < index; i++) {
        const other = pool[i]

        if (other.role && Math.abs(x - other.x) < (span + other.span) / 2 && Math.abs(y - other.y) < 17) {
          y = other.y - 17
          i = -1
        }
      }
      label.span = span
    }

    if (index === pool.length) {
      pool.push(label)
      container.append(element)
    }
    if (index >= active) {
      element.hidden = false
    }
    if (label.name !== name || label.role !== role) {
      element.textContent = '@' + name
      element.dataset.role = role
      label.role = role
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

  const update = (settlements, selected, progress, olympics) => {
    const { scene } = olympics
    const visitor = selected && olympics.visitor(selected.id)
    let count = 0

    if (visitor && visitor.competing === false) {
      point.copy(visitor.position).addScaledVector(visitor.up, visitor.labelHeight).project(camera)
      if (Math.abs(point.x) <= 1 && Math.abs(point.y) <= 1 && Math.abs(point.z) <= 1) {
        place(count++, selected, true, progress, 'guest')
      }
    }
    if (scene.group.visible) {
      const { athletes, actors, group } = scene

      for (let i = 0; i < actors.length; i++) {
        const actor = actors[i]
        const chosen = actor.id === selected?.id

        athletes.headPosition(point, i)
        point.y += .37
        point.applyMatrix4(group.matrixWorld)
        if (chosen || point.distanceToSquared(camera.position) < 28 ** 2) {
          point.project(camera)
          if (Math.abs(point.x) <= 1 && Math.abs(point.y) <= 1 && Math.abs(point.z) <= 1) {
            place(count++, actor, chosen, progress, 'athlete')
          }
        }
      }
    }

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
