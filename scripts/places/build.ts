/**
 * Generates the place dataset src/data/places.json from the curated list in scripts/places/list/.
 * Raw downloads are cached in .cache/places/; delete that folder to refetch.
 *
 *   npm run build:places
 */
import { writeFileSync } from 'node:fs'
import type { Feature, Geometry, MultiPolygon, Polygon, Position } from 'geojson'
import { area } from '@turf/area'
import { bbox } from '@turf/bbox'
import { bboxClip } from '@turf/bbox-clip'
import { booleanPointInPolygon } from '@turf/boolean-point-in-polygon'
import type { Place } from '../../src/game/types.ts'
import {
  bufferLines,
  bufferPoint,
  bufferPolys,
  difference,
  excludeParts,
  finalize,
  inBBox,
  interiorPoint,
  intersect,
  polygonsOf,
  simplifyLines,
  simplifyPolys,
  toGeometry,
  union,
  type Polys,
} from './geometry.ts'
import { placeSources } from './list/index.ts'
import { PLACES_FILE, serializePlaces } from './output.ts'
import { fine, fitToCoast, REACH_KM } from './coast.ts'
import { adminAreasIn, CACHE_DIR, naturalEarth, osmBoundaries, osmRelationWays, type NeLayer } from './sources.ts'
import type { BBox, PlaceSource, Source } from './types.ts'
import { formatReport, loadGlobe, validatePlaces, type Globe } from './validate.ts'

type OsmAreas = Map<number, Polygon | MultiPolygon>
type AreaSource = Exclude<Source, { kind: 'point' | 'river' | 'osmLines' | 'osm' }>

const layers = new Map<NeLayer, Feature<Geometry>[]>()
async function layer(name: NeLayer) {
  if (!layers.has(name)) layers.set(name, (await naturalEarth(name)).features)
  return layers.get(name)!
}

function areaParts(features: Feature<Geometry>[]): Polys {
  return features.flatMap((f) =>
    f.geometry.type === 'Polygon' || f.geometry.type === 'MultiPolygon' ? polygonsOf(f.geometry) : [],
  )
}

const linesOf = (g: Geometry | null): Position[][] =>
  g?.type === 'LineString' ? [g.coordinates] : g?.type === 'MultiLineString' ? g.coordinates : []

/** Features of a layer whose name property matches; every name must match at least once. */
async function byName(name: NeLayer, prop: string, names: string[], where?: (f: Feature) => boolean) {
  const all = await layer(name)
  const features = where ? all.filter(where) : all
  return names.flatMap((n) => {
    const hits = features.filter((f) => f.properties?.[prop] === n)
    if (hits.length === 0) throw new Error(`ne_10m_${name}: no feature with ${prop} = "${n}"`)
    return hits
  })
}

let landIndex: { poly: Position[][]; bbox: BBox }[] | undefined
async function landPolygons() {
  landIndex ??= [...areaParts(await layer('land')), ...areaParts(await layer('minor_islands'))].map((poly) => ({
    poly,
    bbox: bbox({ type: 'Polygon', coordinates: poly }) as BBox,
  }))
  return landIndex
}

async function riverLines({ names, bbox }: Extract<Source, { kind: 'river' }>): Promise<Position[][]> {
  const inBox = (f: Feature) => {
    const v = linesOf(f.geometry)[0]?.[0]
    return !!v && (!bbox || inBBox(v, bbox))
  }
  const features = await byName('rivers_lake_centerlines', 'name', names, inBox)
  return features.flatMap((f) => linesOf(f.geometry)).filter((l) => l.length > 1)
}

async function osmLines({ relation, drop = [] }: Extract<Source, { kind: 'osmLines' }>): Promise<Position[][]> {
  return (await osmRelationWays(relation)).filter((w) => !drop.some((b) => inBBox(w[0], b)))
}

