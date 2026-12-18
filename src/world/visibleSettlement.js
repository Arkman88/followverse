// Legacy placeholders retain their keys for replay, even after the last resident leaves.
export const visibleSettlement = ({ fictional, residents, cityNames, incoming }) =>
  fictional === false || residents.length > 0 || cityNames.size > 0 || incoming?.size > 0
