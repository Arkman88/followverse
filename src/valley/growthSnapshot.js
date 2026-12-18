export const growthSnapshot = ({ level, progress, experience, trades }) => {
  const snapshot = { level, progress, experience }

  if (Object.keys(trades).length > 0) {
    snapshot.trades = { ...trades }
  }
  return snapshot
}