async function areaPolys(source: AreaSource): Promise<Polys> {
  switch (source.kind) {
    case 'country':
      return areaParts(await byName('admin_0_countries', 'ADM0_A3', source.codes))
    case 'region':
      return areaParts(await byName('geography_regions_polys', 'NAME', source.names))
    case 'marine':
      return areaParts(await byName('geography_marine_polys', 'name', source.names))
    case 'lake':
      return areaParts(await byName('lakes', 'name', source.names))
    case 'land': {
      const land = await landPolygons()
      const found = new Set<Position[][]>()
      for (const pt of source.at) {
        const hit = land.find(
          ({ poly, bbox }) => inBBox(pt, bbox) && booleanPointInPolygon(pt, { type: 'Polygon', coordinates: poly }),
        )
        if (!hit) throw new Error(`no land polygon at ${pt.join(',')}`)
        found.add(hit.poly)
      }
      return [...found]
    }
    case 'landIn': {
      const [w, s, e, n] = source.bbox
      const polys = (await landPolygons())
        .filter(({ bbox: b }) => b[0] >= w && b[1] >= s && b[2] <= e && b[3] <= n)
        .map(({ poly }) => poly)
      if (polys.length === 0) throw new Error(`no land polygons inside ${source.bbox.join(',')}`)
      return polys
    }
  }
}

// OSM places, fitted to the coast drawn on the globe (spec §4.3, scripts/places/coast.ts)

let globe: Globe | undefined

/** The globe's land (src/data/basemap/), merged and cut to the box. */
function drawnLandWithin(box: BBox): Polys {
  globe ??= loadGlobe()
  return union(clipTo(box, globe.land))
}

/** Polygons cut to the box; those completely inside are kept as they are (cheap). */
function clipTo([w, s, e, n]: BBox, parts: { poly: Position[][]; bbox: BBox }[]): Polys {
  return parts
    .filter(({ bbox: b }) => b[0] <= e && b[2] >= w && b[1] <= n && b[3] >= s)
    .flatMap(({ poly, bbox: b }) =>
      b[0] >= w && b[2] <= e && b[1] >= s && b[3] <= n
        ? [poly]
        : polygonsOf(bboxClip({ type: 'Polygon', coordinates: poly }, [w, s, e, n]).geometry as Polygon | MultiPolygon),
    )
    .filter((p) => p[0]?.length >= 4)
}

const withBBox = (polys: Polys) => polys.map((poly) => ({ poly, bbox: bbox({ type: 'Polygon', coordinates: poly }) as BBox }))
const areaM2 = (polys: Polys) => (polys.length === 0 ? 0 : area(toGeometry(polys)))

/** Neighbours finer than a state; countries and states are huge, and the towns in them cover the same land. */
const MIN_NEIGHBOUR_LEVEL = 5
/** Finest neighbour level for places that aren't administrative areas themselves (a national park). */
const MAX_NEIGHBOUR_LEVEL = 11

interface OsmPlace {
  /** The boundary, unsimplified, with excluded parts dropped. */
  raw: Polys
  outline: Polys
  /** The box searched for neighbours; reaches past the place by more than REACH_KM. */
  box: BBox
  land: Polys
  /** Whether the drawn sea lies within reach, so the coast fit applies. */
  coastal: boolean
}

const osmPlaces = new Map<string, OsmPlace>()

function osmPlace(src: PlaceSource, osm: OsmAreas): OsmPlace {
  if (src.source.kind !== 'osm') throw new Error('not an OSM place')
  const cached = osmPlaces.get(src.id)
  if (cached) return cached
  const polys = src.source.relations.flatMap((id) => {
    const g = osm.get(id)
    if (!g) throw new Error(`OSM relation ${id} missing`)
    return polygonsOf(g)
  })
  const raw = fine(union(excludeParts(union(polys), src.exclude)))
  // Simplify, then cut to the drawn land: coast edges then reuse the drawn coast's vertices.
  const outline = fine(simplifyPolys(raw))
  const [w, s, e, n] = bbox(toGeometry(outline))
  const marginLat = (REACH_KM + 2) / 111
  const marginLng = marginLat / Math.cos((Math.max(Math.abs(s), Math.abs(n)) * Math.PI) / 180)
  const box: BBox = [w - marginLng, s - marginLat, e + marginLng, n + marginLat]
  const land = drawnLandWithin(box)
  const sea = difference([[[[box[0], box[1]], [box[2], box[1]], [box[2], box[3]], [box[0], box[3]], [box[0], box[1]]]]], land)
  const onLand = intersect(outline, land)
  const coastal = sea.length > 0 && intersect(fine(bufferPolys(onLand, REACH_KM)), sea).length > 0
  const p = { raw, outline, box, land, coastal }
  osmPlaces.set(src.id, p)
  return p
}

const adminKey = (src: PlaceSource) => `${src.id}-${REACH_KM}km`

