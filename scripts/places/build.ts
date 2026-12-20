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
import { adminAreasAt, CACHE_DIR, fetchAdminAreas, missingAdminPoints, naturalEarth, osmBoundaries, osmRelationWays, type NeLayer } from './sources.ts'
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

/** How far an OSM area may grow to reach the coast drawn on the globe (spec §4.3). */
export const COAST_SNAP_KM = 2
/** Drawn land closer than this to an area counts as touching it on land. */
const TOUCH_KM = 0.3
/** Smaller holes in an OSM boundary are slivers between merged districts, not enclaves. */
const ENCLAVE_MIN_M2 = 100_000
/** Drawn land that an area and the sea close off is filled up to this far from the area. */
export const POCKET_KM = 5

let globe: Globe | undefined

/** Rounds to 6 decimals (~0.1 m): long floats from buffers and cuts trip polyclip's precision. */
const fine = (polys: Polys): Polys =>
  polys.map((p) => p.map((r) => r.map(([lng, lat]) => [Math.round(lng * 1e6) / 1e6, Math.round(lat * 1e6) / 1e6])))

/** The globe's land (src/data/basemap/), merged and cut to the box. */
function drawnLandWithin(box: BBox): Polys {
  globe ??= loadGlobe()
  const [w, s, e, n] = box
  const parts = globe.land
    .filter(({ bbox: b }) => b[0] <= e && b[2] >= w && b[1] <= n && b[3] >= s)
    .flatMap(({ poly, bbox: b }) =>
      b[0] >= w && b[2] <= e && b[1] >= s && b[3] <= n
        ? [poly]
        : polygonsOf(bboxClip({ type: 'Polygon', coordinates: poly }, box).geometry as Polygon | MultiPolygon),
    )
    .filter((p) => p[0]?.length >= 4)
  return union(parts)
}

/**
 * Strips of land between an area's coastal edges and the drawn coast. Each outer-ring edge whose
 * nearest drawn coast lies within `km` and roughly ahead of it (within 60° of its outward normal)
 * is pushed out by `km`; edges along a land border meet the coast sideways and stay put, so
 * neighbours along the shore aren't swallowed. Works in a local km grid around the area.
 */
function seawardStrips(area: Polys, coast: Position[][], km: number): Polys {
  const [w, s, e, n] = bbox(toGeometry(area))
  const [lng0, lat0] = [(w + e) / 2, (s + n) / 2]
  const kx = 111.32 * Math.cos((lat0 * Math.PI) / 180)
  const ky = 110.57
  const toKm = ([lng, lat]: Position) => [(lng - lng0) * kx, (lat - lat0) * ky]
  const toDeg = ([x, y]: number[]): Position => [x / kx + lng0, y / ky + lat0]
  const segments = coast.flatMap((ring) => ring.slice(1).map((v, i) => [toKm(ring[i]), toKm(v)]))
  const nearestCoast = ([px, py]: number[]) => {
    let best = { d: Infinity, x: 0, y: 0 }
    for (const [[ax, ay], [bx, by]] of segments) {
      const [dx, dy] = [bx - ax, by - ay]
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)))
      const [x, y] = [ax + t * dx, ay + t * dy]
      const d = Math.hypot(x - px, y - py)
      if (d < best.d) best = { d, x, y }
    }
    return best
  }
  const strips: Polys = []
  for (const [outer] of area) {
    const ring = outer.map(toKm)
    let twiceArea = 0
    for (let i = 1; i < ring.length; i++) twiceArea += ring[i - 1][0] * ring[i][1] - ring[i][0] * ring[i - 1][1]
    const side = twiceArea > 0 ? 1 : -1 // counter-clockwise: the outside is to the right
    const normals: (number[] | undefined)[] = []
    for (let i = 1; i < ring.length; i++) {
      const [a, b] = [ring[i - 1], ring[i]]
      const len = Math.hypot(b[0] - a[0], b[1] - a[1])
      const normal = len > 0 ? [(side * (b[1] - a[1])) / len, (-side * (b[0] - a[0])) / len] : undefined
      const mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      const c = nearestCoast(mid)
      const facing = normal && c.d > 0.05 && c.d <= km && ((c.x - mid[0]) * normal[0] + (c.y - mid[1]) * normal[1]) / c.d >= 0.5
      normals.push(facing ? normal : undefined)
      if (!facing) continue
      const out = (p: number[]) => [p[0] + normal[0] * km, p[1] + normal[1] * km]
      strips.push([[a, b, out(b), out(a), a].map(toDeg)])
    }
    // Fill the wedge at each convex corner between two pushed-out edges.
    for (let i = 0; i < normals.length; i++) {
      const [n1, n2] = [normals[i], normals[(i + 1) % normals.length]]
      if (!n1 || !n2) continue
      const p = ring[i + 1]
      strips.push([[p, [p[0] + n1[0] * km, p[1] + n1[1] * km], [p[0] + n2[0] * km, p[1] + n2[1] * km], p].map(toDeg)])
    }
  }
  return union(strips)
}

/**
 * Pockets of drawn land between an area and the sea: pieces of land that border the area, touch
 * the sea, lie within POCKET_KM of it and are cut off from the rest of the land by it. The
 * coarse drawn coast makes them where the real coast runs further in: a harbour, a narrow spit,
 * a corner of the coast. Land that reaches further, and islands off the area, stay out.
 *
 * A neighbouring town between the area and the sea (Santa Monica by Los Angeles) makes the same
 * shape, so OSM decides: a pocket counts unless it lies in an administrative area that the
 * place itself doesn't lie in. Real sea lies in neither, or in the place's own boundary.
 */
