/**
 * Downloads and caches the raw source data (gitignored in .cache/places/).
 * Natural Earth comes from GitHub; OSM boundaries from Nominatim and OSM lines from Overpass,
 * respecting their usage policies: few requests, a generic User-Agent, every response cached.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import type { Feature, FeatureCollection, Geometry, MultiPolygon, Polygon, Position } from 'geojson'

export const CACHE_DIR = '.cache/places'
const NE_BASE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/v5.1.2/geojson'
const NOMINATIM = 'https://nominatim.openstreetmap.org/lookup'
const USER_AGENT = 'eingekreist-place-builder/1.0'
const NOMINATIM_BATCH = 20
const OVERPASS = 'https://overpass-api.de/api/interpreter'

export type NeLayer =
  | 'admin_0_countries'
  | 'admin_0_boundary_lines_land'
  | 'land'
  | 'minor_islands'
  | 'geography_regions_polys'
  | 'geography_marine_polys'
  | 'lakes'
  | 'rivers_lake_centerlines'

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function download(url: string, init?: RequestInit): Promise<string> {
  const res = await fetch(url, { ...init, headers: { 'User-Agent': USER_AGENT } })
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`)
  return res.text()
}

/** A Natural Earth 1:10m layer as GeoJSON, from the cache or downloaded once. */
export async function naturalEarth(layer: NeLayer): Promise<FeatureCollection> {
  const file = `${CACHE_DIR}/ne_10m_${layer}.geojson`
  let text: string
  if (existsSync(file)) {
    text = readFileSync(file, 'utf8')
  } else {
    mkdirSync(CACHE_DIR, { recursive: true })
    console.log(`↓ ${file}`)
    text = await download(`${NE_BASE}/ne_10m_${layer}.geojson`)
    writeFileSync(file, text)
  }
  return JSON.parse(text) as FeatureCollection
}

const osmFile = (id: number) => `${CACHE_DIR}/osm/R${id}.geojson`

/** OSM relation boundaries by ID. Missing ones are fetched from Nominatim in batches. */
export async function osmBoundaries(ids: number[]): Promise<Map<number, Polygon | MultiPolygon>> {
  mkdirSync(`${CACHE_DIR}/osm`, { recursive: true })
  const missing = ids.filter((id) => !existsSync(osmFile(id)))
  for (let i = 0; i < missing.length; i += NOMINATIM_BATCH) {
    if (i > 0) await sleep(1100)
    const batch = missing.slice(i, i + NOMINATIM_BATCH)
    const params = new URLSearchParams({
      osm_ids: batch.map((id) => `R${id}`).join(','),
      format: 'geojson',
      polygon_geojson: '1',
      // Server-side simplification (degrees); far below our own tolerance, but saves bandwidth.
      polygon_threshold: '0.0005',
    })
    console.log(`↓ Nominatim: ${batch.length} relations`)
    const fc = JSON.parse(await download(`${NOMINATIM}?${params}`)) as FeatureCollection
    for (const f of fc.features) {
      const id = Number(f.properties?.osm_id)
      writeFileSync(osmFile(id), JSON.stringify(f))
    }
    for (const id of batch) {
      if (!existsSync(osmFile(id))) throw new Error(`OSM relation ${id} not returned by Nominatim`)
    }
  }
  const out = new Map<number, Polygon | MultiPolygon>()
  for (const id of ids) {
    const f = JSON.parse(readFileSync(osmFile(id), 'utf8')) as Feature<Geometry>
    if (f.geometry.type !== 'Polygon' && f.geometry.type !== 'MultiPolygon') {
      throw new Error(`OSM relation ${id}: expected an area, got ${f.geometry.type}`)
    }
    out.set(id, f.geometry)
  }
  return out
}

interface OverpassWay {
  type: 'way'
  geometry?: { lat: number; lon: number }[]
}

