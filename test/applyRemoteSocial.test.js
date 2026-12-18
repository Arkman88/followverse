import { test } from 'node:test'
import { equal, throws } from 'node:assert/strict'
import { Vector3 } from 'three'

import { applyRemoteSocial } from '../src/app/applyRemoteSocial.js'

const key = '0.08104393070330615,0.547509186469228,0.8328658787751855'
const serverKey = '0.08104393070330615,0.547509186469228,0.8328658787751854'
const legacyAxis = new Vector3().fromArray(key.split(',').map(Number))

test('shared history survives Chrome rounding on load and poll without changing the local key', () => {
  const residents = [0, 1].map(id => ({ id, contacts: new Map(), pendingGifts: new Set() }))
  const region = { residents, key, legacyAxis }
  const bond = { a: 0, b: 1, meetings: 7, gifts: 1 }

  applyRemoteSocial([region], { [serverKey]: { bonds: [bond], events: [] } })
  equal(residents[0].contacts.get(1), bond)
  region.remote = true
  applyRemoteSocial([region], { [serverKey]: { bonds: [{ ...bond, gifts: 2 }], events: [] } })
  equal(residents[0].pendingGifts.has(1), true)
  equal(region.key, key)
})

test('unrelated and duplicate histories cannot overwrite a settlement', () => {
  const region = { key, legacyAxis, residents: [] }
  const memory = { bonds: [], events: [] }

  for (const other of ['0,0,1', 'bad', serverKey]) {
    throws(() => applyRemoteSocial([region], { [key]: memory, [other]: memory }), /settlement/)
    equal(region.social, undefined)
  }
})
