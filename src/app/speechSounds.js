const calls = ['А-у!', 'Бу…', 'Га-га?', 'Тэ?', 'У-ба!', 'М-м…', 'Хо?', 'И-а!', 'Ба-бу?', 'О-о…']
const replies = ['У-гу!', 'А-гы…', 'Гу!', 'Э-э?', 'Ба!', 'Мо-мо!', 'У-у!', 'Ая?', 'Пу-пу!', 'О-ба!']

export const speechSounds = ({ partner, topic, reply }) => {
  const sounds = reply ? replies : calls
  const index = partner + (topic ?? 0)

  return sounds[index % sounds.length]
}
