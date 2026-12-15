import cityNamesRu from './cityNamesRu.json' with { type: 'json' }

export const cityName = ({ id, name, label }) =>
  cityNamesRu[id] ?? name ?? label?.replace(/, [A-Z]{2}$/, '')
