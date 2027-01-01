/**
 * Generates the place dataset src/data/places.json from the curated list in scripts/places/list/.
 * Raw downloads are cached in .cache/places/; delete that folder to refetch. OSM places fitted to
 * the coast are cached in .cache/places/fitted/ and refitted when anything they depend on changes.
 *
 *   npm run build:places
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import type { Feature, Geometry, MultiPolygon, Polygon, Position } from 'geojson'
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
import { dropPinholes, fine, fitToCoast, REACH_KM } from './coast.ts'
import { fitCache, hashOf } from './fitCache.ts'
import { CACHE_DIR, naturalEarth, osmBoundaries, osmLandFile, osmLandPolygons, osmRelationWays, type NeLayer } from './sources.ts'
import type { BBox, PlaceSource, Source } from './types.ts'
import { formatReport, loadGlobe, validatePlaces, type Globe } from './validate.ts'

type OsmAreas = Map<string, Polygon | MultiPolygon>
/** The OSM areas a place is made of, as `osmBoundaries` keys them. */
const osmRefs = ({ source }: PlaceSource): string[] =>
  source.kind === 'osm' ? [...source.relations.map((id) => `R${id}`), ...(source.ways ?? []).map((id) => `W${id}`)] : []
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

/**
 * An OSM boundary, fitted to the coast drawn on the globe. Simplified first, then cut to the drawn
 * land, so coast edges reuse the drawn coast's vertices; places within reach of the sea then get
 * the coast fit.
 */
async function osmArea(src: PlaceSource, osm: OsmAreas): Promise<Polys> {
  if (src.source.kind !== 'osm') throw new Error('not an OSM place')
  const key = fitKey(src, osm)
  const cached = fitted.read(src.id, key)
  if (cached) return cached
  const polys = osmRefs(src).flatMap((ref) => {
    const g = osm.get(ref)
    if (!g) throw new Error(`OSM ${ref} missing`)
    return polygonsOf(g)
  })
  const raw = fine(union(excludeParts(union(polys), src.exclude)))
  const outline = fine(simplifyPolys(raw))
  // The area worked in reaches past the place by more than REACH_KM, so its cut edges (which
  // aren't coast) stay out of reach.
  const [w, s, e, n] = bbox(toGeometry(outline))
  const marginLat = (REACH_KM + 2) / 111
  const marginLng = marginLat / Math.cos((Math.max(Math.abs(s), Math.abs(n)) * Math.PI) / 180)
  const box: BBox = [w - marginLng, s - marginLat, e + marginLng, n + marginLat]
  const land = drawnLandWithin(box)
  const onLand = intersect(outline, land)
  const sea = difference([[[[w - marginLng, s - marginLat], [e + marginLng, s - marginLat], [e + marginLng, n + marginLat], [w - marginLng, n + marginLat], [w - marginLng, s - marginLat]]]], land)
  // Excluded boxes apply again on land: a boundary drawn out to sea is one polygon until clipped.
  const keep = (p: Polys) => excludeParts(p, src.exclude)
  if (sea.length === 0 || intersect(fine(bufferPolys(onLand, REACH_KM)), sea).length === 0) return fitted.write(src.id, key, keep(onLand))
  // OSM's land, from its coastline: whatever of it isn't the place is someone else's.
  const osmLand = union(clipTo(box, await osmLandIndex()))
  return fitted.write(src.id, key, keep(dropPinholes(finalize(fitToCoast({ raw, outline, land, osmLand })))))
}

/**
 * The coast fit takes minutes for all places, so each OSM place's result is cached in
 * .cache/places/fitted/. The key covers everything the result depends on: the place's entry and
 * OSM boundary, and (in FIT_INPUTS) the build code, its libraries, the globe's land and OSM's land.
 * Any change to those refits; deleting the folder refits everything.
 */
const fitted = fitCache(`${CACHE_DIR}/fitted`)
const FIT_INPUTS = hashOf([
  ...readdirSync('scripts/places')
    .filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'))
    .sort()
    .map((f) => readFileSync(`scripts/places/${f}`)),
  ...['src/geo/polygons.ts', 'src/geo/sphere.ts', 'package-lock.json', 'src/data/basemap/land.json'].map((f) => readFileSync(f)),
  readFileSync(await osmLandFile()),
])

function fitKey(src: PlaceSource, osm: OsmAreas): string {
  return hashOf([FIT_INPUTS, JSON.stringify([src.source, src.exclude ?? null]), ...osmRefs(src).map((ref) => JSON.stringify(osm.get(ref) ?? null))])
}

/** OSM's land, loaded only when a place has to be fitted (a few seconds). */
let osmLandParts: { poly: Position[][]; bbox: BBox }[] | undefined
async function osmLandIndex() {
  osmLandParts ??= withBBox(await osmLandPolygons())
  return osmLandParts
}

async function placePolys(src: PlaceSource, osm: OsmAreas): Promise<Polys> {
  const { source } = src
  switch (source.kind) {
    case 'osm':
      return await osmArea(src, osm)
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
    ...(src.years && { years: src.years }),
    ...(src.info && { info: src.info }),
    geometry: toGeometry(polys),
  }
}

const osm = await osmBoundaries(placeSources.flatMap(osmRefs))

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
