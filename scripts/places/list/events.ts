import type { EventYears } from '../../../src/game/types.ts'
import type { Entry, InfoEntry, Source } from '../types.ts'

/**
 * Historical events: the place to find is where the event happened (spec §4.1). Mostly a
 * coordinate plus the landmarks' buffer; a well-known event without a known spot uses its city's
 * OSM boundary. Never name the place in the event's name (spec §4.4).
 *
 * Each has its years (BC negative) and, like the landmarks, a German summary for the reveal: one
 * factual sentence of at most 25 words on what happened and where, plus the German Wikipedia
 * article (`null` if there is none). The English ones live in `en.ts`.
 */
export interface EventEntry extends Entry {
  source: Extract<Source, { kind: 'point' | 'osm' }>
  years: EventYears
  info: InfoEntry
}

export const events: EventEntry[] = []
