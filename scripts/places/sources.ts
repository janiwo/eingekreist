/**
 * Downloads and caches the raw source data (gitignored in .cache/places/).
 * Natural Earth comes from GitHub; OSM boundaries from Nominatim, OSM lines from Overpass and
 * OSM's land polygons from osmdata.openstreetmap.de, respecting their usage policies: few requests, a generic User-Agent, every response cached.
 */
import { execFileSync } from 'node:child_process'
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

const osmFile = (ref: string) => `${CACHE_DIR}/osm/${ref}.geojson`

/** OSM areas by reference (`R<id>` for a relation, `W<id>` for a closed way). Missing ones are fetched from Nominatim in batches. */
export async function osmBoundaries(refs: string[]): Promise<Map<string, Polygon | MultiPolygon>> {
  mkdirSync(`${CACHE_DIR}/osm`, { recursive: true })
  const missing = refs.filter((ref) => !existsSync(osmFile(ref)))
  for (let i = 0; i < missing.length; i += NOMINATIM_BATCH) {
    if (i > 0) await sleep(1100)
    const batch = missing.slice(i, i + NOMINATIM_BATCH)
    const params = new URLSearchParams({
      osm_ids: batch.join(','),
      format: 'geojson',
      polygon_geojson: '1',
      // Server-side simplification (degrees); far below our own tolerance, but saves bandwidth.
      polygon_threshold: '0.0005',
    })
    console.log(`↓ Nominatim: ${batch.length} areas`)
    const fc = JSON.parse(await download(`${NOMINATIM}?${params}`)) as FeatureCollection
    for (const f of fc.features) {
      const type = f.properties?.osm_type === 'way' ? 'W' : 'R'
      writeFileSync(osmFile(`${type}${f.properties?.osm_id}`), JSON.stringify(f))
    }
    for (const ref of batch) {
      if (!existsSync(osmFile(ref))) throw new Error(`OSM ${ref} not returned by Nominatim`)
    }
  }
  const out = new Map<string, Polygon | MultiPolygon>()
  for (const ref of refs) {
    const f = JSON.parse(readFileSync(osmFile(ref), 'utf8')) as Feature<Geometry>
    if (f.geometry.type !== 'Polygon' && f.geometry.type !== 'MultiPolygon') {
      throw new Error(`OSM ${ref}: expected an area, got ${f.geometry.type}`)
    }
    out.set(ref, f.geometry)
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

const OSM_LAND_ZIP = 'simplified-land-polygons-complete-3857.zip'
const OSM_LAND_SHP = `${CACHE_DIR}/osmdata/simplified-land-polygons-complete-3857/simplified_land_polygons.shp`
const EARTH_RADIUS_M = 6378137

/**
 * OSM's land, from the coastline: the simplified land polygons of osmdata.openstreetmap.de
 * (ODbL). They lie within ~50 m of OSM's exact coast in the median and ~100–400 m at the 90th
 * percentile; the globe's coast is simplified at ~500 m, so finer data would add nothing visible.
 * Downloaded once (24 MB); this gives the path of the shapefile.
 */
export async function osmLandFile(): Promise<string> {
  if (!existsSync(OSM_LAND_SHP)) {
    mkdirSync(`${CACHE_DIR}/osmdata`, { recursive: true })
    console.log(`↓ osmdata: ${OSM_LAND_ZIP}`)
    const res = await fetch(`https://osmdata.openstreetmap.de/download/${OSM_LAND_ZIP}`, { headers: { 'User-Agent': USER_AGENT } })
    if (!res.ok) throw new Error(`osmdata: HTTP ${res.status}`)
    writeFileSync(`${CACHE_DIR}/osmdata/${OSM_LAND_ZIP}`, Buffer.from(await res.arrayBuffer()))
    execFileSync('unzip', ['-oq', OSM_LAND_ZIP], { cwd: `${CACHE_DIR}/osmdata` })
  }
  return OSM_LAND_SHP
}

/** OSM's land (see `osmLandFile`), read from the shapefile (web Mercator) as polygons with holes. */
export async function osmLandPolygons(): Promise<Position[][][]> {
  const buf = readFileSync(await osmLandFile())
  const toLngLat = (x: number, y: number): Position => [
    (x / EARTH_RADIUS_M) * (180 / Math.PI),
    (2 * Math.atan(Math.exp(y / EARTH_RADIUS_M)) - Math.PI / 2) * (180 / Math.PI),
  ]
  // Twice the signed area; in a shapefile outer rings run clockwise (negative), holes counter-clockwise.
  const signedArea = (r: Position[]) => r.slice(1).reduce((s, v, i) => s + r[i][0] * v[1] - v[0] * r[i][1], 0)
  const polys: Position[][][] = []
  // Polygon shapefile: a 100-byte header, then records with an 8-byte big-endian header.
  for (let off = 100; off < buf.length; ) {
    const len = buf.readInt32BE(off + 4) * 2
    const c = off + 8
    off = c + len
    if (buf.readInt32LE(c) !== 5) continue
    const numParts = buf.readInt32LE(c + 36)
    const numPoints = buf.readInt32LE(c + 40)
    const pts = c + 44 + numParts * 4
    for (let p = 0; p < numParts; p++) {
      const start = buf.readInt32LE(c + 44 + p * 4)
      const end = p + 1 < numParts ? buf.readInt32LE(c + 48 + p * 4) : numPoints
      const ring: Position[] = []
      for (let i = start; i < end; i++) ring.push(toLngLat(buf.readDoubleLE(pts + i * 16), buf.readDoubleLE(pts + i * 16 + 8)))
      if (signedArea(ring) < 0 || polys.length === 0) polys.push([ring.reverse()])
      else polys[polys.length - 1].push(ring.reverse())
    }
  }
  return polys
}
