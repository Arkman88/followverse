const steps = []
const avenue = []

for (const [radius, height, slots] of [[4.67, .41, 40], [4.02, .67, 34], [3.37, .99, 28]]) {
  for (let i = 0; i <= slots / 2; i++) {
    const angle = Math.ceil(i / 2) * (i % 2 ? 1 : -1) * 2 * Math.PI / slots

    steps.push({ x: radius * Math.sin(angle), y: height, z: -radius * Math.cos(angle) })
  }
}

for (let row = 0; row < 30; row++) {
  for (const x of [-2.24, 2.24, -1.47, 1.47]) {
    avenue.push({ x, y: Math.abs(x) > 2 ? .17 : .11, z: 5.6 + row * .72 })
  }
}

// Even small delegations gather both in front of the winners and on the avenue.
export const awardAudience = [...steps.slice(0, 9), ...avenue.slice(0, 8), ...steps.slice(9), ...avenue.slice(8)]
