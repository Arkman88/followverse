import { mastery } from './mastery.js'

export const deliveryValue = (deliveries, models, { model }) =>
  mastery(deliveries).level * (models.includes(model) ? 2 : 1)
