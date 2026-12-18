import { strict as assert } from 'node:assert'
import { test } from 'node:test'

import { dialogue } from '../src/valley/dialogue.js'
import { sites } from '../src/valley/layout.js'

test('Every profession has distinct conversations with complete opening and reply lines', () => {
  const openings = new Set()

  for (const site of sites) {
    const speaker = { id: 0, site }

    for (const meetings of [2, 4]) {
      const [symbol, opening, response, answer] = dialogue(speaker, 1, meetings)

      assert.ok(symbol && response)
      assert.match(opening, /[а-яё]{3}/iu)
      assert.match(answer, /[а-яё]{3}/iu)
      assert.notEqual(opening, answer)
      openings.add(opening)
    }
  }
  assert.equal(openings.size, sites.length * 2)
})

test('Gift exchanges refer to the actual gift and keep the recipient icon', () => {
  const speaker = { id: 1, site: sites[0] }

  for (const [icon, word] of [['🍎', 'плод'], ['🌼', 'цветок'], ['🧺', 'корзину'], ['🎶', 'свирель']]) {
    const [symbol, opening, response, answer] = dialogue(speaker, 2, 4, icon)

    assert.equal(symbol, 'gift')
    assert.ok(opening.includes(word))
    assert.ok(response && answer)
  }
})

test('Rare exchanges about the world alternate with everyday life and support emerging speech', () => {
  const lines = Array.from({ length: 44 }, (_, i) => dialogue({ id: 0 }, 1, 3 + i * 2))
  const mysteries = lines.filter(([, call]) => /создал|наблюдают|над нами|игра/.test(call))

  assert.ok(lines.some(([, call]) => call.includes('дороже золота')))
  assert.equal(mysteries.length, 4)
  assert.ok(mysteries.some(([, , , reply]) => reply.includes('Аркадий')))
  for (const [, , , , first, second, question, answer] of mysteries) {
    assert.match(first, /^\S+$/)
    assert.match(second, /^\S+$/)
    assert.ok(question.includes(' ') && answer.includes(' '))
  }
})
