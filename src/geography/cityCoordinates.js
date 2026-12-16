import coordinates from './coordinates.json' with { type: 'json' }

export const cityCoordinates = ({ id, lon, lat, ancient }) =>
  coordinates[id] ?? (Number.isFinite(lon) && Number.isFinite(lat) ? [lon, lat] : ancient)
