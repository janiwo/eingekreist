/**
 * Fits an OSM place to the coast drawn on the globe (spec §4.3 "Coasts").
 *
 * The globe draws Natural Earth's coarse coast; OSM boundaries follow OSM's exact one. Between
 * the two lies drawn land that OSM calls sea, so it belongs to no place. The rule hands it out:
 * drawn land that OSM's land data (its coastline) gives to someone other than the place stays out;
 * land that OSM calls sea goes to whatever is nearer, the place or other OSM land, up to `reachKm`
 * away. The place's own OSM area is always kept.
 *
 * "Nearer" is measured in steps of `stepKm`: land within d of the place's own land and not within
 * d of other land goes to the place. Only pieces that join the place count (or hold land of its
 * own), so nothing is reached across water.
 */
import { area } from '@turf/area'
import { buffer } from '@turf/buffer'
import type { MultiPolygon } from 'geojson'
import { bufferPolys, difference, intersect, polygonsOf, simplifyPolys, toGeometry, union, type Polys } from './geometry.ts'

/** How far from a place unowned land can be claimed (spec §4.3). */
export const REACH_KM = 5
/** The resolution of "nearest". */
export const STEP_KM = 0.25
/** Other land thinner than twice this is a sliver between two versions of OSM's coast. */
const OTHERS_MIN_KM = 0.25
/** Unowned land thinner than twice this is a seam between two OSM boundaries, not sea. */
const SEAM_KM = 0.1

/** Rounds to 6 decimals (~0.1 m): long floats from buffers and cuts trip polyclip's precision. */
export const fine = (polys: Polys): Polys =>
  polys.map((p) => p.map((r) => r.map(([lng, lat]) => [Math.round(lng * 1e6) / 1e6, Math.round(lat * 1e6) / 1e6])))

/** Buffers by `km`. Merges first: turf's buffer goes wrong on overlapping parts. */
const grow = (polys: Polys, km: number) => fine(bufferPolys(union(polys), km))

/** Shrinks areas by `km`; parts thinner than twice that disappear. */
function shrink(polys: Polys, km: number): Polys {
  if (polys.length === 0) return []
  const geometry: MultiPolygon = { type: 'MultiPolygon', coordinates: polys }
  const shrunk = buffer(geometry, -km, { units: 'kilometers', steps: 4 })
  return shrunk ? fine(polygonsOf(shrunk.geometry)) : []
}

export interface CoastInput {
  /** The place's OSM boundary, unsimplified. */
  raw: Polys
  /** The same boundary, simplified: what the place looks like away from the coast. */
  outline: Polys
  /** The land drawn on the globe around the place. */
  land: Polys
  /** OSM's land around the place, from its coastline (the place's own area included). */
  osmLand: Polys
  reachKm?: number
  stepKm?: number
}

