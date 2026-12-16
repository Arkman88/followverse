const greetings = [
  ['wave', 'Мир твоему дому!', 'smile', 'И твоему очагу!'],
  ['wave', 'Здравствуй, земляк!', 'sun', 'Светлого дня тебе!'],
  ['wave', 'Славься, наш полис!', 'smile', 'И люди его!'],
  ['wave', 'Радостной встречи!', 'heart', 'Добра тебе, путник!']
]

const gifts = {
  '🍎': ['gift', 'Вот плод из моего сада.', 'apple', 'Сладок, как нектар!'],
  '🌼': ['gift', 'Прими цветок в дар.', 'flower', 'Вплету его в венок!'],
  '🧺': ['gift', 'Возьми эту корзину.', 'basket', 'Как раз для оливок!'],
  '🎶': ['gift', 'Дарю тебе свирель.', 'music', 'Сыграю в твою честь!']
}

const crafts = {
  fisher: [
    ['fish', 'Кефаль идёт к берегу!', 'water', 'Забросим сеть?'],
    ['water', 'Море нынче тихо.', 'fish', 'Быть доброму улову!']
  ],
  potter: [
    ['fire', 'Какие амфоры обжечь?', 'leaf', 'Для масла, с ветвью!'],
    ['water', 'Кувшин держит воду?', 'smile', 'Ни капли не прольёт!']
  ],
  architect: [
    ['house', 'Где возвести портик?', 'sun', 'На солнечной стороне.'],
    ['water', 'Пустим воду по аркам?', 'house', 'До самой агоры!']
  ],
  merchant: [
    ['basket', 'Почём кувшин масла?', 'smile', 'Две драхмы, друг.'],
    ['apple', 'Меняю инжир на мёд!', 'basket', 'По рукам!']
  ],
  scribe: [
    ['house', 'Что решил совет?', 'tree', 'Разбить рощу у храма.'],
    ['moon', 'О чём твой свиток?', 'star', 'О пути светил.']
  ],
  sculptor: [
    ['house', 'Чей бюст изваять?', 'music', 'Поэта с лирой!'],
    ['sun', 'Видишь этот мрамор?', 'heart', 'В нём дремлет богиня.']
  ],
  priest: [
    ['fire', 'Огонь в храме горит?', 'heart', 'Храним его с рассвета.'],
    ['flower', 'Что несёшь к алтарю?', 'leaf', 'Лавровый венок.']
  ],
  musician: [
    ['music', 'Споём о героях?', 'heart', 'А я сыграю на лире!'],
    ['moon', 'Вечером в театр?', 'music', 'Хор уже собрался!']
  ]
}

const city = [
  ['sun', 'Куда спешишь с утра?', 'basket', 'За хлебом на агору.'],
  ['cloud', 'Тучи над холмами!', 'rain', 'Будет дождь для лоз.'],
  ['moon', 'Видишь ту звезду?', 'star', 'По ней плывут домой.'],
  ['tree', 'Отдохнём под оливой?', 'leaf', 'Там славная тень.'],
  ['fire', 'Что слышно на площади?', 'music', 'Глашатай зовёт на игры!'],
  ['rain', 'Дождь смыл нашу тропу.', 'sun', 'К полудню просохнет.'],
  ['mushroom', 'Что принесла осень?', 'basket', 'Полную корзину грибов!'],
  ['house', 'Зайдёшь на ужин?', 'heart', 'Принесу хлеб и сыр!']
]

// The two residents share one exchange, even when their professions differ.
export const dialogue = ({ id, site }, partner, meetings, giftIcon) => {
  const seed = id + partner

  if (giftIcon) {
    return gifts[giftIcon]
  }
  if (meetings <= 1) {
    return greetings[seed % greetings.length]
  }
  if (meetings % 2 === 0) {
    const lines = crafts[site.profession]

    return lines[(seed + meetings / 2) % lines.length]
  }
  return city[(seed + (meetings - 3) / 2) % city.length]
}
