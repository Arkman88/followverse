export const migrateWorld = data => {
  const { version = 0, records, growth } = data

  if ((version === 0 || version === 1) && Array.isArray(records) &&
      growth && typeof growth === 'object' && Array.isArray(growth) === false) {
    // Legacy worlds stored these same fields without a format version.
    return { ...data, version: 1 }
  }
  throw new Error('Invalid or unsupported world format')
}
