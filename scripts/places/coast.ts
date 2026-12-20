/**
 * Fits an OSM place to the coast drawn on the globe (spec §4.3 "Coasts").
 *
 * The globe draws Natural Earth's coarse coast; OSM boundaries follow OSM's exact one. Between
 * the two lies drawn land that OSM calls sea, so it belongs to no place. The rule hands it out:
 * drawn land near the place that OSM gives to a neighbouring administrative area stays out, land
 * that OSM gives to nobody goes to whichever is nearest, the place or a neighbour, up to
 * `reachKm` away. The place's own OSM area is always kept.
 *
 * "Nearest" is found by growing the place and its neighbours step by step over that unowned land,
 * all at the same pace; land claimed by both in the same step goes to the neighbour. Growing over
 * land only means nothing is reached across water.
 */
import { area } from '@turf/area'
import { buffer } from '@turf/buffer'
import type { MultiPolygon } from 'geojson'
import { bufferPolys, difference, intersect, polygonsOf, toGeometry, union, type Polys } from './geometry.ts'

/** How far from a place unowned land can be claimed (spec §4.3). */
export const REACH_KM = 5
/** Growth per step: the resolution of "nearest". */
export const STEP_KM = 0.25
/** Unowned land thinner than twice this is a seam between two OSM boundaries, not sea. */
const SEAM_KM = 0.1

/** Rounds to 6 decimals (~0.1 m): long floats from buffers and cuts trip polyclip's precision. */
export const fine = (polys: Polys): Polys =>
  polys.map((p) => p.map((r) => r.map(([lng, lat]) => [Math.round(lng * 1e6) / 1e6, Math.round(lat * 1e6) / 1e6])))

const grow = (polys: Polys, km: number) => fine(bufferPolys(polys, km))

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
  /** The OSM areas around the place that neither contain it nor lie inside it. */
  neighbours: Polys
  reachKm?: number
  stepKm?: number
}

export function fitToCoast({ raw, outline, land, neighbours, reachKm = REACH_KM, stepKm = STEP_KM }: CoastInput): Polys {
  const base = fine(intersect(outline, land))
  if (base.length === 0) return []
  // Neighbours never take the place's own area.
  const owned = fine(difference(union(neighbours), raw))
  // Drawn land that OSM gives to nobody. Seams between OSM boundaries that don't quite meet
  // aren't sea: drop the thin parts.
  const loose = fine(difference(difference(land, owned), raw))
  const unowned = fine(intersect(grow(shrink(loose, SEAM_KM), SEAM_KM), loose))
  // The place grows over its own land too: simplifying can leave its coast short of the real one.
  const open = fine(union([...unowned, ...intersect(raw, land)]))

  let place = base
  // Only the neighbours' fronts can grow; that keeps the buffers small.
  let others = fine(intersect(owned, grow(unowned, stepKm * 1.5)))
  let free = difference(unowned, place)
  for (let km = 0; km < reachKm && free.length > 0; km += stepKm) {
    const step = Math.min(stepKm, reachKm - km)
    const placeNew = fine(difference(intersect(grow(place, step), open), place))
    const othersNew = fine(intersect(grow(others, step), free))
    const won = fine(difference(placeNew, othersNew))
    if (won.length === 0 && othersNew.length === 0) break
    place = fine(union([...place, ...won]))
    others = fine(union([...others, ...othersNew]))
    free = fine(difference(free, [...won, ...othersNew]))
  }
  // Fill holes that are the place's own land or unowned land: pinched off by simplifying, or closed
  // in by the growth. Drawn lakes, enclaves and other areas OSM doesn't give the place stay holes.
  return place.map(([outer, ...holes]) => [outer, ...holes.filter((h) => areaM2(difference([[h]], open)) > HOLE_SLACK_M2)])
}

const areaM2 = (polys: Polys) => (polys.length === 0 ? 0 : area(toGeometry(polys)))
/** What's left of a filled hole outside the open land, from rounding along its edge. */
const HOLE_SLACK_M2 = 1_000