/** Neighbours of each coastal OSM place: OSM administrative areas that neither contain it nor lie inside it. */
const neighbours = new Map<string, Polys>()

async function loadNeighbours(osm: OsmAreas) {
  const coastal = placeSources.filter((src) => src.source.kind === 'osm' && osmPlace(src, osm).coastal)
  const found = await adminAreasIn(
    coastal.map((src) => ({
      key: adminKey(src),
      relations: (src.source as Extract<Source, { kind: 'osm' }>).relations,
      box: osmPlace(src, osm).box,
    })),
  )
  const candidates = new Map<string, number[]>()
  for (const src of coastal) {
    const { own, nearby } = found.get(adminKey(src))!
    const ownLevels = own.flatMap((a) => (a.level ? [a.level] : []))
    const maxLevel = ownLevels.length > 0 ? Math.max(...ownLevels) : MAX_NEIGHBOUR_LEVEL
    candidates.set(
      src.id,
      nearby.filter((a) => a.level && a.level >= MIN_NEIGHBOUR_LEVEL && a.level <= maxLevel).map((a) => a.id),
    )
  }
  const areas = await osmBoundaries([...new Set([...candidates.values()].flat())], { optional: true })
  for (const src of coastal) {
    const { raw, box } = osmPlace(src, osm)
    const largest = raw.reduce((a, b) => (areaM2([b]) > areaM2([a]) ? b : a))
    const inside = interiorPoint(largest)
    const kept = candidates.get(src.id)!.flatMap((id) => {
      const g = areas.get(id)
      if (!g || booleanPointInPolygon(inside, g)) return [] // missing, or contains the place
      const near = fine(union(clipTo(box, withBBox(polygonsOf(g)))))
      if (near.length === 0) return []
      // Lies inside the place: one of its districts
      if (areaM2(intersect(near, raw)) > 0.5 * areaM2(near)) return []
      return near
    })
    neighbours.set(src.id, kept)
  }
}

function osmArea(src: PlaceSource, osm: OsmAreas): Polys {
  const { raw, outline, land, coastal } = osmPlace(src, osm)
  if (!coastal) return intersect(outline, land)
  return fitToCoast({ raw, outline, land, neighbours: neighbours.get(src.id) ?? [] })
}

async function placePolys(src: PlaceSource, osm: OsmAreas): Promise<Polys> {
  const { source } = src
  switch (source.kind) {
    case 'osm':
      return osmArea(src, osm)
    case 'point':
      return bufferPoint(source.at, source.bufferKm)
    case 'river':
      return bufferLines(simplifyLines(await riverLines(source)), source.bufferKm)
    case 'osmLines':
      return bufferLines(simplifyLines(await osmLines(source)), source.bufferKm)
    default:
      // Merge before simplifying, so edges shared by neighbouring source features
      // (e.g. the seas that make up the Mediterranean) stay together.
      return simplifyPolys(union(excludeParts(await areaPolys(source), src.exclude)))
  }
}

async function buildPlace(src: PlaceSource, osm: OsmAreas): Promise<Place> {
  const polys = finalize(await placePolys(src, osm))
  if (polys.length === 0) throw new Error('empty geometry')
  return {
    id: src.id,
    name: src.name,
    ...(src.qualifier && { qualifier: src.qualifier }),
    category: src.category,
    geometry: toGeometry(polys),
  }
}

const relations = placeSources.flatMap((p) => (p.source.kind === 'osm' ? p.source.relations : []))
const osm = await osmBoundaries(relations)
await loadNeighbours(osm)

const places: Place[] = []
const failures: string[] = []
for (const src of placeSources) {
  try {
    places.push(await buildPlace(src, osm))
  } catch (e) {
    failures.push(`${src.id}: ${(e as Error).message}`)
  }
}
if (failures.length > 0) {
  console.error(`✗ ${failures.length} places failed:\n  ${failures.join('\n  ')}`)
  process.exit(1)
}

const json = serializePlaces(places)
const report = validatePlaces(places, json, loadGlobe())
console.log(formatReport(report))
// An invalid dataset goes to the cache for inspection, never into the source tree.
const out = report.errors.length === 0 ? PLACES_FILE : `${CACHE_DIR}/places.invalid.json`
writeFileSync(out, json)
console.log(`${report.errors.length === 0 ? '✓' : '✗'} ${out}`)
if (report.errors.length > 0) process.exit(1)
