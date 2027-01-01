/**
 * Checks the generated place dataset: valid geometries, no empty places, counts per category,
 * unique IDs and names (in every UI language), plausible city sizes, file size, that every place is visible on the
 * globe (spec §4.5), that every landmark and event has its info (spec §2, reveal), and that every
 * event has its years.
 *
 *   npm run validate:places
 */
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { area } from '@turf/area'
import { bbox } from '@turf/bbox'
import { booleanPointInPolygon } from '@turf/boolean-point-in-polygon'
import type { Position } from 'geojson'
import { decodePolygons, type PolygonFile } from '../../src/data/basemapCodec.ts'
import { decodePlaces, type PlaceFile } from '../../src/data/placeCodec.ts'
import { CATEGORIES, INFO_CATEGORIES, MAX_SUMMARY_WORDS, OPTIONAL_INFO_CATEGORIES, type Category, type Place } from '../../src/game/types.ts'
import { distanceKm } from '../../src/geo/sphere.ts'
import { LOCALES } from '../../src/i18n/locale.ts'
import { crossings, polygonsOf, type Polys } from './geometry.ts'
import { placeSources } from './list/index.ts'
import { PLACES_FILE } from './output.ts'
import type { BBox } from './types.ts'

/** Allowed number of places per category (spec §4.1, "approx."). */
export const COUNT_RANGES: Record<Category, [number, number]> = {
  country: [190, 200],
  city: [130, 320],
  island: [40, 70],
  landscape: [40, 120],
  water: [50, 75],
  landmark: [100, 200],
  event: [100, 160],
}

/** Longer events are left out (spec §4.1). */
export const MAX_EVENT_YEARS = 5

export const MAX_FILE_BYTES = 3_000_000
export const MAX_GZIP_BYTES = 1_000_000

/** City boundaries larger than this are outliers (spec §4.3, e.g. Chongqing). */
export const MAX_CITY_AREA_KM2 = 20_000
export const MAX_CITY_EXTENT_KM = 300

export interface Report {
  errors: string[]
  counts: Record<Category, number>
  fileBytes: number
  gzipBytes: number
  vertices: number
  largest: { id: string; vertices: number }[]
}

/** A sea or strait whose largest part holds less of its area is a set of slivers. */
export const MIN_MARINE_MAIN_PART = 0.5

const ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/

/** What the globe shows, to check that every place is visible on it. */
export interface Globe {
  land: { poly: Position[][]; bbox: BBox }[]
  /** Every land vertex, as `vertexKey`; places built from the same data share many of them. */
  landVertices: Set<number>
  /** IDs of places built from Natural Earth marine polygons. */
  marine: Set<string>
  /** IDs of events in the open sea (wrecks), which needn't touch land. */
  atSea: Set<string>
}

/** Exact key of a vertex rounded to COORD_DECIMALS (3), as a safe integer. */
const vertexKey = ([lng, lat]: Position) => Math.round(lng * 1000 + 180_000) * 200_000 + Math.round(lat * 1000 + 90_000)

export function makeGlobe(land: Polys, marine: Iterable<string>, atSea: Iterable<string> = []): Globe {
  return {
    land: land.map((poly) => ({ poly, bbox: bbox({ type: 'Polygon', coordinates: poly }) as BBox })),
    landVertices: new Set(land.flatMap((poly) => poly[0].map(vertexKey))),
    marine: new Set(marine),
    atSea: new Set(atSea),
  }
}

/** The globe's land (src/data/basemap/) and the marine places of the curated list. */
export function loadGlobe(): Globe {
  const file = JSON.parse(readFileSync('src/data/basemap/land.json', 'utf8')) as PolygonFile
  const land = decodePolygons(file).features[0].geometry.coordinates
  return makeGlobe(
    land,
    placeSources.filter((s) => s.source.kind === 'marine').map((s) => s.id),
    placeSources.filter((s) => s.atSea).map((s) => s.id),
  )
}

const overlaps = (a: BBox, b: BBox) => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1]
const inBox = ([lng, lat]: Position, b: BBox) => lng >= b[0] && lng <= b[2] && lat >= b[1] && lat <= b[3]

/**
 * Whether the area overlaps the globe's land: it shares a vertex with the land, a land vertex
 * lies inside it, or one of its vertices lies on land. Misses only edges that cross without any
 * vertex inside, which needs both outlines to be far coarser than ours.
 *
 * Ordered from cheap to costly: a point-in-polygon test against a continent walks all its
 * vertices, so it runs last and only for polygons whose box overlaps the place.
 */
