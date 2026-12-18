import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, PointLight, SRGBColorSpace } from 'three'

import { exitArch, PASSAGE_LENGTH } from './exitArch.js'

export const caveExit = grain => {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  const sky = context.createLinearGradient(0, 0, 0, 512)
  const { arch, aperture } = exitArch(grain)
  const skyPlane = new PlaneGeometry(3, 3)
  const daylight = new PointLight(0xa4dcff, 7, 4.6)
  const map = new CanvasTexture(canvas)
  const material = new MeshBasicMaterial({ map })
  const landscape = new Mesh(skyPlane, material)
  const hitArea = new MeshBasicMaterial({ visible: false })
  const exit = new Mesh(aperture, hitArea)
  const dispose = () => {
    material.dispose()
    map.dispose()
    skyPlane.dispose()
    arch.geometry.dispose()
    arch.material.dispose()
    aperture.dispose()
    hitArea.dispose()
  }

  canvas.width = 512
  canvas.height = 512
  sky.addColorStop(0, '#61c7ef')
  sky.addColorStop(.62, '#fff4bc')
  sky.addColorStop(1, '#efa967')
  context.fillStyle = sky
  context.fillRect(0, 0, 512, 512)
  context.fillStyle = '#fffad9'
  context.beginPath()
  context.arc(304, 170, 54, 0, Math.PI * 2)
  context.fill()
  for (const [layer, color] of ['#8eaca4', '#507c6b', '#284e44', '#17332e'].entries()) {
    context.fillStyle = color
    context.beginPath()
    context.moveTo(0, 512)
    for (let x = 0; x <= 512; x += 16) {
      context.lineTo(x, 240 + layer * 52 + 45 * Math.sin(x / 75 + layer) + 9 * Math.cos(x / 15))
    }
    context.lineTo(512, 512)
    context.fill()
  }
  map.colorSpace = SRGBColorSpace
  daylight.position.set(.17, 1.55, -PASSAGE_LENGTH + .7)
  landscape.position.set(0, 1.38, -PASSAGE_LENGTH - .01)
  exit.add(arch, landscape, daylight)
  return { exit, dispose }
}