export function fitToCoast({ raw, outline, land, osmLand: osmLandParts, reachKm = REACH_KM, stepKm = STEP_KM }: CoastInput): Polys {
  const base = fine(intersect(outline, land))
  if (base.length === 0) return []
  // Land in the boundary's own holes isn't the place's either, even where OSM's land data misses it
  // (unincorporated land such as Marina del Rey). Other land never takes the place's own area.
  const enclaves = raw.flatMap(([, ...holes]) => holes.map((h) => [h])).filter((h) => areaM2([h]) >= ENCLAVE_MIN_M2)
  // OSM's coast in the land data and in the place's boundary differ by up to a few hundred metres;
  // the slivers that leaves between the place and the sea aren't anyone's land. Drop other land
  // thinner than twice OTHERS_MIN_KM (the globe's own resolution) where it borders OSM's sea;
  // thin land inland (a neighbour's narrow corridor) stays its owner's.
  const osmLand = union(osmLandParts)
  const rest = fine(difference(osmLand, raw))
  const thin = fine(difference(rest, intersect(grow(shrink(rest, OTHERS_MIN_KM), OTHERS_MIN_KM), rest)))
  const coastSlivers = thin.filter((q) => difference(grow([q], SEAM_KM / 2), osmLand).length > 0)
  const owned = fine(difference(union([...difference(rest, coastSlivers), ...enclaves]), raw))
  // Drawn land that OSM gives to nobody. Seams between OSM boundaries that don't quite meet
  // aren't sea: drop the thin parts.
  const loose = fine(difference(difference(land, owned), raw))
  const unowned = fine(intersect(grow(shrink(loose, SEAM_KM), SEAM_KM), loose))
  // Land nearer to the place than to other land: within d of the place but not within d of other
  // land, for some d up to the reach. Buffering the original shapes (not a growing one) keeps
  // this cheap.
  const others = fine(intersect(owned, grow(unowned, reachKm + stepKm)))
  const slivers = fine(difference(intersect(raw, land), base))
  // Distances are measured from the place's own land on the globe, islands included.
  const seed = fine(union([...base, ...slivers]))
  const near = fine(union([...unowned, ...slivers]))
  // Where the steps are measured: around the land to hand out, a little wider than a step.
  const zone = grow(near, stepKm)
  const steps: Polys = []
  for (let d = stepKm; d <= reachKm + 1e-9; d += stepKm) {
    steps.push(...difference(intersect(grow(seed, d), zone), grow(others, d)))
  }
  // Measuring in steps leaves a sawtooth where the place's and the others' reach meet; simplify it
  // like any outline, then cut to the land: the coast keeps the drawn coast's vertices.
  const closer = fine(intersect(fine(simplifyPolys(fine(union(steps)))), near))
  const reach = grow(base, reachKm)
  const touches = (p: Polys, other: Polys, km: number) => intersect(grow(p, km), other).length > 0
  const joinsPlace = (p: Polys) => touches(p, base, SEAM_KM / 2)
  // Each connected piece of land to hand out: one that only the place touches is the place's
  // (a spit, a corner of the coast, its own coast that simplifying cut off); one that other land
  // touches too is split by nearness. A separate piece holding the place's own land is an island
  // of the place that simplifying dropped (Ilha de Luanda), and joins it the same way. Slivers of
  // the place's own land along a land border (no unowned land, no drawn sea) stay out: they are
  // simplification, not coast.
  const pieces = near.flatMap((p): Polys => {
    const joined = joinsPlace([p])
    if (!joined && areaM2(intersect([p], raw)) < MIN_HOLE_M2) return []
    const coastal = areaM2(intersect([p], unowned)) > HOLE_SLACK_M2 || difference(grow([p], SEAM_KM / 2), land).length > 0
    if (!coastal) return []
    if (!touches([p], others, SEAM_KM)) return joined ? intersect(reach, [p]) : [p]
    // Split by nearness: the place keeps its own land in the piece, and the nearer parts that join
    // it or hold its own land (an island of its own across a bay).
    const holdsOwn = (q: Polys) => areaM2(intersect(q, raw)) >= MIN_HOLE_M2
    const nearer = intersect(closer, [p]).filter((q) => joinsPlace([q]) || holdsOwn([q]))
    return [...nearer, ...intersect(raw, [p])]
  })
  // The pieces and the outline meet along seams that rounding can open into hairline cracks;
  // overlap them a little (below the dataset's rounding), cut to the land so the coast stays put.
  // The pieces themselves go in too: turf's buffer sometimes loses ground on a valid shape.
  const place = fine(union([...base, ...pieces, ...intersect(grow(pieces, SEAM_KM / 2), land)]))
  // Fill holes that are the place's own land or unowned land: pinched off by simplifying, or closed
  // in by the pieces. Drawn lakes, enclaves and other areas OSM doesn't give the place stay holes.
  return place.map(([outer, ...holes]) => [outer, ...holes.filter((h) => areaM2(difference([[h]], near)) > HOLE_SLACK_M2)])
}

const areaM2 = (polys: Polys) => (polys.length === 0 ? 0 : area(toGeometry(polys)))
/** Smaller holes in an OSM boundary are slivers between merged districts, not enclaves. */
const ENCLAVE_MIN_M2 = 100_000
/** Holes smaller than this after rounding are seams between the added pieces, not enclaves. */
export const MIN_HOLE_M2 = 50_000

/** Fills holes smaller than MIN_HOLE_M2. Run it after rounding, which closes seams into such holes. */
export function dropPinholes(polys: Polys): Polys {
  return polys.map(([outer, ...holes]) => [outer, ...holes.filter((h) => areaM2([[h]]) >= MIN_HOLE_M2)])
}
/** Smaller areas are rounding noise: what's left of a filled hole outside `near`, or of unowned land in a piece. */
const HOLE_SLACK_M2 = 1_000