function touchesLand(polys: Polys, globe: Globe): boolean {
  if (polys.some((p) => p[0].some((v) => globe.landVertices.has(vertexKey(v))))) return true
  const parts = polys.map((poly) => ({
    poly,
    box: bbox({ type: 'Polygon', coordinates: poly }) as BBox,
    candidates: [] as Globe['land'],
  }))
  for (const part of parts) {
    part.candidates = globe.land.filter((l) => overlaps(part.box, l.bbox))
    const geometry = { type: 'Polygon' as const, coordinates: part.poly }
    for (const { poly: land } of part.candidates) {
      if (land[0].some((v) => inBox(v, part.box) && booleanPointInPolygon(v, geometry))) return true
    }
  }
  for (const { poly, candidates } of parts) {
    for (const { poly: land, bbox: landBox } of candidates) {
      const landGeometry = { type: 'Polygon' as const, coordinates: land }
      if (poly[0].some((v) => inBox(v, landBox) && booleanPointInPolygon(v, landGeometry))) return true
    }
  }
  return false
}

/** Share of the area held by the largest part. */
function mainPartShare(polys: Polys): number {
  const areas = polys.map((p) => area({ type: 'Polygon', coordinates: p }))
  const total = areas.reduce((a, b) => a + b, 0)
  return total > 0 ? Math.max(...areas) / total : 0
}

function ringErrors(ring: Position[]): string | undefined {
  if (ring.length < 4) return `ring with ${ring.length} points`
  const [a, b] = [ring[0], ring[ring.length - 1]]
  if (a[0] !== b[0] || a[1] !== b[1]) return 'ring not closed'
  for (const [i, [lng, lat]] of ring.entries()) {
    if (!Number.isFinite(lng) || !Number.isFinite(lat) || Math.abs(lng) > 180 || Math.abs(lat) > 90) {
      return `coordinate out of range: ${lng},${lat}`
    }
    // An edge this long wraps around the antimeridian instead of being cut there.
    if (i > 0 && Math.abs(lng - ring[i - 1][0]) > 180) return `edge across the antimeridian at ${lng},${lat}`
  }
}

/** A second sentence: a full stop (or ! ?) and a capital, except after a number („15. Jahrhundert“) or „St.“. */
const SENTENCE_BREAK = /(?<![0-9]|\bSt)[.!?]\s+\p{Lu}/u

/**
 * Every landmark and event has one short sentence per language and an English article; so have those
 * landscapes and waters that carry an info. Nothing else has one.
 */
export function infoErrors(p: Place): string[] {
  if (!p.info) return INFO_CATEGORIES.includes(p.category) ? [`${p.category} without info`] : []
  if (![...INFO_CATEGORIES, ...OPTIONAL_INFO_CATEGORIES].includes(p.category)) return [`info on a ${p.category}`]
  const errors: string[] = []
  for (const locale of LOCALES) {
    const summary = p.info.summary[locale]?.trim()
    if (!summary) {
      errors.push(`no ${locale} summary`)
      continue
    }
    const words = summary.split(/\s+/).length
    if (words > MAX_SUMMARY_WORDS) errors.push(`${locale} summary has ${words} words > ${MAX_SUMMARY_WORDS}`)
    if (!summary.endsWith('.') || SENTENCE_BREAK.test(summary)) errors.push(`${locale} summary is not one sentence`)
    const article = p.info.wiki[locale]
    // English is required (checked below); the others may be missing, but not empty.
    if (locale !== 'en' && article !== undefined && !article.trim()) errors.push(`empty ${locale} Wikipedia article`)
  }
  if (!p.info.wiki.en?.trim()) errors.push('no English Wikipedia article')
  return errors
}

/** Every event, and nothing else, has its years: whole ones, in order, and there is no year 0. */
export function yearsErrors(p: Place): string[] {
  if (p.category !== 'event') return p.years ? [`years on a ${p.category}`] : []
  if (!p.years) return ['event without years']
  const { from, to } = p.years
  if ([from, to ?? from].some((y) => !Number.isInteger(y) || y === 0)) return [`impossible years ${from}–${to ?? from}`]
  if (to === undefined) return []
  if (to <= from) return [`years ${from}–${to} are not a range`]
  return to - from > MAX_EVENT_YEARS ? [`lasts ${to - from} years > ${MAX_EVENT_YEARS}`] : []
}

