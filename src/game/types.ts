import type { MultiPolygon, Polygon } from 'geojson'
// Explicit .ts extension: the place build scripts load this module in plain Node.
import type { Localized } from '../i18n/locale.ts'

/** [longitude, latitude] in degrees, as in GeoJSON. */
export type LngLat = [number, number]

export type Category =
  | 'country'
  | 'city'
  | 'island'
  | 'landscape'
  | 'water'
  | 'landmark'

export const CATEGORIES: readonly Category[] = [
  'country',
  'city',
  'island',
  'landscape',
  'water',
  'landmark',
]

export interface Place {
  id: string
  /** Display name in every UI language. */
  name: Localized
  /** Optional disambiguation suffix, e.g. „Stadt in Kanada“ / "city in Canada". */
  qualifier?: Localized
  category: Category
  /** Background shown on request during the reveal; every landmark has it, nothing else does. */
  info?: PlaceInfo
  /** Already buffered, simplified area of the place. */
  geometry: Polygon | MultiPolygon
}

/** What a landmark is and why it matters, plus where to read more (spec §2, reveal). */
export interface PlaceInfo {
  /** One sentence of at most `MAX_SUMMARY_WORDS` words. */
  summary: Localized
  /** Title of the Wikipedia article per language; English stands in where a language has none. */
  wiki: Partial<Localized> & { en: string }
}

export const MAX_SUMMARY_WORDS = 25

export interface Player {
  id: string
  name: string
  color: string
  score: number
}

export interface Circle {
  center: LngLat
  radiusKm: number
}

export interface Settings {
  targetScore: number
  /** Seconds per turn; `null` = no time limit. */
  turnSeconds: number | null
  showBorders: boolean
  categories: Category[]
}

export const DEFAULT_SETTINGS: Settings = {
  targetScore: 5,
  turnSeconds: 60,
  showBorders: true,
  categories: [...CATEGORIES],
}

export const MIN_RADIUS_KM = 1
/** Large enough for any guess near the place, small enough that a player has to know roughly where it is. */
export const MAX_RADIUS_KM = 4000
export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 8
/** Longest player name. */
export const MAX_NAME_LENGTH = 20
