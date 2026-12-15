export const migrateWorld = data => {
  const { version = 0, records, growth } = data

  if ((version === 0 || version === 1) && Array.isArray(records) &&
      growth && typeof growth === 'object' && Array.isArray(growth) === false) {
    // Version 1 allows optional social memory, so older releases retain it on save.
    if ('social' in data && (data.social === null || typeof data.social !== 'object' || Array.isArray(data.social))) {
      throw new Error('Invalid social memory')
    }
    const { trade } = data

    if (trade !== undefined && (trade === null || typeof trade !== 'object' || Array.isArray(trade))) {
      throw new Error('Invalid trade data')
    }
    // Trips from older worlds acquire their remaining stops after cities are restored.
    if (trade?.trip?.pauses !== undefined) {
      const { start, end, pauses } = trade.trip
      let previous = start

      if (Array.isArray(pauses) === false) {
        throw new Error('Invalid travel schedule')
      }
      for (const { stop, wake, resume } of pauses) {
        if (Number.isSafeInteger(stop) && Number.isSafeInteger(wake) && Number.isSafeInteger(resume) &&
            stop >= previous && wake > stop && resume >= wake && resume < end) {
          previous = resume
        } else {
          throw new Error('Invalid overnight stop')
        }
      }
    }
    // Missing edits in older worlds mean the original city is still current.
    for (const { cityEdit } of records) {
      if (cityEdit !== undefined) {
        const { city, revision } = cityEdit ?? {}
        const valid = Number.isSafeInteger(revision) && revision > 0 && Number.isSafeInteger(city?.id) &&
          typeof city.label === 'string' && Array.isArray(city.ancient) && city.ancient.length === 2 && city.ancient.every(Number.isFinite)

        if (valid === false) {
          throw new Error('Invalid resident city correction')
        }
      }
    }
    // Legacy worlds stored these same fields without a format version.
    return { ...data, version: 1 }
  }
  throw new Error('Invalid or unsupported world format')
}
