import { MathUtils, Raycaster, Vector2 } from 'three'

import { caveAudio } from './caveAudio.js'
import { caveRoom } from './caveRoom.js'
import './cave.css'

export const caveWall = (people, leave) => {
  const dialog = document.querySelector('#cave')
  const sound = document.createElement('button')
  const audio = caveAudio(document.querySelector('audio'), sound)
  const ray = new Raycaster()
  const pointer = new Vector2()
  const count = dialog.querySelector('output')
  let room
  let drag = null
  let painted = -1
  const refresh = () => {
    if (dialog.open && painted !== people.length) {
      room.refresh()
      painted = people.length
      count.textContent = painted ? 'Жителей · ' + painted : 'Здесь появятся имена первых жителей'
    }
  }
  const open = () => {
    room ??= caveRoom(people)
    room.camera.rotation.set(0, 0, 0)
    room.camera.fov = 65
    room.camera.updateProjectionMatrix()
    dialog.showModal()
    audio.enter()
    refresh()
  }
  const zoom = factor => {
    const { camera } = room

    camera.fov = MathUtils.clamp(camera.fov * factor, 5, 85)
    camera.updateProjectionMatrix()
  }
  const render = (renderer, aspect, time) => {
    if (dialog.open) {
      const { scene, camera, torches, exit } = room

      if (camera.aspect !== aspect) {
        camera.aspect = aspect
        camera.updateProjectionMatrix()
      }
      audio.update(camera.rotation.y - exit.rotation.y)
      torches.update(time)
      renderer.render(scene, camera)
    }
    return dialog.open
  }

  dialog.append(sound)
  dialog.onclose = () => {
    audio.stop()
    drag = null
    room.dispose()
    room = null
    painted = -1
    leave()
  }
  dialog.querySelector('#closer').onclick = () => zoom(.65)
  dialog.querySelector('#farther').onclick = () => zoom(1 / .65)
  dialog.onwheel = event => {
    event.preventDefault()
    zoom(Math.exp(event.deltaY * .0015))
  }
  dialog.onpointerdown = ({ target, pointerId, clientX, clientY, isPrimary }) => {
    if (isPrimary && target === dialog) {
      dialog.setPointerCapture(pointerId)
      drag = { pointerId, clientX, clientY, distance: 0 }
    }
  }
  dialog.onpointermove = ({ pointerId, clientX, clientY }) => {
    if (drag?.pointerId === pointerId) {
      const { camera: { rotation, fov } } = room
      const speed = MathUtils.degToRad(fov) / dialog.clientHeight

      drag.distance += Math.hypot(clientX - drag.clientX, clientY - drag.clientY)
      rotation.y += (clientX - drag.clientX) * speed
      rotation.x = MathUtils.clamp(rotation.x + (clientY - drag.clientY) * speed, -Math.PI / 2, Math.PI / 2)
      drag.clientX = clientX
      drag.clientY = clientY
    }
  }
  dialog.onpointerup = ({ pointerId, clientX, clientY }) => {
    if (drag?.pointerId === pointerId && drag.distance < 6) {
      const { left, top, width, height } = dialog.getBoundingClientRect()
      const { camera, exit } = room

      pointer.set((clientX - left) * 2 / width - 1, 1 - (clientY - top) * 2 / height)
      camera.updateMatrixWorld()
      ray.setFromCamera(pointer, camera)
      if (ray.intersectObject(exit, false).length > 0) {
        dialog.close()
      }
    }
  }
  dialog.onlostpointercapture = () => {
    drag = null
  }
  return { open, refresh, render, prepare: audio.prepare }
}
