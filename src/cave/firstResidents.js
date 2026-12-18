// Production snapshot, 17 December 2026. Resident IDs are immutable arrival indices.
const LAST_INSCRIBED_ID = 86

export const firstResidents = people => people.slice(0, LAST_INSCRIBED_ID + 1)
