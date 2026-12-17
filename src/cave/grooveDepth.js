export const grooveDepth = ({ width, height, data }, u, v) => {
  const x = Math.min(width - 1, Math.max(0, Math.floor(u * width)))
  const y = Math.min(height - 1, Math.max(0, Math.floor((1 - v) * height)))
  const red = data[(y * width + x) * 4]

  return Math.max(0, 1 - red / 132) * .012
}
