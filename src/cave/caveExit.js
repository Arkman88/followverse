import { CanvasTexture, Mesh, MeshBasicMaterial, Shape, ShapeGeometry, SRGBColorSpace } from 'three'

export const caveExit = () => {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  const sky = context.createLinearGradient(0, 0, 0, 512)
  const outline = [[0, 0], [.03, .48], [.13, .77], [.36, .96], [.62, 1], [.85, .82], [1, .41], [.96, 0]]
  const shape = new Shape(outline.map(([x, y]) => ({ x, y })))
  const geometry = new ShapeGeometry(shape)
  const map = new CanvasTexture(canvas)
  const material = new MeshBasicMaterial({ map })
  const exit = new Mesh(geometry, material)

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
  context.fillStyle = '#fff4c8'
  context.font = 'bold 52px Georgia, serif'
  context.textAlign = 'center'
  context.fillText('Выход', 256, 450)
  map.colorSpace = SRGBColorSpace
  geometry.translate(-.5, 0, 0)
  geometry.scale(1.7, 2.45, 1)
  return exit
}
