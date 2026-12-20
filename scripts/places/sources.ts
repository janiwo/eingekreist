/**
 * Downloads and caches the raw source data (gitignored in .cache/places/).
 * Natural Earth comes from GitHub; OSM boundaries from Nominatim and OSM lines from Overpass,
 * respecting their usage policies: few requests, a generic User-Agent, every response cached.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import type { Feature, FeatureCollection, Geometry, MultiPolygon, Polygon, Position } from 'geojson'
import type { BBox } from './types.ts'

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

/**
 * OSM relation boundaries by ID. Missing ones are fetched from Nominatim in batches. With
 * `optional`, relations Nominatim doesn't return (or that aren't areas) are left out instead of
 * failing the build; that is remembered, so they aren't asked for again.
 */
export async function osmBoundaries(
  ids: number[],
  { optional = false } = {},
): Promise<Map<number, Polygon | MultiPolygon>> {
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
      if (existsSync(osmFile(id))) continue
      if (!optional) throw new Error(`OSM relation ${id} not returned by Nominatim`)
      writeFileSync(osmFile(id), JSON.stringify({ type: 'Feature', properties: {}, geometry: null }))
    }
  }
  const out = new Map<number, Polygon | MultiPolygon>()
  for (const id of ids) {
    const f = JSON.parse(readFileSync(osmFile(id), 'utf8')) as Feature<Geometry | null>
    if (f.geometry?.type === 'Polygon' || f.geometry?.type === 'MultiPolygon') out.set(id, f.geometry)
    else if (!optional) throw new Error(`OSM relation ${id}: expected an area, got ${f.geometry?.type}`)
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
  /** `admin_level`, if the relation has one. */
  level?: number
  name?: string
}

/** What `adminAreasIn` found for a place: the place's own relations and the areas around it. */
export interface AdminAreas {
  own: AdminArea[]
  nearby: AdminArea[]
}

const adminFile = (key: string) => `${CACHE_DIR}/osm/admin/${key}.json`
const ADMIN_BATCH = 10

/**
 * The OSM administrative areas (boundary relations, tags only) with a part inside each box, plus
 * the tags of the place's own relations. Fetched from Overpass in batches; each place's answer
 * is followed by a marker element that names it, and cached per place.
 */
export async function adminAreasIn(
  queries: { key: string; relations: number[]; box: BBox }[],
): Promise<Map<string, AdminAreas>> {
  mkdirSync(`${CACHE_DIR}/osm/admin`, { recursive: true })
  const missing = queries.filter(({ key }) => !existsSync(adminFile(key)))
  for (let i = 0; i < missing.length; i += ADMIN_BATCH) {
    const batch = missing.slice(i, i + ADMIN_BATCH)
    const query = batch
      .map(({ key, relations, box: [w, s, e, n] }) => {
        const bbox = [s, w, n, e].map((v) => v.toFixed(4)).join(',')
        return `(rel(id:${relations.join(',')});rel[boundary=administrative](${bbox}););out tags;make marker key="${key}";out;`
      })
      .join('')
    console.log(`↓ Overpass: administrative areas around ${batch.length} places (${i + batch.length}/${missing.length})`)
    const body = new URLSearchParams({ data: `[out:json][timeout:600];${query}` })
    type Element = { type: string; id: number; tags?: Record<string, string> }
    let elements: Element[] | undefined
    // A busy Overpass answers with an HTTP error (429, 502, 504) or an error page; back off and retry.
    for (let attempt = 1; !elements; attempt++) {
      try {
        elements = (JSON.parse(await download(OVERPASS, { method: 'POST', body })) as { elements: Element[] }).elements
      } catch (e) {
        if (attempt === 8) throw e
        const wait = 15_000 * 2 ** Math.min(attempt - 1, 4)
        console.log(`  Overpass busy (${(e as Error).message.slice(0, 80)}); retrying in ${wait / 1000} s`)
        await sleep(wait)
      }
    }
    let found: AdminArea[] = []
    for (const { type, id, tags } of elements) {
      if (type === 'relation') {
        const level = Number(tags?.admin_level)
        found.push({ id, name: tags?.name, ...(Number.isFinite(level) && { level }) })
      } else if (type === 'marker' && tags?.key) {
        const q = batch.find((b) => b.key === tags.key)!
        const areas: AdminAreas = {
          own: found.filter((a) => q.relations.includes(a.id)),
          nearby: found.filter((a) => !q.relations.includes(a.id)),
        }
        writeFileSync(adminFile(tags.key), JSON.stringify(areas))
        found = []
      }
    }
    for (const { key } of batch) {
      if (!existsSync(adminFile(key))) throw new Error(`Overpass: no answer for ${key}`)
    }
  }
  return new Map(queries.map(({ key }) => [key, JSON.parse(readFileSync(adminFile(key), 'utf8')) as AdminAreas]))
}
