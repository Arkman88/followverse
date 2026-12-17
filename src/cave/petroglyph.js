const motifs = [
  'M-8 15L-18 2L-21 -5L-17 -7L-10 0L-13 -15L-9 -17L-4 -5L-5 -22L0 -22L2 -5L5 -19L10 -18L8 -3L15 -13L19 -10L12 8L6 16Z',
  'M11 0A11 11 0 1 1 -11 0A11 11 0 1 1 11 0M0 -15V-23M0 15V23M15 0H25M-15 0H-25M11 11L17 17M-11 11L-17 17M11 -11L17 -17M-11 -11L-17 -17',
  'M-31 15L-21 -4L12 -2L21 -15L32 -11L21 -9L15 7L-18 6L-24 18M-12 6L-6 17M10 6L19 18M-21 -4L-30 -10M20 -14L11 -21M20 -14L24 -23',
  'M-24 17L-9 -3L0 17L14 -13L30 17ZM-9 -3L-4 7L-10 5L-15 7M8 0L15 3L20 -1',
  'M0 1Q-4 -6 4 -5Q12 -2 5 6Q-5 14 -12 3Q-18 -14 2 -15Q21 -16 20 4Q17 22 -8 19M-25 -10L-32 -16M-24 5L-32 9M25 -9L31 -15',
  'M0 -7L-2 5L-12 20M-2 5L9 18M-16 -15L-10 -5L0 -2L13 -6L18 -18M-4 -14A4 4 0 1 0 4 -14A4 4 0 1 0 -4 -14M-25 9L-25 -9M-30 -4L-25 -12L-20 -4',
  'M-30 4Q-15 -16 14 0L28 -10L25 12L14 3Q-12 19 -30 4ZM-16 1L-16 5M-4 -4L-10 -14L8 -4M-3 9L6 16',
  'M-31 5L-15 -3L0 6L15 -4L31 3M-29 15L-14 8L0 16L14 7L30 13M-12 -12Q0 -28 12 -12Z'
]

export const petroglyph = (context, index, scale) => {
  const path = new Path2D(motifs[index % motifs.length])

  context.save()
  context.scale(scale, scale)
  context.lineJoin = 'round'
  context.lineCap = 'round'
  context.lineWidth = 3.3
  context.strokeStyle = '#452b1b'
  if (index === 0) {
    context.fillStyle = '#613522'
    context.fill(path)
  }
  context.stroke(path)
  context.restore()
}
