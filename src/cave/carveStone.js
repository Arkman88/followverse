import { CanvasTexture } from 'three'

import { handwriting } from './handwriting.js'
import { petroglyph } from './petroglyph.js'

export const carveStone = ({ seed, marks, wall }, people, grain) => {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d', { willReadFrequently: true })
  const width = wall ? 4096 : 768
  const height = wall ? 1536 : 384
  const texture = new CanvasTexture(canvas)
  const offsetX = Math.round(seed * 43)
  const offsetY = Math.round(seed * 73)
  const engrave = (name, font, span) => {
    const { family, weight, spacing, slant, pressure, letters, color } = handwriting(name)
    const draw = () => {
      const advances = letters.map(({ letter }) => context.measureText(letter).width + font * spacing)
      const length = advances.reduce((sum, advance) => sum + advance, 0)
      const fit = Math.min(1, span / (length + font * .6))
      let cursor = -length / 2

      context.scale(fit, Math.min(1, fit * 1.45))
      letters.forEach(({ letter, angle, offset, stretch }, i) => {
        const advance = advances[i]

        context.save()
        context.translate(cursor + advance / 2, offset * font)
        context.rotate(angle)
        context.transform(1, 0, slant, stretch, 0, 0)
        context.strokeText(letter, 0, 0)
        context.fillText(letter, 0, 0)
        context.restore()
        cursor += advance
      })
    }

    context.font = weight + ' ' + font + 'px ' + family
    context.fillStyle = color
    context.strokeStyle = color
    context.lineWidth = Math.max(1, font * pressure)
    draw()
  }

  canvas.width = width
  canvas.height = height
  context.fillStyle = context.createPattern(grain, 'repeat')
  context.translate(offsetX, offsetY)
  context.fillRect(-offsetX, -offsetY, width, height)
  context.resetTransform()
  context.lineJoin = 'bevel'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.shadowColor = '#fff2d6'
  context.shadowOffsetY = 2
  context.shadowBlur = 1
  if (wall) {
    // Leave small scenes in the open strip below the names, away from the doorway.
    for (const [u, v, motif, scale] of [
      [.118, .17, 2, 2.8], [.156, .173, 2, 1.65], [.186, .16, 5, 2],
      [.31, .18, 0, 2.2], [.33, .162, 0, 1.56], [.518, .155, 4, 2.4],
      [.636, .18, 1, 2.5], [.81, .17, 5, 2.2], [.84, .155, 2, 2.3], [.89, .19, 0, 1.8]
    ]) {
      context.save()
      context.translate(width * u, height * (1 - v))
      context.rotate(.12 * Math.sin(motif + u * 27))
      petroglyph(context, motif, scale)
      context.restore()
    }
  }
  for (let i = 0; i < 15; i++) {
    const direction = i % 2 ? 1 : -1
    const start = wall ? (.09 + .83 * i / 15) * width : direction > 0 ? 88 : width - 88
    const y = height * (wall ? .78 + .12 * Math.sin(i * 3) ** 2 : .5 + .48 * Math.sin(seed + i * 17))
    const length = 4 + i % 6

    context.strokeStyle = '#272019'
    context.beginPath()
    context.moveTo(start, y)
    for (let j = 1; j <= length; j++) {
      context.lineWidth = 3 * (1 - j / (length + 1))
      context.lineTo(start + direction * j * 9, y + Math.sin(i * 7 + j) * 8 + j * 6)
      context.stroke()
    }
  }
  for (const { id, x, y, w, h, angle, motif } of marks) {
    const { name } = people[id]
    const span = Math.min(w * width, 670)
    const cell = h * height
    const size = Math.min(74, cell * .42, span * .33)
    const scale = Math.min(1, cell / (size * 1.98 + Math.abs(Math.sin(angle)) * span),
      span / (span + Math.abs(Math.sin(angle)) * size * 1.98))

    context.save()
    context.translate(x * width, (1 - y) * height)
    context.rotate(angle)
    context.scale(scale, scale)
    context.translate(0, -size * .58)
    petroglyph(context, motif, size / 72)
    context.translate(0, size * .93)
    engrave(name, size, span * .94)
    context.restore()
  }
  return { texture, relief: context.getImageData(0, 0, width, height) }
}
