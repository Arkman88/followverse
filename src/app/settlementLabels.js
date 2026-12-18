import { Vector3 } from 'three'

export const settlementLabels = (container, camera, visit) => {
  const point = new Vector3()
  const labels = []
  const visible = []
  const placed = []
  let width = 0
  let height = 0

  const resize = (w, h) => {
    width = w
    height = h
  }
  const add = settlement => {
    const { name } = settlement
    const button = document.createElement('button')

    button.type = 'button'
    button.className = 'settlement-label'
    button.hidden = true
    button.textContent = name
    button.title = name
    button.onclick = () => visit(settlement)
    container.append(button)
    labels.push({ button, settlement, x: 0, y: 0, distance: 0, moved: true })
  }
  const update = () => {
    visible.length = 0
    for (const label of labels) {
      const { settlement: { axis, root, name }, button } = label
      const { position } = root
      const distance = camera.position.distanceTo(position)
      let show = false

      if (root.visible && distance > 52 && distance < 320 && camera.position.dot(axis) > position.length()) {
        const offset = Math.min(height * .18, 13 * height * camera.projectionMatrix.elements[5] / (2 * distance))

        const projected = point.copy(position).project(camera)
        const x = Math.round((projected.x + 1) * width / 2)
        const y = Math.round((1 - projected.y) * height / 2 - offset - 18)

        label.moved = label.moved || label.x !== x || label.y !== y
        label.x = x
        label.y = y
        label.distance = distance
        show = point.z > -1 && point.z < 1 && label.x > 0 && label.x < width &&
          label.y > 16 && label.y < height - 16
        if (show) {
          if (button.title !== name) {
            button.title = name
            button.textContent = name
          }
          visible.push(label)
        }
      }
      if (show === false && button.hidden === false) {
        button.hidden = true
      }
    }
    placed.length = 0
    visible.sort((a, b) => a.distance - b.distance)
    for (const label of visible) {
      const { button, x, y } = label
      const overlap = placed.some(other =>
        Math.abs(x - other.x) < Math.min(228, width * .48) && Math.abs(y - other.y) < 52)

      if (button.hidden !== overlap) {
        button.hidden = overlap
      }
      if (overlap === false) {
        placed.push(label)
        if (label.moved) {
          button.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%,-50%)'
          label.moved = false
        }
      }
    }
  }

  return { add, resize, update }
}
