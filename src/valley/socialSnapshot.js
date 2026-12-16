export const socialSnapshot = regions => {
  const saved = {}

  for (const { key, social } of regions) {
    if (key && social && (social.dance || social.bonds.length || social.events.length)) {
      saved[key] = social
    }
  }
  return saved
}
