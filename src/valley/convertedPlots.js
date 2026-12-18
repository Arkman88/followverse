// The last ten stages upgrade existing plots, so they change era with the original building.
export const convertedPlots = (level, epochProgress) => {
  const plots = Math.min(level, 15)

  return Math.min(plots, Math.floor(epochProgress * (plots + 1)))
}
