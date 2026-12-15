import { remember } from '../valley/remember.js'
import { relationship } from './relationship.js'

export const recordExchange = (regions, { from, to, id, host, offer, payment }, count) => {
  const source = regions.find(({ key }) => key === from)
  const target = regions.find(({ key }) => key === to)
  const traveler = source.residents.find(person => person.id === id)
  const partner = target.residents.find(person => person.id === host)
  const status = relationship(count) === relationship(count - 1) ? '' : ' · ' + relationship(count)

  if (source.social && target.social) {
    remember(source, [id], '@' + traveler.name + ' приносит из поселения «' + target.name + '» ' + payment + status)
    remember(target, [host], '@' + partner.name + ' получает от @' + traveler.name + ' ' + offer + status)
  }
}