/** The line geometry of every way in an OSM relation, from the cache or Overpass (one request). */
export async function osmRelationWays(id: number): Promise<Position[][]> {
  const file = `${CACHE_DIR}/osm/R${id}-ways.json`
  if (!existsSync(file)) {
    mkdirSync(`${CACHE_DIR}/osm`, { recursive: true })
    console.log(`↓ Overpass: ways of relation ${id}`)
    const query = `[out:json][timeout:300];rel(${id});way(r);out geom;`
    writeFileSync(file, await download(OVERPASS, { method: 'POST', body: new URLSearchParams({ data: query }) }))
  }
  const { elements } = JSON.parse(readFileSync(file, 'utf8')) as { elements: OverpassWay[] }
  const lines = elements.flatMap((w) => (w.geometry ? [w.geometry.map(({ lon, lat }) => [lon, lat])] : []))
  if (lines.length === 0) throw new Error(`OSM relation ${id}: no ways with geometry`)
  return lines
}

export interface AdminArea {
  id: number
  name?: string
  level?: string
}

const adminKey = ([lng, lat]: Position) => `${lat.toFixed(4)},${lng.toFixed(4)}`
const adminFile = (key: string) => `${CACHE_DIR}/osm/is_in/${key}.json`

/** Points looked up by `adminAreasAt` that weren't cached yet. */
export const missingAdminPoints = new Map<string, Position>()

/**
 * The OSM administrative areas (boundary relations) that contain a point, from the cache. A
 * point that isn't cached yet is noted in `missingAdminPoints` and gives `undefined`; fetch
 * them all at once with `fetchAdminAreas`.
 */
export function adminAreasAt(point: Position): AdminArea[] | undefined {
  const key = adminKey(point)
  if (!existsSync(adminFile(key))) {
    missingAdminPoints.set(key, point)
    return undefined
  }
  return JSON.parse(readFileSync(adminFile(key), 'utf8')) as AdminArea[]
}

const ADMIN_BATCH = 5
const AREA_OFFSET = 3_600_000_000

/**
 * Looks up the administrative areas at many points with few Overpass requests (each one costs
 * a wait for the next slot), and caches them per point. Each point's relations are followed by
 * a marker element that names the point.
 */
export async function fetchAdminAreas(points: Position[]): Promise<void> {
  mkdirSync(`${CACHE_DIR}/osm/is_in`, { recursive: true })
  for (let i = 0; i < points.length; i += ADMIN_BATCH) {
    const batch = points.slice(i, i + ADMIN_BATCH).map(adminKey)
    const query = batch
      .map((key) => `is_in(${key});area._[boundary=administrative];out tags;make point key="${key}";out;`)
      .join('')
    console.log(`↓ Overpass: administrative areas at ${batch.length} points`)
    const body = new URLSearchParams({ data: `[out:json][timeout:300];${query}` })
    let elements: { type: string; id: number; tags?: Record<string, string> }[] | undefined
    // A busy Overpass answers with an HTTP error (429, 504) or an error page; wait and retry.
    for (let attempt = 1; !elements; attempt++) {
      try {
        elements = JSON.parse(await download(OVERPASS, { method: 'POST', body })).elements
      } catch (e) {
        if (attempt === 4) throw e
        await sleep(30_000 * attempt)
      }
    }
    let areas: AdminArea[] = []
    for (const { type, id, tags } of elements) {
      // Overpass areas made from relations have the relation's ID plus this offset.
      if (type === 'area' && id > AREA_OFFSET) {
        areas.push({ id: id - AREA_OFFSET, name: tags?.name, level: tags?.admin_level })
      } else if (type === 'point' && tags?.key) {
        writeFileSync(adminFile(tags.key), JSON.stringify(areas))
        areas = []
      }
    }
    for (const key of batch) {
      if (!existsSync(adminFile(key))) throw new Error(`Overpass: no areas returned for ${key}`)
    }
  }
}
