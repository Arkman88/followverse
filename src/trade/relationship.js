export const relationship = count => {
  if (count >= 30) {
    return 'Союзники'
  }
  if (count >= 15) {
    return 'Торговые партнёры'
  }
  if (count >= 5) {
    return 'Дружественные племена'
  }
  return count > 0 ? 'Знакомые' : 'Незнакомцы'
}
