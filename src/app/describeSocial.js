import { FRIEND_AT } from '../valley/meetResidents.js'

export const describeSocial = ({ trait, contacts, region, id }, people) => {
  const friends = []
  const acquaintances = []
  const events = region.social.events.filter(event => event.ids.includes(id)).slice(0, 4)
  let gifts = 0

  for (const [partner, bond] of contacts) {
    const list = bond.meetings >= FRIEND_AT ? friends : acquaintances

    list.push('@' + people[partner].name)
    gifts += bond.gifts
  }
  return {
    profile: [trait.name, friends.length ? 'Друзья · ' + friends.join(', ') : '',
      acquaintances.length ? 'Знакомые · ' + acquaintances.join(', ') : '',
      gifts ? 'Обмен подарками · ' + gifts : ''].filter(Boolean).join('\n'),
    memories: events.map(({ at, text }) => new Date(at).toLocaleDateString('ru-RU') + ' · ' + text).join('\n')
  }
}
