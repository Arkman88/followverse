import { PerspectiveCamera, SRGBColorSpace, WebGLRenderTarget } from 'three'

import { selfieCamera } from './selfieCamera.js'
import { selfieScene } from './selfieScene.js'

export const renderSelfie = (renderer, person, terrain, timestampMs, view) => {
  const { name, site: { role } } = person
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  const width = 1080
  const height = 1920
  const sky = context.createLinearGradient(0, 0, 0, height)
  const shade = context.createLinearGradient(0, 1160, 0, 1700)
  const camera = view ? selfieCamera(view.camera, view.visitor, width / height) : new PerspectiveCamera(51, width / height, .1, 5)
  const target = new WebGLRenderTarget(width, height, { colorSpace: SRGBColorSpace, samples: 4 })
  const previous = renderer.getRenderTarget()
  const pixels = context.createImageData(width, height)
  const { scene, dispose } = view ?? selfieScene(person, terrain, timestampMs)

  canvas.width = width
  canvas.height = height
  if (view === undefined) {
    camera.position.set(-.025, .76, 1.82)
    camera.lookAt(-.025, .61, 0)
  }
  try {
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.readRenderTargetPixels(target, 0, 0, width, height, new Uint8Array(pixels.data.buffer))
  } finally {
    renderer.setRenderTarget(previous)
    target.dispose()
    dispose?.()
  }

  // WebGL rows start at the bottom.
  context.putImageData(pixels, 0, 0)
  context.save()
  context.translate(0, height)
  context.scale(1, -1)
  context.globalCompositeOperation = 'copy'
  context.drawImage(canvas, 0, 0)
  context.restore()
  if (view === undefined) {
    context.globalCompositeOperation = 'destination-over'
    context.fillStyle = '#fff1bc'
    context.beginPath()
    context.arc(755, 465, 150, 0, 2 * Math.PI)
    context.fill()
    sky.addColorStop(0, '#146081')
    sky.addColorStop(.55, '#8fdbd5')
    sky.addColorStop(1, '#ffbc78')
    context.fillStyle = sky
    context.fillRect(0, 0, width, height)
    context.globalCompositeOperation = 'source-over'
  }
  shade.addColorStop(0, 'transparent')
  shade.addColorStop(1, '#102838')
  context.fillStyle = shade
  context.fillRect(0, 1160, width, height - 1160)
  context.textAlign = 'center'
  context.fillStyle = '#edffae'
  context.font = '800 58px system-ui'
  context.fillText('followverse.ru', 540, 292)
  context.fillStyle = 'white'
  context.font = '800 84px system-ui'
  context.fillText('@' + name, 540, 1450, 960)
  context.font = '500 50px system-ui'
  context.fillText(view?.visitor.status ?? role, 540, 1535, 940)
  return canvas
}
