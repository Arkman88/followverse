export const socialSnapshot = regions => {
  const saved = {}

  for (const { key, social, residents } of regions) {
    if (residents.length && social && (social.dance || social.bonds.length || social.events.length)) {
      saved[key] = social
    }
  }
  return saved
}
