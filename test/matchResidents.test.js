import { strict as assert } from 'node:assert'
import { test } from 'node:test'

import { matchResidents } from '../src/app/matchResidents.js'

test('Nickname search ranks exact, prefix and substring matches without changing resident order', () => {
  const people = ['alex_ira', 'ira.7', 'IRA', 'ivan'].map((name, id) => ({ name, id }))
  const [partial, prefix, exact] = people

  assert.deepEqual(matchResidents(people, '@IrA'), [exact, prefix, partial])
  assert.deepEqual(matchResidents(people, 'i'), [prefix, exact, people[3], partial])
  assert.deepEqual(matchResidents(people, '.7'), [prefix])
  assert.deepEqual(people.map(({ id }) => id), [0, 1, 2, 3])
})

test('Search ignores an empty handle and includes newly arrived residents', () => {
  const people = []
  const person = { name: 'Лёша_1' }

  assert.deepEqual(matchResidents(people, 'лё'), [])
  people.push(person)
  assert.deepEqual(matchResidents(people, ' @ЛЁ '), [person])
  assert.deepEqual(matchResidents(people, '@'), [])
  assert.deepEqual(matchResidents(people, ''), [])
})
