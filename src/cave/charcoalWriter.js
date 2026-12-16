import { handwriting } from './handwriting.js'

export const charcoalWriter = () => {
  const patterns = new Map()
  const pigment = (context, color) => {
    if (patterns.has(color) === false) {
      const tile = document.createElement('canvas')
      const brush = tile.getContext('2d')

      tile.width = 96
      tile.height = 96
      brush.fillStyle = color
      brush.fillRect(0, 0, tile.width, tile.height)
      brush.globalCompositeOperation = 'destination-out'
      for (let i = 0; i < 2300; i++) {
        brush.globalAlpha = .12 + (i % 11) * .06
        brush.fillRect((i * 37 + i * i) % 97, (i * 53 + Math.floor(i / 97)) % 96, i % 5 ? 1 : 3, 1)
      }
      patterns.set(color, context.createPattern(tile, 'repeat'))
    }
    return patterns.get(color)
  }

  return (context, name, size, span) => {
    const { color, pale, family, weight, slant, pressure, spacing, letters } = handwriting(name)
    const font = Math.min(48, size * .52, span / (letters.length * .44))
    const wash = context.createRadialGradient(0, 0, 0, 0, 0, 1)

    context.save()
    context.font = weight + ' ' + font + 'px ' + family
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    const advances = letters.map(({ letter }) => context.measureText(letter).width + spacing * font)
    const length = advances.reduce((sum, value) => sum + value, 0)
    const scale = Math.min(1, span / (length + font * .6))
    let cursor = -length / 2

    context.translate(0, size * .62)
    context.save()
    context.scale(Math.min(span * .59, (length + font) * scale * .75), font * 1.15)
    wash.addColorStop(0, pale ? '#20100adb' : '#ffda9ba8')
    wash.addColorStop(.62, pale ? '#20100a95' : '#ffda9b80')
    wash.addColorStop(1, 'transparent')
    context.fillStyle = wash
    context.fillRect(-1, -1, 2, 2)
    context.restore()
    context.scale(scale, 1)
    context.fillStyle = pigment(context, color)
    context.strokeStyle = color
    context.lineJoin = 'round'
    context.lineWidth = font * pressure
    letters.forEach(({ letter, angle, offset, stretch }, index) => {
      const advance = advances[index]

      context.save()
      context.translate(cursor + advance / 2, offset * font)
      context.rotate(angle)
      context.transform(1, 0, slant, stretch, 0, 0)
      context.globalAlpha = .6
      context.strokeText(letter, 0, 0)
      context.globalAlpha = 1
      context.fillText(letter, 0, 0)
      context.restore()
      cursor += advance
    })
    context.restore()
  }
}
