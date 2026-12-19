import { dayMs, gameSchedule } from '../src/olympus/gameSchedule.js'
import { CONSTRUCTION_EPOCHS_MS } from '../src/valley/antiquityProgress.js'
import { sites } from '../src/valley/layout.js'
import { validateTravel } from './validateTravel.js'
import { validateCityEdit } from './validateCityEdit.js'

const FIRST_LEGACY_GAMES_MS = Date.parse('2026-12-19T15:00:00+03:00')

export const migrateWorld = data => {
  const { version = 0, records, growth, moves = [], trade } = data
  let previous = 0

  if ((version === 0 || version === 1) && Array.isArray(records) &&
      growth && typeof growth === 'object' && Array.isArray(growth) === false) {
    // Version 1 saves without this marker still belong to the first construction cycle.
    if (data.constructionEpochMs !== undefined && CONSTRUCTION_EPOCHS_MS.includes(data.constructionEpochMs) === false) {
      throw new Error('Unknown construction epoch')
    }
    // Older worlds acquire their first Olympic record at the next daily competition.
    if (data.olympics !== undefined) {
      const { start, entrants, previousMedals = [] } = data.olympics ?? {}
      const validMedals = Array.isArray(previousMedals) &&
        previousMedals.every(entry => Number.isSafeInteger(entry?.id) && entry.id >= 0 && entry.id < records.length &&
          Array.isArray(entry.medals) && entry.medals.length === 3 &&
          entry.medals.every(count => Number.isSafeInteger(count) && count >= 0)) &&
        new Set(previousMedals.map(({ id }) => id)).size === previousMedals.length
      const legacy = Number.isSafeInteger(start) && start >= FIRST_LEGACY_GAMES_MS &&
        (start - FIRST_LEGACY_GAMES_MS) % dayMs === 0
      const valid = validMedals && Number.isSafeInteger(start) && (legacy || gameSchedule(start) === start) &&
        Array.isArray(entrants) && entrants.length >= 2 &&
        entrants.every(entry => Number.isSafeInteger(entry?.id) && entry.id >= 0 && entry.id < records.length &&
          typeof entry.city === 'string' && [entry.heat, entry.sprint, entry.javelin].every(value =>
            Number.isSafeInteger(value) && value > 0)) &&
        new Set(entrants.map(({ id }) => id)).size === entrants.length

      if (valid === false) {
        throw new Error('Invalid Olympic results')
      }
    }
    // Legacy settlements acquire an empty profession ledger on load. Keep it absent on disk until the first delivery.
    for (const { trades, colosseum = 0 } of Object.values(growth)) {
      // An absent counter represents a world saved before the first shared block.
      if (Number.isSafeInteger(colosseum) === false || colosseum < 0) {
        throw new Error('Invalid Colosseum contribution')
      }
      if (trades !== undefined) {
        const valid = trades && typeof trades === 'object' && Array.isArray(trades) === false &&
          Object.entries(trades).every(([profession, count]) => Number.isSafeInteger(count) && count >= 0 &&
            sites.some(site => site.profession === profession))

        if (valid !== true) {
          throw new Error('Invalid profession deliveries')
        }
      }
    }
    // Older worlds have no overrides and keep deterministic automatic assignments.
    if (data.professions !== undefined) {
      const { professions } = data
      const valid = professions && typeof professions === 'object' && Array.isArray(professions) === false &&
        Object.entries(professions).every(([key, choice]) => {
          const id = Number(key)

          return Number.isSafeInteger(id) && id >= 0 && id < records.length && String(id) === key &&
            Number.isSafeInteger(choice?.revision) && choice.revision > 0 &&
            sites.some(({ profession }) => profession === choice.profession)
        })

      if (valid !== true) {
        throw new Error('Invalid profession assignment')
      }
    }
    // Version 1 allows optional social memory, so older releases retain it on save.
    if ('social' in data && (data.social === null || typeof data.social !== 'object' || Array.isArray(data.social))) {
      throw new Error('Invalid social memory')
    }

    if (trade !== undefined && (trade === null || typeof trade !== 'object' || Array.isArray(trade))) {
      throw new Error('Invalid trade data')
    }
    // Trips from older worlds acquire their remaining stops after cities are restored.
    if (trade?.trip?.pauses !== undefined) {
      validateTravel(trade.trip)
    }
    for (const { cityEdit, initialProfession } of records) {
      if (initialProfession !== undefined && sites.some(site => site.profession === initialProfession) === false) {
        throw new Error('Invalid initial profession')
      }
      if (cityEdit !== undefined) {
        validateCityEdit(cityEdit ?? {})
      }
    }
    // Legacy edits are labels only. Only explicit moves change settlement membership.
    if (Array.isArray(moves) === false) {
      throw new Error('Invalid relocation history')
    }
    for (const event of moves) {
      const { offset, id, arrived, placementRadius, start } = event

      if (Number.isSafeInteger(offset) && offset >= previous && offset <= records.length &&
          Number.isSafeInteger(id) && id >= 0 && id < offset) {
        previous = offset
      } else {
        throw new Error('Invalid relocation order')
      }
      if (arrived !== true) {
        validateCityEdit(event)
        if (Number.isFinite(placementRadius) === false || placementRadius <= 0) {
          throw new Error('Invalid relocation scale')
        }
        if (start !== undefined) {
          validateTravel(event)
        }
      }
    }
    // Legacy worlds stored these same fields without a format version.
    return { ...data, version: 1 }
  }
  throw new Error('Invalid or unsupported world format')
}
