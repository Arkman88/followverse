import { FRIEND_AT } from '../valley/meetResidents.js'

export const describeSocial = ({ trait, contacts, region, id, previousRegions }, people) => {
  const friends = []
  const acquaintances = []
  const places = previousRegions ? new Set([...previousRegions, region]) : [region]
  const known = new Map(contacts)
  const events = []
  let gifts = 0

  for (const { social, archived } of places) {
    for (const event of social.events) {
      if (event.ids.includes(id)) {
        events.push(event)
      }
    }
    for (const { a, b, meetings, gifts } of archived?.get(id) ?? []) {
      const partner = a === id ? b : a
      const previous = known.get(partner)

      known.set(partner, { meetings: meetings + (previous?.meetings ?? 0), gifts: gifts + (previous?.gifts ?? 0) })
    }
  }
  for (const [partner, bond] of known) {
    const list = bond.meetings >= FRIEND_AT ? friends : acquaintances

    list.push('@' + people[partner].name)
    gifts += bond.gifts
  }
  return {
    profile: [trait.name, friends.length ? 'Друзья · ' + friends.join(', ') : '',
      acquaintances.length ? 'Знакомые · ' + acquaintances.join(', ') : '',
      gifts ? 'Обмен подарками · ' + gifts : ''].filter(Boolean).join('\n'),
    memories: events.sort((a, b) => b.at - a.at).slice(0, 4).map(({ at, text }) => new Date(at).toLocaleDateString('ru-RU') + ' · ' + text).join('\n')
  }
}
