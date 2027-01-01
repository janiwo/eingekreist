import type { Category, EventYears, LngLat, PlaceInfo } from '../../src/game/types.ts'
import type { Localized } from '../../src/i18n/locale.ts'

export type { LngLat }

/** [west, south, east, north] in degrees. */
export type BBox = [number, number, number, number]

/**
 * Where a place's geometry comes from. Names refer to the `name`/`NAME` property of the
 * Natural Earth 1:10m layer; several entries are merged into one place.
 */
export type Source =
  /** Admin-0 countries, by `ADM0_A3` code. */
  | { kind: 'country'; codes: string[] }
  /** Geography region polygons (deserts, mountain ranges, peninsulas …). */
  | { kind: 'region'; names: string[] }
  /** Marine polygons (seas, gulfs, straits, reefs). */
  | { kind: 'marine'; names: string[] }
  /** Lakes and reservoirs. */
  | { kind: 'lake'; names: string[] }
  /** River (and canal) centerlines, buffered by `bufferKm`. `bbox` drops same-named rivers elsewhere. */
  | { kind: 'river'; names: string[]; bbox?: BBox; bufferKm: number }
  /** Land and minor-island polygons that contain one of the points. */
  | { kind: 'land'; at: LngLat[] }
  /** All land and minor-island polygons lying completely inside the box. */
  | { kind: 'landIn'; bbox: BBox }
  /** OpenStreetMap areas (mostly administrative boundaries), by relation ID; closed ways by way ID. */
  | { kind: 'osm'; relations: number[]; ways?: number[] }
  /**
   * The line ways of an OpenStreetMap relation (e.g. the Great Wall's collection), buffered by
   * `bufferKm`. Ways whose first vertex lies in one of the `drop` boxes are left out.
   */
  | { kind: 'osmLines'; relation: number; drop?: BBox[]; bufferKm: number }
  /** A single coordinate, buffered by `bufferKm`. */
  | { kind: 'point'; at: LngLat; bufferKm: number }

export interface PlaceSource {
  /** Stable, unique, kebab-case. */
  id: string
  /** Display name in every UI language. */
  name: Localized
  /** Disambiguation shown after the name, if the name alone is ambiguous in its category. */
  qualifier?: Localized
  category: Category
  source: Source
  /** Events only: when it happened. */
  years?: EventYears
  /** Events only: the spot lies in the open sea (a wreck), so it needn't touch drawn land. */
  atSea?: boolean
  /** Polygon parts lying completely inside one of these boxes are dropped. */
  exclude?: BBox[]
  /** Landmarks and events, optionally landscapes and waters: summary and Wikipedia article in every UI language. */
  info?: PlaceInfo
}

/** A place's German summary and article; `wiki: null` where German Wikipedia has no article. */
export interface InfoEntry {
  summary: string
  wiki: string | null
}

/** The English counterpart, in `list/en.ts`. */
export interface EnglishInfo {
  summary: string
  wiki: string
}

/**
 * A list entry without its category (each list file sets the category for all its entries), with
 * the German name and qualifier. The other languages' names live in their own files (`list/en.ts`).
 */
export type Entry = Omit<PlaceSource, 'category' | 'name' | 'qualifier' | 'info'> & {
  name: string
  qualifier?: string
  info?: InfoEntry
}

/** A translated name; with a qualifier only where the German entry has one. */
export type Translation = string | { name: string; qualifier: string }