/** Without `globe`, the checks against the globe (spec §4.5) are skipped. */
export function validatePlaces(places: Place[], json: string, globe?: Globe): Report {
  const errors: string[] = []
  const counts = Object.fromEntries(CATEGORIES.map((c) => [c, 0])) as Record<Category, number>
  const ids = new Set<string>()
  const names = new Set<string>()
  const sizes: { id: string; vertices: number }[] = []

  for (const p of places) {
    const err = (msg: string) => errors.push(`${p.id}: ${msg}`)
    if (!ID_PATTERN.test(p.id)) err('ID is not kebab-case')
    if (ids.has(p.id)) err('duplicate ID')
    ids.add(p.id)
    if (!CATEGORIES.includes(p.category)) err(`unknown category ${p.category}`)
    else counts[p.category]++
    for (const locale of LOCALES) {
      const name = p.name[locale]
      if (!name?.trim()) {
        err(`no ${locale} name`)
        continue
      }
      // A qualifier exists in every language or in none.
      if (p.qualifier && !p.qualifier[locale]?.trim()) err(`no ${locale} qualifier`)
      const key = `${locale}|${p.category}|${name}|${p.qualifier?.[locale] ?? ''}`
      if (names.has(key)) err(`${locale} name "${name}" is ambiguous in its category; add a qualifier`)
      names.add(key)
    }

    infoErrors(p).forEach(err)
    yearsErrors(p).forEach(err)

    const polys = polygonsOf(p.geometry)
    if (polys.length === 0) err('empty geometry')
    let vertices = 0
    for (const rings of polys) {
      if (rings.length === 0) err('polygon without rings')
      for (const ring of rings) {
        vertices += ring.length
        const e = ringErrors(ring)
        if (e) err(e)
      }
    }
    sizes.push({ id: p.id, vertices })
    const crossed = crossings(polys)
    if (crossed > 0) err(`${crossed} self-intersections`)

    // Visible on the globe (spec §4.5): faulty entries are left out of the list, not patched.
    if (globe && p.category !== 'water') {
      const atSea = globe.atSea.has(p.id)
      if (touchesLand(polys, globe) === atSea) err(atSea ? 'marked as at sea, but touches land' : 'does not touch the land drawn on the globe')
    }
    if (globe?.marine.has(p.id)) {
      const share = mainPartShare(polys)
      if (share < MIN_MARINE_MAIN_PART) err(`fragmented: largest part holds only ${Math.round(share * 100)}% of the area`)
    }

    const km2 = area(p.geometry) / 1e6
    if (!(km2 > 0)) err('zero area')
    if (p.category === 'city') {
      const [w, s, e, n] = bbox(p.geometry)
      const extent = distanceKm([w, s], [e, n])
      if (km2 > MAX_CITY_AREA_KM2) err(`city area ${Math.round(km2)} km² > ${MAX_CITY_AREA_KM2}`)
      if (extent > MAX_CITY_EXTENT_KM) err(`city extent ${Math.round(extent)} km > ${MAX_CITY_EXTENT_KM}`)
    }
  }

  for (const c of CATEGORIES) {
    const [min, max] = COUNT_RANGES[c]
    if (counts[c] < min || counts[c] > max) errors.push(`${c}: ${counts[c]} places, expected ${min}–${max}`)
  }

  const fileBytes = Buffer.byteLength(json)
  const gzipBytes = gzipSync(json).length
  if (fileBytes > MAX_FILE_BYTES) errors.push(`file size ${fileBytes} B > ${MAX_FILE_BYTES} B`)
  if (gzipBytes > MAX_GZIP_BYTES) errors.push(`gzip size ${gzipBytes} B > ${MAX_GZIP_BYTES} B`)

  sizes.sort((a, b) => b.vertices - a.vertices)
  const vertices = sizes.reduce((sum, s) => sum + s.vertices, 0)
  return { errors, counts, fileBytes, gzipBytes, vertices, largest: sizes.slice(0, 8) }
}

export function formatReport(r: Report): string {
  const kb = (b: number) => `${Math.round(b / 1024)} KB`
  const lines = [
    `Places: ${CATEGORIES.map((c) => `${c} ${r.counts[c]}`).join(', ')}`,
    `Size: ${kb(r.fileBytes)} (gzip ${kb(r.gzipBytes)}), ${r.vertices} vertices`,
    `Largest: ${r.largest.map((s) => `${s.id} ${s.vertices}`).join(', ')}`,
    r.errors.length === 0 ? '✓ valid' : `✗ ${r.errors.length} errors:\n  ${r.errors.join('\n  ')}`,
  ]
  return lines.join('\n')
}

if (import.meta.main) {
  const json = readFileSync(PLACES_FILE, 'utf8')
  const report = validatePlaces(decodePlaces(JSON.parse(json) as PlaceFile), json, loadGlobe())
  console.log(formatReport(report))
  if (report.errors.length > 0) process.exit(1)
}
