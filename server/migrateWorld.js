export const migrateWorld = data => {
  const { version = 0, records, growth } = data

  if ((version === 0 || version === 1) && Array.isArray(records) &&
      growth && typeof growth === 'object' && Array.isArray(growth) === false) {
    // Version 1 allows optional social memory, so older releases retain it on save.
    if ('social' in data && (data.social === null || typeof data.social !== 'object' || Array.isArray(data.social))) {
      throw new Error('Invalid social memory')
    }
    // Legacy worlds stored these same fields without a format version.
    return { ...data, version: 1 }
  }
  throw new Error('Invalid or unsupported world format')
}
