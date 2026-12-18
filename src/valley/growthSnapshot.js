export const growthSnapshot = ({ level, progress, experience, trades, colosseum }) => {
  const snapshot = { level, progress, experience }

  if (colosseum > 0) {
    snapshot.colosseum = colosseum
  }
  if (Object.keys(trades).length > 0) {
    snapshot.trades = { ...trades }
  }
  return snapshot
}