function coastalPockets(place: Polys, land: Polys, enclaves: Polys, own: number[], raw: Polys): Polys {
  const gap = fine(bufferPolys(place, 0.05))
  const near = fine(bufferPolys(place, POCKET_KM))
  const candidates = fine(difference(land, gap)).filter(
    (p) =>
      difference([p], near).length === 0 &&
      intersect(fine(bufferPolys([p], 0.1)), place).length > 0 &&
      intersect([p], enclaves).length === 0 &&
      difference(fine(bufferPolys([p], 0.1)), land).length > 0,
  )
  if (candidates.length === 0) return []
  const largest = raw.reduce((a, b) => (area(toGeometry([b])) > area(toGeometry([a])) ? b : a))
  const atPlace = adminAreasAt(interiorPoint(largest))
  const atPockets = candidates.map((p) => adminAreasAt(interiorPoint(p)))
  // Not cached yet: the build fetches the missing points and runs again.
  if (!atPlace || atPockets.some((a) => !a)) return []
  const placeAreas = new Set(atPlace.map((a) => a.id))
  const pockets: Polys = []
  for (const [i, p] of candidates.entries()) {
    const areas = atPockets[i]!
    const ownLand = areas.some((a) => own.includes(a.id))
    if (ownLand || areas.every((a) => placeAreas.has(a.id))) pockets.push(p)
  }
  // Grow back over the gap, so the pockets join the area.
  return pockets.length === 0 ? [] : intersect(fine(bufferPolys(pockets, 0.1)), land)
}

/**
 * An OSM boundary, fitted to the coast drawn on the globe. Boundaries often reach far into the
 * sea (Jakarta, Auckland, Hong Kong), so the area is cut to the drawn land; cutting after
 * simplifying keeps the drawn coast's own vertices. Where a boundary follows OSM's exact
 * coastline and the globe's coarser one runs further out (Valparaíso), a strip of drawn land
 * would stay outside: the coastal edges are pushed out to the drawn coast (seawardStrips), and
 * what that adds counts if it touches the area on land (not across a river or a bay). Land
 * that the area and the sea close off is filled too (coastalPockets).
 */
function osmArea(source: Extract<Source, { kind: 'osm' }>, exclude: BBox[] | undefined, osm: OsmAreas): Polys {
  const polys = source.relations.flatMap((id) => {
    const g = osm.get(id)
    if (!g) throw new Error(`OSM relation ${id} missing`)
    return polygonsOf(g)
  })
  const raw = union(excludeParts(union(polys), exclude))
  const outline = fine(simplifyPolys(raw))
  const [w, s, e, n] = bbox(toGeometry(outline))
  const marginLat = (COAST_SNAP_KM + POCKET_KM + 1) / 111
  const marginLng = marginLat / Math.cos((Math.max(Math.abs(s), Math.abs(n)) * Math.PI) / 180)
  // The margin keeps the box's cut edges, which aren't coast, out of reach of the area.
  const land = drawnLandWithin([w - marginLng, s - marginLat, e + marginLng, n + marginLat])
  const onLand = fine(intersect(outline, land))
  if (onLand.length === 0) return []
  const strips = fine(seawardStrips(onLand, land.flat(), COAST_SNAP_KM))
  const touching = fine(bufferPolys(onLand, TOUCH_KM))
  const added = intersect(fine(difference(strips, onLand)), land).filter((p) => intersect([p], touching).length > 0)
  // Strips can enclose pockets of drawn land (behind a short edge that doesn't face the coast),
  // and simplifying and rounding can pinch off tiny holes. Fill them, but keep the boundary's
  // own holes (enclaves; not the slivers between merged districts) and lakes the globe draws.
  const enclaves = raw.flatMap(([, ...holes]) => holes.map((h) => [h])).filter((h) => area(toGeometry([h])) > ENCLAVE_MIN_M2)
  const fitted = fine(excludeParts(union([...onLand, ...added]), exclude))
  const pockets = fine(coastalPockets(fitted, land, enclaves, source.relations, raw))
  const fillPockets = (polys: Polys) =>
    polys.map(([outer, ...holes]) => [
      outer,
      ...holes.filter((h) => intersect([[h]], enclaves).length > 0 || difference([[h]], land).length > 0),
    ])
  return fillPockets(finalize(fillPockets(union([...fitted, ...pockets]))))
}

async function placePolys(src: PlaceSource, osm: OsmAreas): Promise<Polys> {
  const { source } = src
  switch (source.kind) {
    case 'osm':
      return osmArea(source, src.exclude, osm)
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

async function buildAll() {
  const places: Place[] = []
  const failures: string[] = []
  for (const src of placeSources) {
    try {
      places.push(await buildPlace(src, osm))
    } catch (e) {
      failures.push(`${src.id}: ${(e as Error).message}`)
    }
  }
  return { places, failures }
}

let { places, failures } = await buildAll()
// Coastal pockets need OSM's administrative areas at some points; fetch the missing ones in one
// go and build again with them.
if (missingAdminPoints.size > 0) {
  await fetchAdminAreas([...missingAdminPoints.values()])
  missingAdminPoints.clear()
  ;({ places, failures } = await buildAll())
  if (missingAdminPoints.size > 0) throw new Error(`administrative areas still missing at ${missingAdminPoints.size} points`)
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
