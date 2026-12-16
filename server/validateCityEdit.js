export const validateCityEdit = ({ city, revision }) => {
  const valid = Number.isSafeInteger(revision) && revision > 0 && Number.isSafeInteger(city?.id) &&
    typeof city.label === 'string' && Array.isArray(city.ancient) && city.ancient.length === 2 && city.ancient.every(Number.isFinite)

  if (valid === false) {
    throw new Error('Invalid resident city correction')
  }
}
