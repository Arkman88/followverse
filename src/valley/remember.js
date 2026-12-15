export const remember = (region, ids, text) => {
  const { events } = region.social

  events.unshift({ ids, text, at: Date.now() })
  events.length = Math.min(24, events.length)
  region.socialDirty = true
}
